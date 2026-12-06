"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, Mic, MicOff, Pause, Play, Square, Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";

interface VoiceDictationButtonProps {
  branchId: string;
  enabled: boolean;
  disabled?: boolean;
  consentGranted?: boolean;
  onRequestConsent?: () => void;
  onTranscript: (text: string) => void;
  onError: (message: string | null) => void;
}

export function VoiceDictationButton({
  branchId,
  enabled,
  disabled = false,
  consentGranted = true,
  onRequestConsent,
  onTranscript,
  onError,
}: VoiceDictationButtonProps) {
  const [supported, setSupported] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [lastAudioUrl, setLastAudioUrl] = useState<string | null>(null);
  const [isPlayingReplay, setIsPlayingReplay] = useState(false);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioUrlRef = useRef<string | null>(null);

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
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      if (audioUrlRef.current) {
        URL.revokeObjectURL(audioUrlRef.current);
        audioUrlRef.current = null;
      }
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

  function startTimer() {
    clearTimer();
    timerRef.current = setInterval(() => {
      setSeconds((prev) => prev + 1);
    }, 1000);
  }

  function handlePauseResume() {
    const recorder = recorderRef.current;
    if (!recorder || recorder.state === "inactive") return;

    if (recorder.state === "recording" && typeof recorder.pause === "function") {
      recorder.pause();
      clearTimer();
      setIsPaused(true);
    } else if (recorder.state === "paused" && typeof recorder.resume === "function") {
      recorder.resume();
      startTimer();
      setIsPaused(false);
    }
  }

  function handleToggleReplay() {
    if (!lastAudioUrl) return;
    if (isPlayingReplay && audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      setIsPlayingReplay(false);
      return;
    }
    if (!audioRef.current || audioRef.current.src !== lastAudioUrl) {
      if (audioRef.current) {
        audioRef.current.pause();
      }
      const audio = new Audio(lastAudioUrl);
      audio.onended = () => setIsPlayingReplay(false);
      audio.onerror = () => setIsPlayingReplay(false);
      audioRef.current = audio;
    }
    audioRef.current
      .play()
      .then(() => setIsPlayingReplay(true))
      .catch(() => setIsPlayingReplay(false));
  }

  async function handleToggle() {
    onError(null);

    if (isTranscribing) return;

    if (isRecording) {
      clearTimer();
      setIsPaused(false);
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

    if (!consentGranted) {
      onRequestConsent?.();
      onError(
        "Please tick the microphone & transcription consent box below before recording your answer."
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];
      if (audioRef.current) {
        audioRef.current.pause();
        setIsPlayingReplay(false);
      }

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
        setIsPaused(false);

        const audioBlob = new Blob(chunksRef.current, {
          type: recorder.mimeType || mimeType || "audio/webm",
        });
        chunksRef.current = [];

        if (audioBlob.size < 100) {
          onError("Recording was too short. Speak for at least a second before stopping.");
          return;
        }

        if (audioUrlRef.current) {
          URL.revokeObjectURL(audioUrlRef.current);
        }
        const nextUrl = URL.createObjectURL(audioBlob);
        audioUrlRef.current = nextUrl;
        setLastAudioUrl(nextUrl);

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
      setIsPaused(false);
      setSeconds(0);
      startTimer();
    } catch (err) {
      clearTimer();
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      setIsRecording(false);
      setIsPaused(false);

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
    <div className="inline-flex items-center gap-1.5">
      {isRecording && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={disabled || isTranscribing}
          onClick={handlePauseResume}
          title={isPaused ? "Resume recording" : "Pause recording"}
        >
          {isPaused ? (
            <>
              <Play className="h-3.5 w-3.5" />
              Resume
            </>
          ) : (
            <>
              <Pause className="h-3.5 w-3.5" />
              Pause
            </>
          )}
        </Button>
      )}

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

      {!isRecording && !isTranscribing && lastAudioUrl && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={handleToggleReplay}
          className="text-slate-300 hover:bg-white/10 hover:text-white"
          title={isPlayingReplay ? "Stop replay" : "Replay last voice recording"}
        >
          {isPlayingReplay ? (
            <>
              <Square className="h-3 w-3" />
              Stop Replay
            </>
          ) : (
            <>
              <Volume2 className="h-3.5 w-3.5" />
              Replay
            </>
          )}
        </Button>
      )}
    </div>
  );
}
