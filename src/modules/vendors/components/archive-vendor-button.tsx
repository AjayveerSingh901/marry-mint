"use client";

import { useRouter } from "next/navigation";
import { useId, useRef, useState } from "react";
import type { VendorDetails } from "../contracts";
import styles from "./vendors.module.css";

export function ArchiveVendorButton({
  vendor,
  returnToList = false,
}: {
  vendor: VendorDetails;
  returnToList?: boolean;
}) {
  const router = useRouter();
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const submitting = useRef(false);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");

  async function archive() {
    if (submitting.current) return;
    submitting.current = true;
    setPending(true);
    setMessage("");
    try {
      const response = await fetch(`/api/vendors/${vendor.id}`, {
        method: "DELETE",
        redirect: "error",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          confirmation: "ARCHIVE",
          expectedVersion: vendor.version,
        }),
      });
      const body = await response.json().catch(() => null);
      if (response.ok && body?.success === true) {
        if (returnToList) {
          window.location.replace("/app/vendors?includeArchived=true");
        } else {
          dialog.current?.close();
          router.refresh();
        }
      } else {
        setMessage(
          typeof body?.error?.message === "string"
            ? body.error.message
            : "Couldn’t archive the vendor. Try again.",
        );
      }
    } catch {
      setMessage(
        "Couldn’t confirm the archive. Refresh the page before trying again.",
      );
    } finally {
      submitting.current = false;
      setPending(false);
    }
  }

  return (
    <>
      <button
        type="button"
        className={styles.secondary}
        aria-label={`Archive ${vendor.name}`}
        onClick={() => {
          setMessage("");
          dialog.current?.showModal();
        }}
      >
        Archive{returnToList && " vendor"}
      </button>
      <dialog
        ref={dialog}
        className={styles.dialog}
        aria-labelledby={id}
        onCancel={(event) => {
          if (submitting.current) event.preventDefault();
        }}
      >
        <h2 id={id}>Archive vendor?</h2>
        <p>
          <strong>{vendor.name}</strong> will move to the archived list.
          Existing linked expenses will still show this vendor.
        </p>
        {message && (
          <p className={styles.error} role="alert">
            {message}
          </p>
        )}
        <div className={styles.actions}>
          <button
            className={styles.secondary}
            type="button"
            disabled={pending}
            onClick={() => dialog.current?.close()}
          >
            Keep vendor
          </button>
          <button
            className={styles.danger}
            type="button"
            disabled={pending}
            onClick={archive}
          >
            {pending ? "Archiving…" : "Archive vendor"}
          </button>
        </div>
      </dialog>
    </>
  );
}
