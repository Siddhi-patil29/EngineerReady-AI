import { inflateRawSync } from "node:zlib";

function decodeXmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, code) => {
      const n = Number(code);
      return Number.isFinite(n) ? String.fromCharCode(n) : "";
    });
}

/**
 * Extracts plain text from a .docx buffer by reading word/document.xml
 * via ZIP Central Directory offsets (supports both Word & Google Docs exports).
 */
export function extractTextFromDocxBuffer(buffer: Buffer): string {
  // Locate End of Central Directory signature: PK\x05\x06 (0x06054b50)
  let eocdOffset = -1;
  const minOffset = Math.max(0, buffer.length - 65557);
  for (let i = buffer.length - 22; i >= minOffset; i--) {
    if (buffer.readUInt32LE(i) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }

  if (eocdOffset === -1) {
    throw new Error("Invalid DOCX archive: End of Central Directory not found.");
  }

  const totalEntries = buffer.readUInt16LE(eocdOffset + 10);
  const cdOffset = buffer.readUInt32LE(eocdOffset + 16);

  let cursor = cdOffset;
  let documentXml = "";

  for (let i = 0; i < totalEntries && cursor + 46 <= buffer.length; i++) {
    if (buffer.readUInt32LE(cursor) !== 0x02014b50) {
      break;
    }

    const compressionMethod = buffer.readUInt16LE(cursor + 10);
    const compressedSize = buffer.readUInt32LE(cursor + 20);
    const fileNameLen = buffer.readUInt16LE(cursor + 28);
    const extraLen = buffer.readUInt16LE(cursor + 30);
    const commentLen = buffer.readUInt16LE(cursor + 32);
    const localHeaderOffset = buffer.readUInt32LE(cursor + 42);

    const fileName = buffer.toString(
      "utf8",
      cursor + 46,
      cursor + 46 + fileNameLen
    );

    if (fileName === "word/document.xml") {
      if (
        localHeaderOffset + 30 > buffer.length ||
        buffer.readUInt32LE(localHeaderOffset) !== 0x04034b50
      ) {
        throw new Error("Corrupted DOCX local file header.");
      }

      const lhNameLen = buffer.readUInt16LE(localHeaderOffset + 26);
      const lhExtraLen = buffer.readUInt16LE(localHeaderOffset + 28);
      const dataStart = localHeaderOffset + 30 + lhNameLen + lhExtraLen;
      const compressedData = buffer.subarray(
        dataStart,
        dataStart + compressedSize
      );

      if (compressionMethod === 0) {
        documentXml = compressedData.toString("utf8");
      } else if (compressionMethod === 8) {
        documentXml = inflateRawSync(compressedData).toString("utf8");
      } else {
        throw new Error(
          `Unsupported DOCX compression method: ${compressionMethod}`
        );
      }
      break;
    }

    cursor += 46 + fileNameLen + extraLen + commentLen;
  }

  if (!documentXml) {
    throw new Error("Could not locate word/document.xml inside DOCX file.");
  }

  // Convert paragraph/break tags into newlines before stripping XML tags
  const withBreaks = documentXml
    .replace(/<\/w:p>/g, "\n")
    .replace(/<w:br\s*\/?>/g, "\n")
    .replace(/<w:tab\s*\/?>/g, "\t")
    .replace(/<[^>]+>/g, "");

  return decodeXmlEntities(withBreaks)
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
