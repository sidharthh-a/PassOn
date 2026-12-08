"use client";

import type { ReactNode } from "react";

/** Native confirm before a destructive form submit (delete / remove). */
export function ConfirmSubmitButton({
  message,
  className,
  children,
  ariaLabel,
}: {
  message: string;
  className?: string;
  children: ReactNode;
  ariaLabel?: string;
}) {
  return (
    <button
      type="submit"
      className={className}
      aria-label={ariaLabel}
      onClick={(event) => {
        if (!window.confirm(message)) event.preventDefault();
      }}
    >
      {children}
    </button>
  );
}
