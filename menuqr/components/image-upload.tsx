"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";

const MAX_DIM = 1200;
const MAX_BYTES = 8 * 1024 * 1024;

async function shrink(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_DIM / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * scale);
  const h = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return file;
  ctx.drawImage(bitmap, 0, 0, w, h);
  return new Promise((resolve) =>
    canvas.toBlob(
      (blob) => resolve(blob ?? file),
      "image/webp",
      0.82,
    ),
  );
}

export function ImageUpload({
  bucket,
  path,
  currentUrl,
  label = "photo",
  onSaved,
}: {
  bucket: string;
  /** object path without extension, e.g. "<menuId>/items/<itemId>" */
  path: string;
  currentUrl: string | null;
  label?: string;
  /** server action that persists the new URL ("" to clear) */
  onSaved: (url: string) => Promise<void>;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  async function handleFile(file: File) {
    setError("");
    if (file.size > MAX_BYTES) {
      setError("That image is too large (max 8 MB).");
      return;
    }
    setBusy(true);
    try {
      const blob = await shrink(file);
      const objectPath = `${path}.webp`;
      const supabase = createClient();
      const { error: upErr } = await supabase.storage
        .from(bucket)
        .upload(objectPath, blob, { upsert: true, contentType: "image/webp" });
      if (upErr) throw upErr;
      const { data } = supabase.storage.from(bucket).getPublicUrl(objectPath);
      const url = `${data.publicUrl}?t=${Date.now()}`;
      startTransition(async () => {
        await onSaved(url);
        router.refresh();
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed.");
    } finally {
      setBusy(false);
    }
  }

  function clear() {
    startTransition(async () => {
      await onSaved("");
      router.refresh();
    });
  }

  const working = busy || pending;

  return (
    <div className="flex items-center gap-3">
      {currentUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={currentUrl}
          alt=""
          className="h-14 w-14 rounded-md border object-cover"
        />
      ) : (
        <div className="flex h-14 w-14 items-center justify-center rounded-md border border-dashed text-[10px] text-muted-foreground">
          no {label}
        </div>
      )}
      <div className="flex flex-col gap-1">
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={working}
            onClick={() => inputRef.current?.click()}
          >
            {working ? "Uploading…" : currentUrl ? "Replace" : `Add ${label}`}
          </Button>
          {currentUrl && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={working}
              onClick={clear}
            >
              Remove
            </Button>
          )}
        </div>
        {error && <p className="text-xs text-destructive">{error}</p>}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleFile(f);
          e.target.value = "";
        }}
      />
    </div>
  );
}
