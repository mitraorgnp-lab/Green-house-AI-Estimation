"use client";

import React, { useEffect, useState } from "react";

interface NumericInputProps
  extends Omit<
    React.InputHTMLAttributes<HTMLInputElement>,
    "type" | "value" | "onChange"
  > {
  value: number;
  onValueChange: (next: number) => void;
  min?: number;
  max?: number;
  allowDecimal?: boolean;
  fallbackValue?: number;
}

/**
 * Controlled numeric input that lets users freely clear the field and type
 * new numbers (e.g., deleting "3" and typing "12") without ever injecting a
 * stray leading "0" ("012").
 */
export function NumericInput({
  value,
  onValueChange,
  min,
  max,
  allowDecimal = true,
  fallbackValue,
  onFocus,
  onBlur,
  ...rest
}: NumericInputProps) {
  const [draft, setDraft] = useState<string>(
    Number.isFinite(value) ? String(value) : ""
  );
  const [focused, setFocused] = useState(false);

  // Sync external state changes (e.g. Reset button or presets) when not editing
  useEffect(() => {
    if (!focused) {
      setDraft(Number.isFinite(value) ? String(value) : "");
    }
  }, [value, focused]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;

    // Allow clearing the input completely while typing
    if (raw === "") {
      setDraft("");
      return;
    }

    // Validate numeric pattern (optional decimal)
    const pattern = allowDecimal ? /^\d*\.?\d*$/ : /^\d*$/;
    if (!pattern.test(raw)) return;

    // Strip redundant leading zeros like "012" -> "12" (keep "0" or "0.5")
    const cleaned =
      raw.length > 1 && raw.startsWith("0") && !raw.startsWith("0.")
        ? raw.replace(/^0+/, "") || "0"
        : raw;

    setDraft(cleaned);

    // Don't fire numeric update on trailing decimal point like "3."
    if (cleaned.endsWith(".")) return;

    const parsed = Number(cleaned);
    if (Number.isFinite(parsed)) {
      onValueChange(parsed);
    }
  };

  const handleFocus = (e: React.FocusEvent<HTMLInputElement>) => {
    setFocused(true);
    onFocus?.(e);
  };

  const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    setFocused(false);
    let parsed = draft.trim() === "" ? NaN : Number(draft);
    if (!Number.isFinite(parsed)) {
      parsed =
        fallbackValue !== undefined
          ? fallbackValue
          : min !== undefined
            ? min
            : 0;
    }
    if (min !== undefined && parsed < min) parsed = min;
    if (max !== undefined && parsed > max) parsed = max;

    onValueChange(parsed);
    setDraft(String(parsed));
    onBlur?.(e);
  };

  return (
    <input
      {...rest}
      type="text"
      inputMode={allowDecimal ? "decimal" : "numeric"}
      value={draft}
      onChange={handleChange}
      onFocus={handleFocus}
      onBlur={handleBlur}
    />
  );
}
