"use client";

import { useState } from "react";
import { AlertCircle, CheckCircle2, Loader2, Mail, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function ContactForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [category, setCategory] = useState("feedback");
  const [message, setMessage] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<{
    referenceId: string;
    message: string;
    forwarded: boolean;
  } | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setErrorMsg(null);
    setResult(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, category, message }),
      });
      const data = (await res.json()) as {
        error?: string;
        referenceId?: string;
        message?: string;
        forwarded?: boolean;
      };
      if (!res.ok) {
        setErrorMsg(data.error || "Unable to submit your message.");
        return;
      }
      setResult({
        referenceId: data.referenceId || "ER-LOGGED",
        message: data.message || "Feedback received.",
        forwarded: Boolean(data.forwarded),
      });
      setMessage("");
    } catch {
      setErrorMsg("Network error while sending message.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {errorMsg && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800"
        >
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {result && (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900 space-y-2"
        >
          <div className="flex items-center gap-2 font-semibold">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
            <span>
              Request Logged ({result.referenceId})
            </span>
          </div>
          <p>{result.message}</p>
          {!result.forwarded && (
            <a
              href={`mailto:support@engineerready.ai?subject=${encodeURIComponent(
                `[${result.referenceId}] EngineerReady AI Feedback (${category})`
              )}&body=${encodeURIComponent(`From: ${name} (${email})`)}`}
              className="inline-flex items-center gap-1.5 font-semibold text-electric-500 hover:underline"
            >
              <Mail className="h-3.5 w-3.5" />
              Open in Email Client →
            </a>
          )}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="contact-name">Your Name</Label>
          <Input
            id="contact-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Aarav Sharma"
            required
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="contact-email">Email Address</Label>
          <Input
            id="contact-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="student@college.edu"
            required
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="contact-category">Topic</Label>
        <Select value={category} onValueChange={setCategory}>
          <SelectTrigger id="contact-category">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="feedback">Product Feedback &amp; Suggestions</SelectItem>
            <SelectItem value="branch_request">Request New Branch / Subject Bank</SelectItem>
            <SelectItem value="bug_report">Bug or Accuracy Report</SelectItem>
            <SelectItem value="privacy_request">Privacy or Data Request</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="contact-message">Message</Label>
        <textarea
          id="contact-message"
          rows={5}
          maxLength={2500}
          required
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Describe your feedback, bug report, or engineering branch request..."
          className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-navy-900 placeholder:text-slate-400 focus:border-electric-500 focus:outline-none focus:ring-2 focus:ring-electric-500/20"
        />
      </div>

      <Button type="submit" variant="electric" disabled={submitting}>
        {submitting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Sending...
          </>
        ) : (
          <>
            <Send className="h-4 w-4" />
            Submit Feedback
          </>
        )}
      </Button>
    </form>
  );
}
