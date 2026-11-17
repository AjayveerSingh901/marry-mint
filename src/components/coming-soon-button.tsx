"use client";

import { useId, useRef, type ReactNode } from "react";

export function ComingSoonButton({
  children,
  className = "button button-primary",
  feature = "Wedding planning",
}: {
  children: ReactNode;
  className?: string;
  feature?: string;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  return (
    <>
      <button
        type="button"
        className={className}
        onClick={() => dialogRef.current?.showModal()}
      >
        {children}
      </button>
      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        className="coming-soon-dialog"
      >
        <p className="eyebrow">Something lovely is taking shape</p>
        <h2 id={titleId}>Coming soon</h2>
        <p id={descriptionId}>
          {feature} is on the way. For now, explore a preview of how Marry Mint
          will bring your wedding plans together.
        </p>
        <button
          type="button"
          className="button button-primary"
          onClick={() => dialogRef.current?.close()}
        >
          Back to exploring
        </button>
      </dialog>
    </>
  );
}
