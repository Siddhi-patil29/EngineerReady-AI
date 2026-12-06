"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, CheckCircle2, Loader2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface DataDeletionCardProps {
  isAuthenticated: boolean;
}

export function DataDeletionCard({ isAuthenticated }: DataDeletionCardProps) {
  const router = useRouter();
  const [confirmText, setConfirmText] = useState("");
  const [deletingScope, setDeletingScope] = useState<
    "practice_data" | "reset_and_signout" | null
  >(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  if (!isAuthenticated) {
    return (
      <p className="text-xs text-slate-500">
        Sign in to access practice history clearing and profile data deletion
        controls.
      </p>
    );
  }

  async function handleDelete(scope: "practice_data" | "reset_and_signout") {
    if (deletingScope !== null) return;
    if (confirmText.trim() !== "DELETE") {
      setErrorMsg('Type "DELETE" in the confirmation box first.');
      return;
    }

    setErrorMsg(null);
    setSuccessMsg(null);
    setDeletingScope(scope);

    try {
      const res = await fetch("/api/account/data", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          confirmation: confirmText.trim(),
          scope,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        message?: string;
      };
      if (!res.ok) {
        setErrorMsg(data.error || "Unable to complete data deletion.");
        return;
      }

      setConfirmText("");
      setSuccessMsg(data.message || "Data deleted successfully.");
      if (scope === "reset_and_signout") {
        router.push("/");
        router.refresh();
      } else {
        router.refresh();
      }
    } catch {
      setErrorMsg("Network error while processing deletion request.");
    } finally {
      setDeletingScope(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs text-amber-900">
        <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          Deleting practice data permanently removes saved communication drills,
          mock interviews, resumes, mock test attempts, roadmaps, placement
          trackers, analytics snapshots, and mentor conversations.
        </p>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
        >
          {errorMsg}
        </div>
      )}

      {successMsg && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{successMsg}</span>
        </div>
      )}

      <div className="space-y-1.5">
        <Label htmlFor="delete-confirm-input" className="text-xs">
          Type <strong className="font-mono">DELETE</strong> to unlock removal
        </Label>
        <Input
          id="delete-confirm-input"
          value={confirmText}
          onChange={(e) => setConfirmText(e.target.value)}
          placeholder="DELETE"
          className="max-w-xs font-mono text-xs"
        />
      </div>

      <div className="flex flex-wrap gap-2.5">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={confirmText.trim() !== "DELETE" || deletingScope !== null}
          onClick={() => void handleDelete("practice_data")}
          className="border-red-200 text-red-700 hover:bg-red-50 hover:text-red-800"
        >
          {deletingScope === "practice_data" ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Trash2 className="h-3.5 w-3.5" />
          )}
          Clear All Practice Data
        </Button>

        <Button
          type="button"
          variant="destructive"
          size="sm"
          disabled={confirmText.trim() !== "DELETE" || deletingScope !== null}
          onClick={() => void handleDelete("reset_and_signout")}
        >
          {deletingScope === "reset_and_signout" ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Trash2 className="h-3.5 w-3.5" />
          )}
          Delete My Data &amp; Sign Out
        </Button>
      </div>
    </div>
  );
}
