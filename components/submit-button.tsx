"use client";

import type { MouseEvent, ReactNode } from "react";
import { useFormStatus } from "react-dom";

/**
 * Shared submit button with a fixed footprint. Every label sits in the same
 * grid cell and only its opacity changes, so the button is always as wide as
 * its longest label and never reflows when the state changes.
 *
 * Inside a `<form action={...}>` the pending state comes from useFormStatus.
 * For forms with a custom submit handler, pass `pending` yourself.
 */
export function SubmitButton({
  idle,
  pendingLabel,
  successLabel,
  pending,
  success = false,
  variant = "primary",
  fullWidth = false,
  className = "",
  icon,
  disabled = false,
  onClick,
  name,
  value,
}: {
  idle: string;
  pendingLabel: string;
  successLabel?: string;
  pending?: boolean;
  success?: boolean;
  variant?: "primary" | "secondary";
  fullWidth?: boolean;
  className?: string;
  icon?: ReactNode;
  disabled?: boolean;
  onClick?: (event: MouseEvent<HTMLButtonElement>) => void;
  name?: string;
  value?: string;
}) {
  const formStatus = useFormStatus();
  const isPending = pending ?? formStatus.pending;
  const isSuccess = success && !isPending;
  const state = isPending ? "pending" : isSuccess ? "success" : "idle";
  const base = variant === "primary" ? "btn-primary" : "btn-secondary";

  const labels: { key: "idle" | "pending" | "success"; text: string }[] = [
    { key: "idle", text: idle },
    { key: "pending", text: pendingLabel },
  ];
  if (successLabel) labels.push({ key: "success", text: successLabel });

  return (
    <button
      type="submit"
      name={name}
      value={value}
      onClick={onClick}
      disabled={disabled || isPending}
      aria-busy={isPending || undefined}
      className={`${base} relative inline-grid shrink-0 place-items-center px-5 ${fullWidth ? "w-full" : ""} ${className}`}
    >
      {labels.map(({ key, text }) => {
        const active = state === key;
        return (
          <span
            key={key}
            aria-hidden={!active}
            className={`col-start-1 row-start-1 inline-flex items-center justify-center gap-2 whitespace-nowrap transition-opacity duration-150 ${
              active ? "opacity-100" : "pointer-events-none opacity-0"
            }`}
          >
            {key === "pending" && (
              <span
                aria-hidden
                className="size-4 shrink-0 animate-spin rounded-full border-2 border-current border-t-transparent"
              />
            )}
            {key === "idle" && icon ? icon : null}
            {text}
          </span>
        );
      })}
    </button>
  );
}
