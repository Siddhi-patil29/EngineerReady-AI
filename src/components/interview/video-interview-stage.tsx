"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Loader2,
  RotateCcw,
  User,
  Video,
  VideoOff,
  Volume2,
  VolumeX,
} from "lucide-react";
import type { InterviewTurn } from "@/lib/gemini/interview";
import { VoiceDictationButton } from "@/components/shared/voice-dictation-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface VideoInterviewStageProps {
  candidateName: string;
  branchId: string;
  targetRole: string;
  currentTurn: InterviewTurn;
  questionNumber: number;
  totalQuestions: number;
  isSubmitting: boolean;
  canUseVoice: boolean;
  hasVoiceConsent?: boolean;
  onRequestVoiceConsent?: () => void;
  onTranscript: (text: string) => void;
  onDictationError: (message: string | null) => void;
}

function formatDuration(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function VideoInterviewStage({
  candidateName,
  branchId,
  targetRole,
  currentTurn,
  questionNumber,
  totalQuestions,
  isSubmitting,
  canUseVoice,
  hasVoiceConsent = true,
  onRequestVoiceConsent,
  onTranscript,
  onDictationError,
}: VideoInterviewStageProps) {
  const [cameraSupported, setCameraSupported] = useState(false);
  const [cameraOn, setCameraOn] = useState(false);
  const [cameraLoading, setCameraLoading] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [aiSpeaking, setAiSpeaking] = useState(false);
  const [callSeconds, setCallSeconds] = useState(0);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const videoStreamRef = useRef<MediaStream | null>(null);
  const lastSpokenKeyRef = useRef<string>("");

  const candidateInitials =
    candidateName
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "YOU";

  useEffect(() => {
    const supported =
      typeof navigator !== "undefined" &&
      Boolean(navigator.mediaDevices?.getUserMedia);
    setCameraSupported(supported);

    const timer = setInterval(() => {
      setCallSeconds((prev) => prev + 1);
    }, 1000);

    return () => {
      clearInterval(timer);
      videoStreamRef.current?.getTracks().forEach((t) => t.stop());
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // Re-attach stream if video element mounts after stream exists
  useEffect(() => {
    if (cameraOn && videoRef.current && videoStreamRef.current) {
      videoRef.current.srcObject = videoStreamRef.current;
    }
  }, [cameraOn]);

  function speakQuestion(text: string) {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.0;
    utterance.pitch = 1.0;

    const voices = window.speechSynthesis.getVoices();
    const preferred =
      voices.find(
        (v) =>
          v.lang.startsWith("en") &&
          (v.name.includes("Natural") ||
            v.name.includes("Google") ||
            v.name.includes("Samantha") ||
            v.name.includes("Daniel"))
      ) ?? voices.find((v) => v.lang.startsWith("en"));

    if (preferred) {
      utterance.voice = preferred;
    }

    utterance.onstart = () => setAiSpeaking(true);
    utterance.onend = () => setAiSpeaking(false);
    utterance.onerror = () => setAiSpeaking(false);

    window.speechSynthesis.speak(utterance);
  }

  // Automatically read new questions aloud when voiceEnabled is true
  useEffect(() => {
    const key = `${currentTurn.index}:${currentTurn.question}`;
    if (key === lastSpokenKeyRef.current) return;
    lastSpokenKeyRef.current = key;

    if (voiceEnabled && !isSubmitting) {
      speakQuestion(currentTurn.question);
    }
  }, [currentTurn.index, currentTurn.question, voiceEnabled, isSubmitting]);

  function handleToggleVoice() {
    if (voiceEnabled) {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
      setAiSpeaking(false);
      setVoiceEnabled(false);
    } else {
      setVoiceEnabled(true);
      speakQuestion(currentTurn.question);
    }
  }

  async function handleToggleCamera() {
    setCameraError(null);

    if (cameraOn) {
      videoStreamRef.current?.getTracks().forEach((t) => t.stop());
      videoStreamRef.current = null;
      if (videoRef.current) {
        videoRef.current.srcObject = null;
      }
      setCameraOn(false);
      return;
    }

    if (!cameraSupported) {
      setCameraError("Camera access is not supported in this browser.");
      return;
    }

    setCameraLoading(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      videoStreamRef.current = stream;
      setCameraOn(true);
    } catch (err) {
      const errName = err instanceof DOMException ? err.name : "";
      if (errName === "NotAllowedError" || errName === "PermissionDeniedError") {
        setCameraError(
          "Camera permission was denied or blocked in this browser. You can still complete the interview with Camera Off."
        );
      } else if (errName === "NotFoundError" || errName === "DevicesNotFoundError") {
        setCameraError("No webcam device was detected on this computer.");
      } else {
        setCameraError("Unable to start webcam preview in this browser.");
      }
      setCameraOn(false);
    } finally {
      setCameraLoading(false);
    }
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-navy-800 bg-navy-950 text-white shadow-xl">
      {/* Meeting Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-navy-900/90 px-4 py-3 sm:px-5">
        <div className="flex items-center gap-2.5">
          <span className="flex h-2.5 w-2.5 rounded-full bg-red-500 animate-pulse" />
          <span className="text-xs font-semibold tracking-tight text-white">
            1-on-1 Interview Room
          </span>
          <Badge className="border-white/15 bg-white/10 text-slate-200 font-mono text-[11px]">
            Q{questionNumber} / {totalQuestions}
          </Badge>
        </div>

        <div className="flex items-center gap-3 text-xs text-slate-300">
          <span className="hidden sm:inline truncate max-w-48 text-slate-400">
            Role: {targetRole}
          </span>
          <span className="rounded-md bg-white/10 px-2 py-0.5 font-mono text-[11px] text-white">
            {formatDuration(callSeconds)}
          </span>
        </div>
      </div>

      {/* 1:1 Video Stage */}
      <div className="grid gap-3 p-3 sm:p-4 md:grid-cols-12">
        {/* Left: AI Interviewer Tile */}
        <div className="md:col-span-7 relative flex flex-col items-center justify-center rounded-xl border border-white/10 bg-gradient-to-b from-navy-800 to-navy-950 p-6 min-h-[250px] sm:min-h-[290px] overflow-hidden">
          <div className="absolute top-3 left-3 flex items-center gap-2">
            <span className="rounded-md bg-navy-950/75 px-2.5 py-1 text-[11px] font-semibold text-white border border-white/10 backdrop-blur-xs">
              Alex • AI Technical Interviewer
            </span>
          </div>

          <div className="absolute top-3 right-3">
            {isSubmitting ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-electric-500/20 border border-electric-400/40 px-2.5 py-1 text-[11px] font-medium text-blue-200">
                <Loader2 className="h-3 w-3 animate-spin" />
                Evaluating...
              </span>
            ) : aiSpeaking ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 px-2.5 py-1 text-[11px] font-medium text-emerald-200">
                <span className="h-2 w-2 rounded-full bg-emerald-400 animate-ping" />
                Speaking
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 border border-white/10 px-2.5 py-1 text-[11px] font-medium text-slate-300">
                Listening
              </span>
            )}
          </div>

          {/* AI Interviewer Face Avatar */}
          <div className="relative flex items-center justify-center my-2">
            {/* Outer speaking pulse ring */}
            <div
              className={cn(
                "absolute h-36 w-36 rounded-full transition-all duration-300",
                aiSpeaking
                  ? "bg-electric-500/25 ring-2 ring-electric-400/60 scale-105"
                  : isSubmitting
                    ? "bg-blue-500/15 ring-2 ring-blue-400/30 animate-pulse"
                    : "bg-white/5 ring-1 ring-white/15"
              )}
            />

            {/* Illustrated Studio Portrait Avatar */}
            <div className="relative flex h-28 w-28 items-center justify-center rounded-full bg-gradient-to-b from-slate-700 to-navy-900 border-2 border-electric-400/50 shadow-2xl overflow-hidden">
              <svg
                viewBox="0 0 120 120"
                className="h-full w-full"
                aria-label="AI Interviewer Avatar"
              >
                <defs>
                  <linearGradient id="suitGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#1E3A5F" />
                    <stop offset="100%" stopColor="#0A1628" />
                  </linearGradient>
                  <linearGradient id="skinGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#F4C7A1" />
                    <stop offset="100%" stopColor="#E0A882" />
                  </linearGradient>
                </defs>
                {/* Studio backdrop */}
                <rect width="120" height="120" fill="#0F203D" />
                <circle cx="60" cy="52" r="46" fill="#172E54" opacity="0.7" />
                {/* Shoulders / Suit */}
                <path
                  d="M16 120 C16 90, 34 80, 60 80 C86 80, 104 90, 104 120 Z"
                  fill="url(#suitGrad)"
                />
                {/* Shirt & Collar */}
                <path d="M46 80 L60 98 L74 80 Z" fill="#F8FAFC" />
                <path d="M57 88 L63 88 L61.5 112 L58.5 112 Z" fill="#2563EB" />
                {/* Neck */}
                <rect x="52" y="68" width="16" height="16" rx="6" fill="#D99B72" />
                {/* Hair back */}
                <path
                  d="M34 46 C34 24, 86 24, 86 46 L86 52 L34 52 Z"
                  fill="#1E293B"
                />
                {/* Face */}
                <rect
                  x="38"
                  y="32"
                  width="44"
                  height="46"
                  rx="20"
                  fill="url(#skinGrad)"
                />
                {/* Ears */}
                <circle cx="37" cy="54" r="4" fill="#E0A882" />
                <circle cx="83" cy="54" r="4" fill="#E0A882" />
                {/* Hair top */}
                <path
                  d="M36 44 C36 24, 84 22, 84 44 C76 34, 46 34, 36 44 Z"
                  fill="#0F172A"
                />
                {/* Glasses */}
                <rect
                  x="43"
                  y="47"
                  width="14"
                  height="9"
                  rx="3"
                  fill="none"
                  stroke="#0F172A"
                  strokeWidth="1.8"
                />
                <rect
                  x="63"
                  y="47"
                  width="14"
                  height="9"
                  rx="3"
                  fill="none"
                  stroke="#0F172A"
                  strokeWidth="1.8"
                />
                <line
                  x1="57"
                  y1="51"
                  x2="63"
                  y2="51"
                  stroke="#0F172A"
                  strokeWidth="1.8"
                />
                {/* Eyes */}
                <circle cx="50" cy="51.5" r="2" fill="#0F172A" />
                <circle cx="70" cy="51.5" r="2" fill="#0F172A" />
                {/* Subtle Smile / Speaking Mouth */}
                {aiSpeaking ? (
                  <ellipse cx="60" cy="65" rx="5.5" ry="3.2" fill="#7C2D12" />
                ) : (
                  <path
                    d="M53 64 Q60 69 67 64"
                    fill="none"
                    stroke="#7C2D12"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                )}
              </svg>
            </div>
          </div>

          {/* Audio Visualizer Bars */}
          <div className="mt-3 flex h-5 items-end gap-1" aria-hidden="true">
            {[10, 18, 14, 20, 12, 16, 9].map((height, i) => (
              <span
                key={i}
                className={cn(
                  "w-1 rounded-full transition-all duration-150",
                  aiSpeaking
                    ? "bg-electric-400 animate-pulse"
                    : "bg-slate-600/60"
                )}
                style={{
                  height: aiSpeaking ? `${height}px` : "4px",
                  animationDelay: `${i * 75}ms`,
                }}
              />
            ))}
          </div>

          {/* Live Caption Strip */}
          <div className="mt-3 w-full rounded-lg border border-white/10 bg-navy-950/75 px-3.5 py-2.5 text-left backdrop-blur-xs">
            <p className="font-mono text-[10px] uppercase tracking-wider text-electric-400">
              Topic: {currentTurn.topic}
            </p>
            <p className="mt-1 text-xs sm:text-sm font-medium leading-relaxed text-slate-100">
              {currentTurn.question}
            </p>
          </div>
        </div>

        {/* Right: Candidate Self-View Tile */}
        <div className="md:col-span-5 relative flex flex-col items-center justify-center rounded-xl border border-white/10 bg-navy-900 min-h-[250px] sm:min-h-[290px] overflow-hidden">
          <div className="absolute top-3 left-3 z-10 flex items-center gap-2">
            <span className="rounded-md bg-navy-950/75 px-2.5 py-1 text-[11px] font-semibold text-white border border-white/10 backdrop-blur-xs">
              {candidateName} (You)
            </span>
          </div>

          <div className="absolute top-3 right-3 z-10">
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium border",
                cameraOn
                  ? "bg-emerald-500/20 border-emerald-400/30 text-emerald-200"
                  : "bg-white/10 border-white/10 text-slate-300"
              )}
            >
              {cameraOn ? "Camera On" : "Camera Off"}
            </span>
          </div>

          {cameraOn ? (
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="h-full w-full object-cover -scale-x-100 min-h-[250px]"
            />
          ) : (
            <div className="flex flex-col items-center justify-center p-6 text-center space-y-3">
              <div className="relative flex h-24 w-24 items-center justify-center rounded-full border-2 border-white/15 bg-navy-800 shadow-inner">
                <User className="h-10 w-10 text-slate-400" />
                <span className="absolute -bottom-1 rounded-full bg-electric-500 px-2 py-0.5 font-mono text-[10px] font-bold text-white">
                  {candidateInitials}
                </span>
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-200">
                  Candidate Video Off
                </p>
                <p className="mt-0.5 text-[11px] text-slate-400 max-w-[200px]">
                  Click <strong>Turn Camera On</strong> below for a realistic
                  1-on-1 interview view.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Camera Permission Notice if blocked */}
      {cameraError && (
        <div className="mx-3 mb-2 flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200 sm:mx-4">
          <AlertCircle className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
          <span>{cameraError}</span>
        </div>
      )}

      {/* Meeting Control Dock */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-navy-900/95 px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant={cameraOn ? "secondary" : "outline"}
            size="sm"
            disabled={cameraLoading}
            onClick={handleToggleCamera}
            className={cn(
              !cameraOn &&
                "border-white/20 bg-white/5 text-white hover:bg-white/15 hover:text-white"
            )}
          >
            {cameraLoading ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Starting...
              </>
            ) : cameraOn ? (
              <>
                <Video className="h-3.5 w-3.5" />
                Camera On
              </>
            ) : (
              <>
                <VideoOff className="h-3.5 w-3.5" />
                Turn Camera On
              </>
            )}
          </Button>

          <VoiceDictationButton
            branchId={branchId}
            enabled={canUseVoice}
            disabled={isSubmitting}
            consentGranted={hasVoiceConsent}
            onRequestConsent={onRequestVoiceConsent}
            onTranscript={onTranscript}
            onError={onDictationError}
          />
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => speakQuestion(currentTurn.question)}
            className="text-slate-300 hover:bg-white/10 hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Replay Question</span>
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleToggleVoice}
            className="text-slate-300 hover:bg-white/10 hover:text-white"
          >
            {voiceEnabled ? (
              <>
                <Volume2 className="h-3.5 w-3.5 text-electric-400" />
                <span>AI Voice On</span>
              </>
            ) : (
              <>
                <VolumeX className="h-3.5 w-3.5 text-slate-400" />
                <span>AI Voice Muted</span>
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
