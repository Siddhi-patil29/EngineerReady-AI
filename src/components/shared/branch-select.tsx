"use client";

import { useState } from "react";
import {
  CUSTOM_BRANCH_VALUE,
  ENGINEERING_BRANCHES,
  resolvePresetBranchId,
} from "@/data/branches";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface BranchSelectProps {
  id?: string;
  value: string;
  onValueChange: (nextBranch: string) => void;
  triggerClassName?: string;
}

/**
 * Shared branch selector with all 10 engineering branches plus a custom "Other" entry.
 */
export function BranchSelect({
  id,
  value,
  onValueChange,
  triggerClassName,
}: BranchSelectProps) {
  const matchedPreset = resolvePresetBranchId(value);
  const [showCustomInput, setShowCustomInput] = useState(
    Boolean(!matchedPreset && value && value !== CUSTOM_BRANCH_VALUE)
  );
  const [customDraft, setCustomDraft] = useState(
    !matchedPreset && value && value !== CUSTOM_BRANCH_VALUE ? value : ""
  );

  const selectValue =
    showCustomInput || (!matchedPreset && value.trim().length > 0)
      ? CUSTOM_BRANCH_VALUE
      : (matchedPreset ?? "cse");

  return (
    <div className="space-y-2">
      <Select
        value={selectValue}
        onValueChange={(next) => {
          if (next === CUSTOM_BRANCH_VALUE) {
            setShowCustomInput(true);
            if (customDraft.trim().length >= 2) {
              onValueChange(customDraft.trim());
            }
          } else {
            setShowCustomInput(false);
            onValueChange(next);
          }
        }}
      >
        <SelectTrigger id={id} className={triggerClassName}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {ENGINEERING_BRANCHES.map((b) => (
            <SelectItem key={b.id} value={b.id}>
              {b.code} — {b.shortName}
            </SelectItem>
          ))}
          <SelectItem value={CUSTOM_BRANCH_VALUE}>
            Other (Enter Custom Branch...)
          </SelectItem>
        </SelectContent>
      </Select>

      {selectValue === CUSTOM_BRANCH_VALUE && (
        <Input
          placeholder="Type your branch (e.g. Aerospace, Mechatronics, Biomedical)..."
          value={customDraft}
          maxLength={80}
          onChange={(e) => {
            const text = e.target.value;
            setCustomDraft(text);
            if (text.trim().length >= 2) {
              onValueChange(text.trim());
            }
          }}
        />
      )}
    </div>
  );
}
