"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  BookOpenCheck,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  FileText,
  Gauge,
  History,
  Info,
  Loader2,
  Mic,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Square,
  Trash2,
  TrendingUp,
  Upload,
} from "lucide-react";
import { resolveBranch } from "@/data/branches";
import { BranchSelect } from "@/components/shared/branch-select";
import {
  COMMUNICATION_PROMPTS,
  getPromptsForBranch,
} from "@/data/communication-prompts";
import type { DashboardUserSummary } from "@/components/dashboard/topbar";
import type { SavedResumeSummary } from "@/lib/resume/format-context";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

export interface CommunicationSessionRecord {
  id: string;
  engineering_branch: string;
  prompt_category: string;
  prompt_title: string;
  prompt_question: string;
  student_response: string;
  word_count: number;
  filler_word_count: number;
  clarity_score: number;
  structure_score: number;
  technical_precision_score: number;
  overall_score: number;
  strengths: string[];
  improvements: string[];
  improved_rewrite: string;
  coach_summary: string;
  model_used: string;
  created_at: string;
}

interface CommunicationCoachClientProps {
  user: DashboardUserSummary;
  geminiConfigured: boolean;
  initialSessions: CommunicationSessionRecord[];
  savedResumes?: SavedResumeSummary[];
}

interface BrowserSpeechRecognition {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionResultEvent) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface SpeechRecognitionResultEvent {
  resultIndex?: number;
  results: ArrayLike<{
    isFinal: boolean;
    0: { transcript: string };
  }>;
}

export function CommunicationCoachClient({
  user,
  geminiConfigured,
  initialSessions,
  savedResumes = [],
}: CommunicationCoachClientProps) {
  const router = useRouter();
  const [branchId, setBranchId] = useState(resolveBranch(user.branchId).id);
  const [showAllPrompts, setShowAllPrompts] = useState(false);
  const [useCustomPrompt, setUseCustomPrompt] = useState(false);

  const availablePrompts = useMemo(() => {
    return showAllPrompts
      ? COMMUNICATION_PROMPTS
      : getPromptsForBranch(branchId);
  }, [branchId, showAllPrompts]);

  const [selectedPromptId, setSelectedPromptId] = useState(
    availablePrompts[0]?.id ?? COMMUNICATION_PROMPTS[0].id
  );

  const activePrompt = useMemo(() => {
    return (
      availablePrompts.find((p) => p.id === selectedPromptId) ??
      availablePrompts[0] ??
      COMMUNICATION_PROMPTS[0]
    );
  }, [availablePrompts, selectedPromptId]);

  const [customTitle, setCustomTitle] = useState("");
  const [customQuestion, setCustomQuestion] = useState("");
  const [customCategory, setCustomCategory] = useState<
    "project_pitch" | "technical_explanation" | "behavioral_star" | "system_tradeoff"
  >("project_pitch");
  const [selectedResumeId, setSelectedResumeId] = useState<string>(
    savedResumes[0]?.id ?? "none"
  );
  const [isGeneratingResumePrompt, setIsGeneratingResumePrompt] = useState(false);

  const [responseText, setResponseText] = useState("");
  const [sessions, setSessions] =
    useState<CommunicationSessionRecord[]>(initialSessions);
  const [activeEvaluation, setActiveEvaluation] =
    useState<CommunicationSessionRecord | null>(initialSessions[0] ?? null);

  const [isEvaluating, setIsEvaluating] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copiedRewrite, setCopiedRewrite] = useState(false);

  // Voice dictation & audio upload (MediaRecorder + Pause/Replay + Consent + Gemini transcription)
  const [audioConsent, setAudioConsent] = useState(false);
  const [mediaRecorderSupported, setMediaRecorderSupported] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [pauseCount, setPauseCount] = useState(0);
  const [recordedDurationSeconds, setRecordedDurationSeconds] = useState<number | null>(null);
  const [recordedAudioUrl, setRecordedAudioUrl] = useState<string | null>(null);
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [dictationError, setDictationError] = useState<string | null>(null);

  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<BlobPart[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const activeSecondsRef = useRef<number>(0);
  const audioFileInputRef = useRef<HTMLInputElement | null>(null);
  const audioUrlRef = useRef<string | null>(null);

  useEffect(() => {
    const canRecord =
      typeof navigator !== "undefined" &&
      Boolean(navigator.mediaDevices?.getUserMedia) &&
      typeof MediaRecorder !== "undefined";
    setMediaRecorderSupported(canRecord);

    const win = window as unknown as {
      SpeechRecognition?: new () => BrowserSpeechRecognition;
      webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
    };
    if (win.SpeechRecognition || win.webkitSpeechRecognition) {
      setSpeechSupported(true);
    }

    return () => {
      recognitionRef.current?.stop();
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
        mediaRecorderRef.current.stop();
      }
      mediaStreamRef.current?.getTracks().forEach((track) => track.stop());
      if (timerRef.current) clearInterval(timerRef.current);
      if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
    };
  }, []);

  const wordCount = useMemo(() => {
    const trimmed = responseText.trim();
    return trimmed ? trimmed.split(/\s+/).length : 0;
  }, [responseText]);

  const estimatedSeconds = Math.round((wordCount / 135) * 60);

  function stopTimer() {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }

  function startSpeechRecognitionFallback() {
    const win = window as unknown as {
      SpeechRecognition?: new () => BrowserSpeechRecognition;
      webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
    };
    const RecognitionCtor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!RecognitionCtor) {
      setDictationError(
        "Voice dictation is not supported in this browser. Please type your response directly."
      );
      return;
    }

    const recognition = new RecognitionCtor();
    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.lang = "en-US";

    recognition.onresult = (event: SpeechRecognitionResultEvent) => {
      const startIndex = event.resultIndex ?? 0;
      const finals: string[] = [];
      for (let i = startIndex; i < event.results.length; i += 1) {
        if (event.results[i]?.isFinal) {
          finals.push(event.results[i][0].transcript.trim());
        }
      }
      const combined = finals.filter(Boolean).join(" ");
      if (combined) {
        setResponseText((prev) => (prev.trim() ? `${prev.trim()} ${combined}` : combined));
      }
    };

    recognition.onerror = (event: { error?: string }) => {
      setIsListening(false);
      stopTimer();
      const code = event?.error;
      if (code === "not-allowed" || code === "permission-denied") {
        setDictationError(
          "Microphone permission was denied. Allow microphone access in your browser settings and try again."
        );
      } else if (code === "audio-capture") {
        setDictationError("No microphone was detected on this device.");
      } else if (code === "network" || code === "service-not-allowed") {
        setDictationError(
          "Browser speech service is blocked in this window. Sign in to use Gemini audio transcription instead."
        );
      } else if (code && code !== "aborted" && code !== "no-speech") {
        setDictationError(`Dictation stopped (${code}). Please retry or type your answer.`);
      }
    };

    recognition.onend = () => {
      setIsListening(false);
      stopTimer();
    };

    try {
      recognitionRef.current = recognition;
      recognition.start();
      setIsListening(true);
      setRecordingSeconds(0);
      timerRef.current = setInterval(() => {
        setRecordingSeconds((prev) => prev + 1);
      }, 1000);
    } catch {
      setIsListening(false);
      setDictationError("Unable to start browser speech recognition.");
    }
  }

  function setReplayAudio(blob: Blob) {
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
    }
    const nextUrl = URL.createObjectURL(blob);
    audioUrlRef.current = nextUrl;
    setRecordedAudioUrl(nextUrl);
    setRecordedBlob(blob);
  }

  async function transcribeAudioBlob(audioBlob: Blob, filename: string) {
    if (!user.isAuthenticated || !geminiConfigured) {
      setDictationError(
        "Audio recorded/loaded for replay, but AI transcription requires signing in with GEMINI_API_KEY configured."
      );
      return;
    }

    setIsTranscribing(true);
    try {
      const formData = new FormData();
      formData.append("audio", audioBlob, filename);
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
        setDictationError(
          payload.error ?? "Audio transcription failed. Please try again."
        );
        return;
      }

      if (payload.warning) {
        setDictationError(payload.warning);
        return;
      }

      const cleanTranscript = payload.transcript?.trim();
      if (cleanTranscript) {
        setResponseText((prev) =>
          prev.trim() ? `${prev.trim()} ${cleanTranscript}` : cleanTranscript
        );
      }
    } catch {
      setDictationError("Network error while transcribing your audio.");
    } finally {
      setIsTranscribing(false);
    }
  }

  function startActiveTimer() {
    stopTimer();
    timerRef.current = setInterval(() => {
      activeSecondsRef.current += 1;
      setRecordingSeconds(activeSecondsRef.current);
    }, 1000);
  }

  function handlePauseResumeRecording() {
    const recorder = mediaRecorderRef.current;
    if (!recorder || !isListening) return;

    if (recorder.state === "recording") {
      recorder.pause();
      stopTimer();
      setIsPaused(true);
      setPauseCount((prev) => prev + 1);
    } else if (recorder.state === "paused") {
      recorder.resume();
      setIsPaused(false);
      startActiveTimer();
    }
  }

  function handleStopRecording() {
    stopTimer();
    setIsPaused(false);
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
    recognitionRef.current?.stop();
    setIsListening(false);
  }

  async function handleAudioFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    setDictationError(null);
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (!audioConsent) {
      setDictationError(
        "Please tick the microphone/audio consent box above before uploading audio."
      );
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setDictationError("Audio file must be under 10 MB.");
      return;
    }

    setReplayAudio(file);
    setPauseCount(0);

    // Measure audio file duration cleanly via temporary Audio element
    try {
      const objectUrl = URL.createObjectURL(file);
      const duration = await new Promise<number | null>((resolve) => {
        const audio = new Audio(objectUrl);
        audio.onloadedmetadata = () => {
          const d = Number.isFinite(audio.duration)
            ? Math.round(audio.duration)
            : null;
          URL.revokeObjectURL(objectUrl);
          resolve(d);
        };
        audio.onerror = () => {
          URL.revokeObjectURL(objectUrl);
          resolve(null);
        };
      });
      if (duration && duration > 0) {
        setRecordedDurationSeconds(duration);
      }
    } catch {
      // non-fatal
    }

    await transcribeAudioBlob(file, file.name || "uploaded-audio.webm");
  }

  async function toggleDictation() {
    setDictationError(null);

    if (isListening) {
      handleStopRecording();
      return;
    }

    if (!audioConsent) {
      setDictationError(
        "Please check the consent box to allow microphone recording and server-side transcription."
      );
      return;
    }

    if (mediaRecorderSupported && user.isAuthenticated && geminiConfigured) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        mediaStreamRef.current = stream;
        audioChunksRef.current = [];
        activeSecondsRef.current = 0;
        setPauseCount(0);
        setRecordingSeconds(0);
        setIsPaused(false);

        const preferredTypes = [
          "audio/webm;codecs=opus",
          "audio/webm",
          "audio/mp4",
          "audio/ogg",
        ];
        const supportedMime = preferredTypes.find(
          (mime) =>
            typeof MediaRecorder.isTypeSupported === "function" &&
            MediaRecorder.isTypeSupported(mime)
        );

        const recorder = supportedMime
          ? new MediaRecorder(stream, { mimeType: supportedMime })
          : new MediaRecorder(stream);

        recorder.ondataavailable = (event: BlobEvent) => {
          if (event.data && event.data.size > 0) {
            audioChunksRef.current.push(event.data);
          }
        };

        recorder.onstop = async () => {
          stopTimer();
          stream.getTracks().forEach((track) => track.stop());
          mediaStreamRef.current = null;
          setIsListening(false);
          setIsPaused(false);

          const blobType = recorder.mimeType || supportedMime || "audio/webm";
          const audioBlob = new Blob(audioChunksRef.current, { type: blobType });
          audioChunksRef.current = [];

          if (audioBlob.size < 100) {
            setDictationError(
              "Recording was too short. Hold and speak for at least a second before stopping."
            );
            return;
          }

          setRecordedDurationSeconds(Math.max(1, activeSecondsRef.current));
          setReplayAudio(audioBlob);
          await transcribeAudioBlob(audioBlob, "response.webm");
        };

        mediaRecorderRef.current = recorder;
        recorder.start(250);
        setIsListening(true);
        startActiveTimer();
        return;
      } catch (err) {
        stopTimer();
        mediaStreamRef.current?.getTracks().forEach((track) => track.stop());
        mediaStreamRef.current = null;
        setIsListening(false);

        const errName = err instanceof DOMException ? err.name : "";
        if (errName === "NotAllowedError" || errName === "PermissionDeniedError") {
          setDictationError(
            "Microphone permission was denied or blocked in this browser. Allow microphone access in site settings, or type your response below."
          );
        } else if (errName === "NotFoundError" || errName === "DevicesNotFoundError") {
          setDictationError("No microphone was found on this device.");
        } else if (errName === "NotReadableError") {
          setDictationError(
            "Your microphone is currently in use by another application."
          );
        } else {
          setDictationError(
            "Could not access microphone in this browser. Please check permissions or type your response."
          );
        }
        return;
      }
    }

    if (speechSupported) {
      startSpeechRecognitionFallback();
      return;
    }

    setDictationError(
      user.isAuthenticated
        ? "Microphone recording is unavailable in this browser."
        : "Sign in to enable voice dictation."
    );
  }

  async function handleEvaluate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isEvaluating) return;
    setErrorMessage(null);

    if (!user.isAuthenticated) {
      setErrorMessage("Please sign in to run and save AI coaching sessions.");
      return;
    }

    const promptTitle = useCustomPrompt
      ? customTitle.trim()
      : activePrompt.title;
    const promptQuestion = useCustomPrompt
      ? customQuestion.trim()
      : activePrompt.question;
    const promptCategory = useCustomPrompt
      ? customCategory
      : activePrompt.category;

    if (!promptTitle || !promptQuestion) {
      setErrorMessage("Please provide both a prompt title and question.");
      return;
    }

    if (responseText.trim().length < 20) {
      setErrorMessage(
        "Please write at least 20 characters so the coach can evaluate your structure and technical clarity."
      );
      return;
    }

    setIsEvaluating(true);
    try {
      const res = await fetch("/api/communication-coach", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          engineeringBranch: branchId,
          promptCategory,
          promptTitle,
          promptQuestion,
          studentResponse: responseText.trim(),
          resumeId: selectedResumeId !== "none" ? selectedResumeId : undefined,
          durationSeconds: recordedDurationSeconds ?? undefined,
          pauseCount: recordedDurationSeconds ? pauseCount : undefined,
        }),
      });

      const payload = (await res.json()) as {
        session?: CommunicationSessionRecord;
        error?: string;
      };

      if (!res.ok || !payload.session) {
        setErrorMessage(
          payload.error ?? "Unable to evaluate your response right now."
        );
        return;
      }

      setSessions((prev) => [payload.session!, ...prev]);
      setActiveEvaluation(payload.session);
      router.refresh();
    } catch {
      setErrorMessage("Network error while contacting the coaching endpoint.");
    } finally {
      setIsEvaluating(false);
    }
  }

  async function handleDeleteSession(sessionId: string) {
    setDeletingId(sessionId);
    setErrorMessage(null);
    try {
      const res = await fetch(`/api/communication-coach?id=${encodeURIComponent(sessionId)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        setErrorMessage("Could not delete session.");
        return;
      }
      setSessions((prev) => {
        const next = prev.filter((item) => item.id !== sessionId);
        if (activeEvaluation?.id === sessionId) {
          setActiveEvaluation(next[0] ?? null);
        }
        return next;
      });
      router.refresh();
    } catch {
      setErrorMessage("Network error while deleting session.");
    } finally {
      setDeletingId(null);
    }
  }

  async function handleCopyRewrite(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedRewrite(true);
      setTimeout(() => setCopiedRewrite(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  }

  async function handleGenerateFromResume() {
    setErrorMessage(null);
    if (!user.isAuthenticated || !geminiConfigured) {
      setErrorMessage("Sign in with Gemini configured to generate resume-based questions.");
      return;
    }
    if (selectedResumeId === "none") {
      setErrorMessage("Select a saved resume first.");
      return;
    }
    setIsGeneratingResumePrompt(true);
    try {
      const res = await fetch("/api/communication-coach", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "generate_prompt",
          engineeringBranch: branchId,
          promptCategory: customCategory,
          resumeId: selectedResumeId,
        }),
      });
      const data = (await res.json()) as {
        prompt?: { title: string; question: string };
        error?: string;
      };
      if (!res.ok || !data.prompt) {
        setErrorMessage(data.error ?? "Failed to create prompt from resume.");
        return;
      }
      setCustomTitle(data.prompt.title);
      setCustomQuestion(data.prompt.question);
      setUseCustomPrompt(true);
    } catch {
      setErrorMessage("Network error while generating resume prompt.");
    } finally {
      setIsGeneratingResumePrompt(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="electric" className="font-mono">
              Module 01 • Beta
            </Badge>
            <Badge variant={geminiConfigured ? "success" : "warning"}>
              {geminiConfigured ? "Gemini Connected" : "Gemini API Key Needed"}
            </Badge>
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-navy-900">
            AI Communication Coach
          </h2>
          <p className="text-sm text-slate-600 max-w-2xl">
            Practice crisp project pitches, STAR behavioral answers, and branch-specific
            technical explanations with structured rubric scoring.
          </p>
        </div>

        <div className="w-full lg:w-64 space-y-1.5">
          <Label htmlFor="coach-branch" className="text-xs uppercase tracking-wider text-slate-500">
            Engineering Track
          </Label>
          <BranchSelect
            id="coach-branch"
            value={branchId}
            onValueChange={setBranchId}
          />
        </div>
      </div>

      {/* Auth / Env Notices */}
      {!user.isAuthenticated && (
        <div className="flex flex-col gap-3 rounded-xl border border-blue-200 bg-electric-50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5 text-xs text-navy-900">
            <Info className="h-4 w-4 text-electric-500 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Sign in to evaluate and save sessions</p>
              <p className="mt-0.5 text-slate-600">
                You can browse prompts in preview mode, and sign in to run live AI
                evaluations stored privately in your Supabase account.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button variant="outline" size="sm" asChild>
              <Link href="/login">Sign In</Link>
            </Button>
            <Button variant="electric" size="sm" asChild>
              <Link href="/signup">Create Account</Link>
            </Button>
          </div>
        </div>
      )}

      {user.isAuthenticated && !geminiConfigured && (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
          <AlertCircle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">GEMINI_API_KEY is not configured yet</p>
            <p className="mt-0.5 text-amber-800 leading-relaxed">
              Add your server-side <code className="font-mono bg-white px-1 py-0.5 rounded">GEMINI_API_KEY</code> in{" "}
              <code className="font-mono bg-white px-1 py-0.5 rounded">.env.local</code> (and Vercel Project Settings) to enable live evaluations.
            </p>
          </div>
        </div>
      )}

      {/* Main Workspace Grid */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Prompt Picker & Composer */}
        <div className="lg:col-span-6 space-y-6">
          <Card>
            <CardHeader className="pb-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-lg">1. Select Practice Prompt</CardTitle>
                  <CardDescription>
                    Curated for your branch or enter your own interview question.
                  </CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAllPrompts((prev) => !prev)}
                    className="text-xs font-semibold text-slate-600 hover:text-navy-900 cursor-pointer"
                  >
                    {showAllPrompts ? "Branch-filtered" : "Show all branches"}
                  </button>
                  <span className="text-slate-300">•</span>
                  <button
                    type="button"
                    onClick={() => setUseCustomPrompt((prev) => !prev)}
                    className="text-xs font-semibold text-electric-500 hover:underline cursor-pointer"
                  >
                    {useCustomPrompt ? "Use preset" : "Custom prompt"}
                  </button>
                </div>
              </div>
            </CardHeader>

            <CardContent className="space-y-4">
              {/* Resume-Based Question Generator */}
              <div className="rounded-xl border border-blue-200/80 bg-electric-50/50 p-3.5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-navy-900">
                    <FileText className="h-3.5 w-3.5 text-electric-500" />
                    Generate Question Based on Your Resume
                  </div>
                  {savedResumes.length === 0 && (
                    <Link
                      href="/dashboard/resume-builder"
                      className="text-[11px] font-semibold text-electric-500 hover:underline"
                    >
                      Build or import a resume →
                    </Link>
                  )}
                </div>
                {savedResumes.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2">
                    <Select
                      value={selectedResumeId}
                      onValueChange={setSelectedResumeId}
                    >
                      <SelectTrigger className="h-8 flex-1 min-w-44 bg-white text-xs">
                        <SelectValue placeholder="Choose saved resume" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">No resume context</SelectItem>
                        {savedResumes.map((r) => (
                          <SelectItem key={r.id} value={r.id}>
                            {r.title} ({r.target_role})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>

                    <Button
                      type="button"
                      variant="electric"
                      size="sm"
                      disabled={
                        isGeneratingResumePrompt ||
                        selectedResumeId === "none" ||
                        !user.isAuthenticated ||
                        !geminiConfigured
                      }
                      onClick={() => void handleGenerateFromResume()}
                      className="h-8 text-xs"
                    >
                      {isGeneratingResumePrompt ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Sparkles className="h-3.5 w-3.5" />
                      )}
                      Ask About My Resume
                    </Button>
                  </div>
                )}
              </div>

              {useCustomPrompt ? (
                <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="custom-title">Prompt Title</Label>
                      <Input
                        id="custom-title"
                        placeholder="e.g. Capstone Cooling System Pitch"
                        value={customTitle}
                        onChange={(e) => setCustomTitle(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="custom-category">Category</Label>
                      <Select
                        value={customCategory}
                        onValueChange={(v) =>
                          setCustomCategory(v as typeof customCategory)
                        }
                      >
                        <SelectTrigger id="custom-category">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="project_pitch">Project Pitch</SelectItem>
                          <SelectItem value="technical_explanation">Technical Explanation</SelectItem>
                          <SelectItem value="behavioral_star">STAR Behavioral</SelectItem>
                          <SelectItem value="system_tradeoff">System Tradeoff</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="custom-question">Interview Question</Label>
                    <textarea
                      id="custom-question"
                      rows={3}
                      placeholder="Paste or type the interview prompt you want to practice..."
                      value={customQuestion}
                      onChange={(e) => setCustomQuestion(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-navy-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-500/25 focus-visible:border-electric-500"
                    />
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap gap-2">
                    {availablePrompts.map((prompt) => {
                      const active = prompt.id === activePrompt.id;
                      return (
                        <button
                          key={prompt.id}
                          type="button"
                          onClick={() => setSelectedPromptId(prompt.id)}
                          className={cn(
                            "rounded-lg border px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer text-left",
                            active
                              ? "border-electric-500 bg-navy-900 text-white"
                              : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                          )}
                        >
                          {prompt.title}
                        </button>
                      );
                    })}
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Badge variant="electric">{activePrompt.categoryLabel}</Badge>
                      <span className="inline-flex items-center gap-1 text-xs font-mono text-slate-500">
                        <Clock className="h-3.5 w-3.5" />
                        Target ~{activePrompt.targetSeconds}s
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-navy-900 leading-relaxed">
                      {activePrompt.question}
                    </p>
                    <p className="text-xs text-slate-500">
                      Focus: {activePrompt.evaluationFocus}
                    </p>
                  </div>
                </>
              )}

              {/* Response Form */}
              <form onSubmit={handleEvaluate} className="space-y-3.5 pt-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Label htmlFor="student-response">2. Your Spoken / Written Draft</Label>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      ref={audioFileInputRef}
                      type="file"
                      accept="audio/*,.mp3,.wav,.webm,.m4a,.ogg"
                      className="hidden"
                      onChange={(e) => void handleAudioFileUpload(e)}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={isTranscribing || isListening || isEvaluating}
                      onClick={() => {
                        if (!audioConsent) {
                          setDictationError(
                            "Please confirm microphone & audio upload consent below first."
                          );
                          return;
                        }
                        audioFileInputRef.current?.click();
                      }}
                    >
                      <Upload className="h-3.5 w-3.5" />
                      Upload Audio
                    </Button>

                    {(mediaRecorderSupported || speechSupported) && (
                      <>
                        {!isListening ? (
                          <Button
                            type="button"
                            variant="electric"
                            size="sm"
                            disabled={isTranscribing || isEvaluating}
                            onClick={toggleDictation}
                          >
                            {isTranscribing ? (
                              <>
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                Transcribing...
                              </>
                            ) : (
                              <>
                                <Mic className="h-3.5 w-3.5" />
                                Start Recording
                              </>
                            )}
                          </Button>
                        ) : (
                          <>
                            {mediaRecorderRef.current && (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={handlePauseResumeRecording}
                              >
                                {isPaused ? (
                                  <>
                                    <Play className="h-3.5 w-3.5 text-electric-500" />
                                    Resume ({recordingSeconds}s)
                                  </>
                                ) : (
                                  <>
                                    <Pause className="h-3.5 w-3.5 text-amber-600" />
                                    Pause ({recordingSeconds}s)
                                  </>
                                )}
                              </Button>
                            )}
                            <Button
                              type="button"
                              variant="destructive"
                              size="sm"
                              onClick={handleStopRecording}
                            >
                              <Square className="h-3.5 w-3.5" />
                              Stop
                            </Button>
                          </>
                        )}
                      </>
                    )}
                  </div>
                </div>

                {/* Explicit Consent Check before Microphone / Audio Upload */}
                <label className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={audioConsent}
                    onChange={(e) => {
                      setAudioConsent(e.target.checked);
                      if (e.target.checked) setDictationError(null);
                    }}
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-electric-500 focus:ring-electric-500"
                  />
                  <span>
                    <strong className="inline-flex items-center gap-1 text-navy-900">
                      <ShieldCheck className="h-3.5 w-3.5 text-electric-500" />
                      Audio &amp; Microphone Consent:
                    </strong>{" "}
                    Allow browser microphone recording or audio file upload to
                    transcribe your spoken response on our server. Raw audio stays
                    temporary for local replay and is not permanently stored (see{" "}
                    <Link href="/privacy" className="text-electric-500 hover:underline">
                      Privacy Policy
                    </Link>
                    ).
                  </span>
                </label>

                {/* Replay Controls for Recorded or Uploaded Audio */}
                {recordedAudioUrl && (
                  <div className="rounded-xl border border-blue-200 bg-electric-50/50 p-3 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-navy-900">
                        Audio Clip Ready for Replay
                        {recordedDurationSeconds ? ` (${recordedDurationSeconds}s • ${pauseCount} pause${pauseCount === 1 ? "" : "s"})` : ""}
                      </span>
                      {recordedBlob && (
                        <button
                          type="button"
                          disabled={isTranscribing}
                          onClick={() => void transcribeAudioBlob(recordedBlob, "replay.webm")}
                          className="font-semibold text-electric-500 hover:underline cursor-pointer disabled:opacity-50"
                        >
                          {isTranscribing ? "Transcribing..." : "Re-transcribe clip"}
                        </button>
                      )}
                    </div>
                    <audio controls src={recordedAudioUrl} className="w-full h-9" />
                  </div>
                )}

                {dictationError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900"
                  >
                    <AlertCircle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                    <span>{dictationError}</span>
                  </div>
                )}

                <textarea
                  id="student-response"
                  rows={7}
                  placeholder="Write, record, or upload audio to draft your interview answer..."
                  value={responseText}
                  onChange={(e) => setResponseText(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white p-3.5 text-sm leading-relaxed text-navy-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-500/25 focus-visible:border-electric-500"
                />

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                  <span className="font-mono">
                    {wordCount} words •{" "}
                    {recordedDurationSeconds && recordedDurationSeconds > 0 && wordCount > 0
                      ? `${Math.round((wordCount / recordedDurationSeconds) * 60)} WPM measured (${recordedDurationSeconds}s)`
                      : `~${estimatedSeconds}s estimated pace`}
                  </span>
                  <span>Min. 20 characters for rubric scoring</span>
                </div>

                {errorMessage && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800"
                  >
                    <AlertCircle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
                    <span>{errorMessage}</span>
                  </div>
                )}

                <Button
                  type="submit"
                  variant="electric"
                  size="lg"
                  className="w-full"
                  disabled={isEvaluating || !user.isAuthenticated || !geminiConfigured}
                >
                  {isEvaluating ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Evaluating with Gemini...
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4" />
                      Evaluate &amp; Save Feedback
                    </>
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>

        {/* Right: Evaluation Output, Grammar, Pace Comparison & Saved History */}
        <div className="lg:col-span-6 space-y-6">
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-lg">AI Rubric Feedback</CardTitle>
                  <CardDescription>
                    {activeEvaluation
                      ? `${activeEvaluation.prompt_title} • ${new Date(
                          activeEvaluation.created_at
                        ).toLocaleDateString()}`
                      : "Submit a response to inspect clarity, structure, grammar, vocabulary, and pace diagnostics."}
                  </CardDescription>
                </div>
                {activeEvaluation && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setResponseText("");
                      setRecordedDurationSeconds(null);
                      setPauseCount(0);
                      setRecordedAudioUrl(null);
                      setRecordedBlob(null);
                    }}
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Practice Another Attempt
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent>
              {activeEvaluation ? (() => {
                const paceMatch = activeEvaluation.coach_summary.match(
                  /\[Pace:\s*(\d+)\s*WPM\s*•\s*Duration:\s*(\d+)s(?:\s*•\s*Pauses:\s*(\d+))?\]/i
                );
                const cleanSummary = activeEvaluation.coach_summary
                  .replace(/\s*\[Pace:[^\]]+\]/i, "")
                  .trim();
                const measuredWpm = paceMatch ? Number(paceMatch[1]) : null;
                const measuredDuration = paceMatch ? Number(paceMatch[2]) : null;
                const measuredPauses = paceMatch && paceMatch[3] ? Number(paceMatch[3]) : null;

                const grammarItems = activeEvaluation.improvements
                  .filter((i) => i.startsWith("[Grammar & Vocab]"))
                  .map((i) => i.replace(/^\[Grammar & Vocab\]\s*/, ""));
                const generalImprovements = activeEvaluation.improvements.filter(
                  (i) => !i.startsWith("[Grammar & Vocab]")
                );

                // Find prior attempt for progress comparison (prefer same prompt title, fallback previous session)
                const otherSessions = sessions.filter(
                  (s) => s.id !== activeEvaluation.id
                );
                const samePromptPrev = otherSessions.find(
                  (s) => s.prompt_title === activeEvaluation.prompt_title
                );
                const comparisonBaseline = samePromptPrev ?? otherSessions[0] ?? null;

                return (
                <div className="space-y-5">
                  {/* Overall & Metrics */}
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <div className="rounded-xl border border-blue-200 bg-electric-50/70 p-3 text-center">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-blue-700">
                        Overall
                      </p>
                      <p className="mt-1 font-mono text-2xl font-bold text-navy-900">
                        {activeEvaluation.overall_score}
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-center">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        Clarity
                      </p>
                      <p className="mt-1 font-mono text-2xl font-bold text-navy-900">
                        {activeEvaluation.clarity_score}
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-center">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        Structure
                      </p>
                      <p className="mt-1 font-mono text-2xl font-bold text-navy-900">
                        {activeEvaluation.structure_score}
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-center">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        Precision
                      </p>
                      <p className="mt-1 font-mono text-2xl font-bold text-navy-900">
                        {activeEvaluation.technical_precision_score}
                      </p>
                    </div>
                  </div>

                  {/* Attempt Progress Comparison */}
                  {comparisonBaseline && (
                    <div className="rounded-xl border border-blue-200/80 bg-electric-50/50 p-3.5 space-y-2">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="inline-flex items-center gap-1.5 font-bold text-navy-900">
                          <TrendingUp className="h-3.5 w-3.5 text-electric-500" />
                          Progress Comparison (
                          {samePromptPrev ? "Previous Attempt on Prompt" : "Previous Session"})
                        </span>
                        <span className="font-mono text-[11px] text-slate-500">
                          {new Date(comparisonBaseline.created_at).toLocaleDateString()}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                        {[
                          {
                            label: "Overall",
                            diff:
                              activeEvaluation.overall_score -
                              comparisonBaseline.overall_score,
                          },
                          {
                            label: "Clarity",
                            diff:
                              activeEvaluation.clarity_score -
                              comparisonBaseline.clarity_score,
                          },
                          {
                            label: "Structure",
                            diff:
                              activeEvaluation.structure_score -
                              comparisonBaseline.structure_score,
                          },
                          {
                            label: "Fillers",
                            diff:
                              comparisonBaseline.filler_word_count -
                              activeEvaluation.filler_word_count,
                            invertLabel: true,
                          },
                        ].map((m) => (
                          <div
                            key={m.label}
                            className="rounded-lg bg-white px-2.5 py-1.5 border border-slate-200/80 flex items-center justify-between"
                          >
                            <span className="text-slate-600">{m.label}</span>
                            <span
                              className={cn(
                                "font-mono font-bold",
                                m.diff > 0
                                  ? "text-emerald-700"
                                  : m.diff < 0
                                    ? "text-rose-700"
                                    : "text-slate-500"
                              )}
                            >
                              {m.invertLabel
                                ? m.diff > 0
                                  ? `-${m.diff} fewer`
                                  : m.diff < 0
                                    ? `+${Math.abs(m.diff)} more`
                                    : "0"
                                : `${m.diff > 0 ? "+" : ""}${m.diff}`}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Progress Bars & Pace / Pause Diagnostics */}
                  <div className="space-y-2.5 rounded-xl border border-slate-200 p-4">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-navy-900">Clarity</span>
                      <span className="font-mono text-slate-500">
                        {activeEvaluation.clarity_score}%
                      </span>
                    </div>
                    <Progress value={activeEvaluation.clarity_score} />

                    <div className="flex items-center justify-between text-xs pt-1">
                      <span className="font-medium text-navy-900">Structure</span>
                      <span className="font-mono text-slate-500">
                        {activeEvaluation.structure_score}%
                      </span>
                    </div>
                    <Progress value={activeEvaluation.structure_score} />

                    <div className="flex items-center justify-between text-xs pt-1">
                      <span className="font-medium text-navy-900">
                        Technical Precision
                      </span>
                      <span className="font-mono text-slate-500">
                        {activeEvaluation.technical_precision_score}%
                      </span>
                    </div>
                    <Progress value={activeEvaluation.technical_precision_score} />

                    <div className="pt-2.5 flex flex-wrap items-center gap-3 text-xs font-mono text-slate-500 border-t border-slate-100 mt-3">
                      <span>Words: {activeEvaluation.word_count}</span>
                      <span>Fillers: {activeEvaluation.filler_word_count}</span>
                      {measuredWpm !== null && (
                        <span className="inline-flex items-center gap-1 text-navy-900 font-semibold">
                          <Gauge className="h-3.5 w-3.5 text-electric-500" />
                          Pace: {measuredWpm} WPM ({measuredDuration}s)
                        </span>
                      )}
                      {measuredPauses !== null && (
                        <span>Pauses: {measuredPauses}</span>
                      )}
                      <span>Model: {activeEvaluation.model_used}</span>
                    </div>
                  </div>

                  {/* Summary */}
                  <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wider text-navy-900 mb-1.5">
                      Coach Summary
                    </p>
                    <p className="text-sm leading-relaxed text-slate-700">
                      {cleanSummary}
                    </p>
                  </div>

                  {/* Strengths & Improvements */}
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
                      <p className="text-xs font-semibold uppercase tracking-wider text-emerald-800 mb-2">
                        Strengths
                      </p>
                      <ul className="space-y-1.5">
                        {activeEvaluation.strengths.map((item) => (
                          <li
                            key={item}
                            className="flex items-start gap-2 text-xs leading-relaxed text-emerald-950"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0 mt-0.5" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4">
                      <p className="text-xs font-semibold uppercase tracking-wider text-amber-800 mb-2">
                        Structure &amp; Technical Improvements
                      </p>
                      <ul className="space-y-1.5">
                        {generalImprovements.map((item) => (
                          <li
                            key={item}
                            className="flex items-start gap-2 text-xs leading-relaxed text-amber-950"
                          >
                            <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-amber-600 shrink-0" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Grammar & Vocabulary Feedback */}
                  {grammarItems.length > 0 && (
                    <div className="rounded-xl border border-blue-200 bg-electric-50/50 p-4 space-y-2">
                      <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-navy-900">
                        <BookOpenCheck className="h-3.5 w-3.5 text-electric-500" />
                        Grammar &amp; Technical Vocabulary Feedback
                      </p>
                      <ul className="space-y-1.5">
                        {grammarItems.map((item) => (
                          <li
                            key={item}
                            className="flex items-start gap-2 text-xs leading-relaxed text-slate-700"
                          >
                            <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-electric-500 shrink-0" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Improved Model Rewrite */}
                  <div className="rounded-xl border border-navy-800/15 bg-navy-900 p-4 text-white space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold uppercase tracking-wider text-electric-400">
                        Polished Executive Rewrite
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          handleCopyRewrite(activeEvaluation.improved_rewrite)
                        }
                        className="inline-flex items-center gap-1 rounded-md bg-white/10 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-white/20 cursor-pointer"
                      >
                        {copiedRewrite ? (
                          <>
                            <Check className="h-3 w-3 text-emerald-400" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" />
                            Copy
                          </>
                        )}
                      </button>
                    </div>
                    <p className="text-sm leading-relaxed text-slate-200">
                      {activeEvaluation.improved_rewrite}
                    </p>
                  </div>
                </div>
                );
              })() : (
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-6 py-12 text-center">
                  <Sparkles className="h-8 w-8 text-slate-400 mb-3" />
                  <p className="text-sm font-semibold text-navy-900">
                    No evaluation displayed yet
                  </p>
                  <p className="mt-1 max-w-sm text-xs leading-relaxed text-slate-500">
                    Draft or dictate your answer on the left and click{" "}
                    <strong>Evaluate &amp; Save Feedback</strong> to receive
                    detailed rubric scores and an improved rewrite.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Saved Sessions History */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <History className="h-4 w-4 text-electric-500" />
                  <CardTitle className="text-lg">Saved Sessions</CardTitle>
                </div>
                <Badge variant="secondary" className="font-mono text-[11px]">
                  {sessions.length} saved
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              {sessions.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/60 p-6 text-center text-xs text-slate-500">
                  {user.isAuthenticated
                    ? "Your evaluated coaching sessions will be saved here automatically."
                    : "Sign in to view and store your coaching history across sessions."}
                </div>
              ) : (
                <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                  {sessions.map((session) => {
                    const isSelected = activeEvaluation?.id === session.id;
                    return (
                      <div
                        key={session.id}
                        className={cn(
                          "flex items-center justify-between gap-3 rounded-xl border p-3 transition-colors",
                          isSelected
                            ? "border-electric-500 bg-electric-50/50"
                            : "border-slate-200 bg-white hover:bg-slate-50"
                        )}
                      >
                        <button
                          type="button"
                          onClick={() => setActiveEvaluation(session)}
                          className="min-w-0 flex-1 text-left cursor-pointer"
                        >
                          <p className="text-sm font-semibold text-navy-900 truncate">
                            {session.prompt_title}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-500 font-mono">
                            Score {session.overall_score}/100 •{" "}
                            {new Date(session.created_at).toLocaleDateString()}
                          </p>
                        </button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={`Delete ${session.prompt_title}`}
                          disabled={deletingId === session.id}
                          onClick={() => handleDeleteSession(session.id)}
                        >
                          {deletingId === session.id ? (
                            <Loader2 className="h-4 w-4 animate-spin text-slate-400" />
                          ) : (
                            <Trash2 className="h-4 w-4 text-slate-400 hover:text-red-600" />
                          )}
                        </Button>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
