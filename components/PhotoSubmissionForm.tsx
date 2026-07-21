"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import PhotoSlot, { CropState } from "@/components/PhotoSlot";
import { cropBlob } from "@/lib/clientCrop";
import type { WinnerResult } from "@/lib/types";

export default function PhotoSubmissionForm({
  result,
}: {
  result: WinnerResult;
}) {
  const router = useRouter();

  const [slots, setSlots] = useState<Record<number, CropState>>({});
  const [uploader, setUploader] = useState("");
  const [note, setNote] = useState("");
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [receipt, setReceipt] = useState("");

  function change(index: number, state: CropState) {
    setSlots((current) => ({ ...current, [index]: state }));
  }

  async function submit() {
    setError("");
    setReceipt("");

    if (!uploader.trim()) {
      setError("Enter the name of the person uploading.");
      return;
    }

    if (!consent) {
      setError("Confirm consent before submission.");
      return;
    }

    for (let index = 0; index < result.requiredPhotoCount; index += 1) {
      if (!slots[index]?.file || !slots[index]?.pixels) {
        setError(
          `Upload and crop the photograph for ${result.participants[index]}.`,
        );
        return;
      }
    }

    setBusy(true);

    try {
      const formData = new FormData();

      formData.set("resultId", result.resultId);
      formData.set("uploaderName", uploader);
      formData.set("note", note);
      formData.set("consent", "true");

      for (let index = 0; index < result.requiredPhotoCount; index += 1) {
        const slot = slots[index];
        const croppedBlob = await cropBlob(slot.imageUrl, slot.pixels!);

        formData.set(
          `original_${index}`,
          slot.file!,
          `original_${result.participants[index]}.jpg`,
        );
        formData.set(
          `photo_${index}`,
          croppedBlob,
          `${result.participants[index]}.jpg`,
        );
      }

      const response = await fetch("/api/submissions", {
        method: "POST",
        body: formData,
      });

      const body = await response.json();

      if (!response.ok) {
        throw new Error(body.error || "Submission failed");
      }

      setReceipt(body.submissionId);
      router.refresh();
    } catch (caughtError: unknown) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Submission failed. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  if (receipt) {
    return (
      <section className="card">
        <h2>Photographs submitted successfully</h2>

        <p className="success">
          Receipt: <strong>{receipt}</strong>
        </p>

        <p>
          Your photographs have been received and sent to the administrator for
          review.
        </p>

        <button
          className="button primary full"
          type="button"
          onClick={() => router.push("/portal")}
        >
          Return to my results
        </button>

        <p className="muted" style={{ marginTop: 14, textAlign: "center" }}>
          You may now close this page.
        </p>
      </section>
    );
  }

  return (
    <section className="card">
      <h2>
        {result.requiredPhotoCount === 2
          ? "Upload two different participant photos"
          : "Upload participant photo"}
      </h2>

      {result.requiredPhotoCount === 2 && (
        <p className="error">
          <strong>Doubles rule:</strong> Photo 1 and Photo 2 are both mandatory.
          Identical or near-identical uploads are rejected by the server.
        </p>
      )}

      <div className="grid grid2">
        {result.participants.map((name, index) => (
          <PhotoSlot
            key={`${name}-${index}`}
            index={index}
            name={name}
            onChange={(state) => change(index, state)}
          />
        ))}
      </div>

      <label>Name of person uploading *</label>
      <input
        value={uploader}
        onChange={(event) => setUploader(event.target.value)}
        placeholder="Uploader name"
      />

      <label>Note for printing team (optional)</label>
      <textarea
        value={note}
        onChange={(event) => setNote(event.target.value)}
        rows={3}
      />

      <label
        style={{
          display: "flex",
          gap: 10,
          alignItems: "flex-start",
          fontWeight: 500,
        }}
      >
        <input
          style={{ width: 18, marginTop: 3 }}
          type="checkbox"
          checked={consent}
          onChange={(event) => setConsent(event.target.checked)}
        />
        <span>
          I confirm that each photograph is assigned to the correct displayed
          participant and may be used for trophy printing.
        </span>
      </label>

      {error && <p className="error">{error}</p>}

      <button
        className="button primary full"
        type="button"
        disabled={busy}
        onClick={submit}
      >
        {busy ? "Validating and uploading…" : "Submit photographs"}
      </button>
    </section>
  );
}
