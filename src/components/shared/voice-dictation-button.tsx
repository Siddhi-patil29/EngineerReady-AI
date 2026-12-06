"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, Mic, MicOff } from "lucide-react";
import { Button } from "@/components/ui/button";

interface VoiceDictationButtonProps {
  branchId: string;
  enabled: boolean;
  disabled?: boolean;
  onTranscript: (text: string) => void;
  onError: (message: string | null) => void;
}

export function VoiceDictationButton({
  branchId,
  enabled,
  disabled = false,
  onTranscript,
  onError,
}: VoiceDictationButtonProps) {
  const [supported, setSupported] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [seconds, setSeconds] = useState(0);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    const ok =
      typeof navigator !== "undefined" &&
      Boolean(navigator.mediaDevices?.getUserMedia) &&
      typeof MediaRecorder !== "undefined";
    setSupported(ok);

    return () => {
      if (recorderRef.current && recorderRef.current.state !== "inactive") {
        recorderRef.current.stop();
      }
      streamRef.current?.getTracks().forEach((t) => t.stop());
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  if (!supported) {
    return null;
  }

  function clearTimer() {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }

  async function handleToggle() {
    onError(null);

    if (isRecording) {
      clearTimer();
      if (recorderRef.current && recorderRef.current.state !== "inactive") {
        recorderRef.current.stop();
      }
      setIsRecording(false);
      return;
    }

    if (!enabled) {
      onError("Sign in with Gemini configured to use voice dictation.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];

      const preferred = [
        "audio/webm;codecs=opus",
        "audio/webm",
        "audio/mp4",
        "audio/ogg",
      ];
      const mimeType = preferred.find(
        (m) =>
          typeof MediaRecorder.isTypeSupported === "function" &&
          MediaRecorder.isTypeSupported(m)
      );

      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      recorder.ondataavailable = (event: BlobEvent) => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = async () => {
        clearTimer();
        stream.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
        setIsRecording(false);

        const audioBlob = new Blob(chunksRef.current, {
          type: recorder.mimeType || mimeType || "audio/webm",
        });
        chunksRef.current = [];

        if (audioBlob.size < 100) {
          onError("Recording was too short. Speak for at least a second before stopping.");
          return;
        }

        setIsTranscribing(true);
        try {
          const formData = new FormData();
          formData.append("audio", audioBlob, "interview-answer.webm");
          formData.append("branchId", branchId);

          const res = await fetch("/api/communication-coach/transcribe", {
            method: "POST",
            body: formData,
          });
          const payload = (await res.json()) as {
            transcript?: string;
            warning?: string;
            error?: string;
          };

          if (!res.ok) {
            onError(payload.error ?? "Audio transcription failed.");
            return;
          }
          if (payload.warning) {
            onError(payload.warning);
            return;
          }
          if (payload.transcript?.trim()) {
            onTranscript(payload.transcript.trim());
          }
        } catch {
          onError("Network error while transcribing audio.");
        } finally {
          setIsTranscribing(false);
        }
      };

      recorderRef.current = recorder;
      recorder.start(250);
      setIsRecording(true);
      setSeconds(0);
      timerRef.current = setInterval(() => {
        setSeconds((prev) => prev + 1);
      }, 1000);
    } catch (err) {
      clearTimer();
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      setIsRecording(false);

      const name = err instanceof DOMException ? err.name : "";
      if (name === "NotAllowedError" || name === "PermissionDeniedError") {
        onError(
          "Microphone access was denied or blocked in this browser. Allow microphone permissions or type your answer."
        );
      } else if (name === "NotFoundError" || name === "DevicesNotFoundError") {
        onError("No microphone was detected on this device.");
      } else {
        onError("Unable to access microphone. Please check permissions.");
      }
    }
  }

  return (
    <Button
      type="button"
      variant={isRecording ? "destructive" : "outline"}
      size="sm"
      disabled={disabled || isTranscribing}
      onClick={handleToggle}
    >
      {isTranscribing ? (
        <>
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
          Transcribing...
        </>
      ) : isRecording ? (
        <>
          <MicOff className="h-3.5 w-3.5" />
          Stop ({seconds}s)
        </>
      ) : (
        <>
          <Mic className="h-3.5 w-3.5" />
          Dictate
        </>
      )}
    </Button>
  );
}
