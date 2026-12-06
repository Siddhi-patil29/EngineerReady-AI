"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  FileText,
  History,
  Info,
  Loader2,
  Mic,
  MicOff,
  Sparkles,
  Trash2,
} from "lucide-react";
import { ENGINEERING_BRANCHES } from "@/data/branches";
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
  const [branchId, setBranchId] = useState(
    ENGINEERING_BRANCHES.some((b) => b.id === user.branchId)
      ? user.branchId
      : "cse-it"
  );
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

  // Voice dictation (MediaRecorder + Gemini transcription with Web Speech fallback)
  const [mediaRecorderSupported, setMediaRecorderSupported] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [dictationError, setDictationError] = useState<string | null>(null);

  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<BlobPart[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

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

  async function toggleDictation() {
    setDictationError(null);

    if (isListening) {
      stopTimer();
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
        mediaRecorderRef.current.stop();
      }
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    if (mediaRecorderSupported && user.isAuthenticated && geminiConfigured) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        mediaStreamRef.current = stream;
        audioChunksRef.current = [];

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

          const blobType = recorder.mimeType || supportedMime || "audio/webm";
          const audioBlob = new Blob(audioChunksRef.current, { type: blobType });
          audioChunksRef.current = [];

          if (audioBlob.size < 100) {
            setDictationError(
              "Recording was too short. Hold and speak for at least a second before stopping."
            );
            return;
          }

          setIsTranscribing(true);
          try {
            const formData = new FormData();
            formData.append("audio", audioBlob, "response.webm");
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
        };

        mediaRecorderRef.current = recorder;
        recorder.start(250);
        setIsListening(true);
        setRecordingSeconds(0);
        timerRef.current = setInterval(() => {
          setRecordingSeconds((prev) => prev + 1);
        }, 1000);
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
              Module 01 • Phase 2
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
          <Select value={branchId} onValueChange={setBranchId}>
            <SelectTrigger id="coach-branch">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {ENGINEERING_BRANCHES.map((b) => (
                <SelectItem key={b.id} value={b.id}>
                  {b.code} — {b.shortName}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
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
              <form onSubmit={handleEvaluate} className="space-y-3 pt-2">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="student-response">2. Your Spoken / Written Draft</Label>
                  <div className="flex items-center gap-2">
                    {(mediaRecorderSupported || speechSupported) && (
                      <Button
                        type="button"
                        variant={isListening ? "destructive" : "outline"}
                        size="sm"
                        disabled={isTranscribing || isEvaluating}
                        onClick={toggleDictation}
                      >
                        {isTranscribing ? (
                          <>
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            Transcribing...
                          </>
                        ) : isListening ? (
                          <>
                            <MicOff className="h-3.5 w-3.5" />
                            Stop ({recordingSeconds}s)
                          </>
                        ) : (
                          <>
                            <Mic className="h-3.5 w-3.5" />
                            Dictate
                          </>
                        )}
                      </Button>
                    )}
                  </div>
                </div>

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
                  placeholder="Write or dictate your answer as you would deliver it in an interview..."
                  value={responseText}
                  onChange={(e) => setResponseText(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white p-3.5 text-sm leading-relaxed text-navy-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-500/25 focus-visible:border-electric-500"
                />

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                  <span className="font-mono">
                    {wordCount} words • ~{estimatedSeconds}s speaking pace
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

        {/* Right: Evaluation Output & Saved History */}
        <div className="lg:col-span-6 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">AI Rubric Feedback</CardTitle>
              <CardDescription>
                {activeEvaluation
                  ? `${activeEvaluation.prompt_title} • ${new Date(
                      activeEvaluation.created_at
                    ).toLocaleDateString()}`
                  : "Submit a response to inspect clarity, structure, and technical precision scores."}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {activeEvaluation ? (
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

                  {/* Progress Bars & Speech Diagnostics */}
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

                    <div className="pt-2 flex flex-wrap gap-3 text-xs font-mono text-slate-500 border-t border-slate-100 mt-3">
                      <span>Words: {activeEvaluation.word_count}</span>
                      <span>Detected fillers: {activeEvaluation.filler_word_count}</span>
                      <span>Model: {activeEvaluation.model_used}</span>
                    </div>
                  </div>

                  {/* Summary */}
                  <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wider text-navy-900 mb-1.5">
                      Coach Summary
                    </p>
                    <p className="text-sm leading-relaxed text-slate-700">
                      {activeEvaluation.coach_summary}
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
                        Improvements
                      </p>
                      <ul className="space-y-1.5">
                        {activeEvaluation.improvements.map((item) => (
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
              ) : (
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
