"use client";

import { X } from "lucide-react";
import { useEffect, useId, useRef, type ReactNode } from "react";

/**
 * Reference dialog treatment on the native <dialog> element:
 * focus trap + Escape handling + inert backdrop come from showModal(); focus returns to the opener on close.
 */
export function GlassModal({
  title,
  description,
  close,
  size = "md",
  children,
}: {
  title: string;
  description?: string;
  close: () => void;
  size?: "md" | "lg" | "drawer";
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const labelId = useId();
  const descId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    // Prefer the first form control; otherwise the native default (first focusable) applies.
    dialog.querySelector<HTMLElement>("input:not([type=hidden]), textarea, select")?.focus();
    return () => {
      document.body.style.overflow = previous;
      if (dialog.open) dialog.close();
    };
  }, []);

  return (
    <dialog
      ref={ref}
      className="gd-dialog"
      data-size={size === "md" ? undefined : size}
      aria-labelledby={labelId}
      aria-describedby={description ? descId : undefined}
      onClose={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) e.currentTarget.close();
      }}
    >
      <section className="gd-dialog-inner">
        <header>
          <div>
            <h2 id={labelId}>{title}</h2>
            {description && (
              <p className="gd-dialog-sub" id={descId}>
                {description}
              </p>
            )}
          </div>
          <button type="button" className="gd-icon-button" aria-label="Close dialog" onClick={() => ref.current?.close()}>
            <X aria-hidden="true" />
          </button>
        </header>
        {children}
      </section>
    </dialog>
  );
}
