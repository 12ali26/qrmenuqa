"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { addItem } from "@/app/dashboard/actions";
import { createClient } from "@/lib/supabase/client";
import { MAX_BYTES, shrink } from "@/lib/image";
import { SubmitButton } from "@/components/submit-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export function NewItemForm({
  menuId,
  sectionId,
}: {
  menuId: string;
  sectionId: string;
}) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);

  const [open, setOpen] = useState(false);
  // Pre-generated so a photo can be uploaded to storage before the row exists.
  // Only created client-side, on open, to avoid an SSR hydration mismatch.
  const [itemId, setItemId] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [formKey, setFormKey] = useState(0);

  function nextId() {
    setItemId(crypto.randomUUID());
    setImageUrl("");
    setError("");
    setFormKey((k) => k + 1);
  }

  async function handleFile(file: File) {
    setError("");
    if (file.size > MAX_BYTES) {
      setError("That image is too large (max 8 MB).");
      return;
    }
    setUploading(true);
    try {
      const blob = await shrink(file);
      const supabase = createClient();
      const path = `${menuId}/items/${itemId}.webp`;
      const { error: upErr } = await supabase.storage
        .from("menu-media")
        .upload(path, blob, { upsert: true, contentType: "image/webp" });
      if (upErr) throw upErr;
      const { data } = supabase.storage.from("menu-media").getPublicUrl(path);
      setImageUrl(`${data.publicUrl}?t=${Date.now()}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  }

  if (!open) {
    return (
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => {
          setItemId(crypto.randomUUID());
          setImageUrl("");
          setError("");
          setOpen(true);
        }}
      >
        + Add item
      </Button>
    );
  }

  return (
    <form
      key={formKey}
      action={async (fd) => {
        await addItem(fd);
        nextId();
        router.refresh();
      }}
      className="space-y-3 rounded-md border p-3"
    >
      <input type="hidden" name="menu_id" value={menuId} />
      <input type="hidden" name="section_id" value={sectionId} />
      <input type="hidden" name="id" value={itemId} />
      <input type="hidden" name="image_url" value={imageUrl} />

      <div className="flex items-start gap-3">
        {imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={imageUrl}
            alt=""
            className="h-16 w-16 shrink-0 rounded-md border object-cover"
          />
        ) : (
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-md border border-dashed text-[10px] text-muted-foreground">
            no photo
          </div>
        )}
        <div className="flex flex-col gap-1">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={uploading}
            onClick={() => fileRef.current?.click()}
          >
            {uploading
              ? "Uploading…"
              : imageUrl
                ? "Replace photo"
                : "Add photo"}
          </Button>
          {imageUrl && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setImageUrl("")}
            >
              Remove photo
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-[1fr_120px]">
        <div className="space-y-1">
          <Label htmlFor={`ni-name-${itemId}`}>Name</Label>
          <Input
            id={`ni-name-${itemId}`}
            name="name"
            required
            placeholder="Margherita pizza"
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor={`ni-price-${itemId}`}>Price</Label>
          <Input id={`ni-price-${itemId}`} name="price" placeholder="0.00" />
        </div>
      </div>
      <div className="space-y-1">
        <Label htmlFor={`ni-desc-${itemId}`}>Description</Label>
        <Textarea
          id={`ni-desc-${itemId}`}
          name="description"
          placeholder="San Marzano tomato, mozzarella, basil"
        />
      </div>

      {error && <p className="text-xs text-destructive">{error}</p>}

      <div className="flex gap-2">
        <SubmitButton size="sm" pendingText="Adding…">
          Add item
        </SubmitButton>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => {
            setOpen(false);
            setImageUrl("");
            setError("");
          }}
        >
          Done
        </Button>
      </div>

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleFile(f);
          e.target.value = "";
        }}
      />
    </form>
  );
}
