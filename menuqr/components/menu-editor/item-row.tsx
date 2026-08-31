"use client";

import { useState } from "react";
import {
  deleteItem,
  moveItem,
  setItemImage,
  toggleItemAvailable,
  updateItem,
} from "@/app/dashboard/actions";
import { formatPrice } from "@/lib/format";
import { ImageUpload } from "@/components/image-upload";
import { SubmitButton } from "@/components/submit-button";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export type EditorItem = {
  id: string;
  name: string;
  description: string | null;
  price: number | string | null;
  is_available: boolean;
  image_url: string | null;
  section_id: string | null;
};

export function ItemRow({
  menuId,
  item,
  sections,
  isFirst,
  isLast,
  currency,
}: {
  menuId: string;
  item: EditorItem;
  sections: { id: string; name: string }[];
  isFirst: boolean;
  isLast: boolean;
  currency: string;
}) {
  const [editing, setEditing] = useState(false);

  return (
    <li className="px-3 py-3">
      {editing ? (
        <form
          action={async (fd) => {
            await updateItem(fd);
            setEditing(false);
          }}
          className="space-y-3"
        >
          <input type="hidden" name="id" value={item.id} />
          <input type="hidden" name="menu_id" value={menuId} />
          <div className="grid gap-3 sm:grid-cols-[1fr_120px]">
            <div className="space-y-1">
              <Label htmlFor={`name-${item.id}`}>Name</Label>
              <Input
                id={`name-${item.id}`}
                name="name"
                defaultValue={item.name}
                required
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor={`price-${item.id}`}>Price</Label>
              <Input
                id={`price-${item.id}`}
                name="price"
                defaultValue={item.price != null ? String(item.price) : ""}
                placeholder="0.00"
              />
            </div>
          </div>
          <div className="space-y-1">
            <Label htmlFor={`desc-${item.id}`}>Description</Label>
            <Textarea
              id={`desc-${item.id}`}
              name="description"
              defaultValue={item.description ?? ""}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor={`section-${item.id}`}>Section</Label>
            <select
              id={`section-${item.id}`}
              name="section_id"
              defaultValue={item.section_id ?? ""}
              className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
            >
              <option value="">No section</option>
              {sections.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex gap-2">
            <SubmitButton size="sm" pendingText="Saving…">
              Save
            </SubmitButton>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => setEditing(false)}
            >
              Cancel
            </Button>
          </div>
        </form>
      ) : (
        <div className="flex items-start gap-3">
          {item.image_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={item.image_url}
              alt=""
              className="h-12 w-12 shrink-0 rounded-md border object-cover"
            />
          ) : null}
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline gap-2">
              <span
                className={
                  "font-medium " + (item.is_available ? "" : "line-through opacity-60")
                }
              >
                {item.name}
              </span>
              {item.price != null && item.price !== "" && (
                <span className="text-sm text-muted-foreground">
                  {formatPrice(item.price, currency)}
                </span>
              )}
              {!item.is_available && (
                <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
                  Sold out
                </span>
              )}
            </div>
            {item.description && (
              <p className="text-sm text-muted-foreground">{item.description}</p>
            )}
            <div className="mt-2">
              <ImageUpload
                bucket="menu-media"
                path={`${menuId}/items/${item.id}`}
                currentUrl={item.image_url}
                label="photo"
                onSaved={setItemImage.bind(null, item.id, menuId)}
              />
            </div>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1">
            <div className="flex gap-1">
              <form action={moveItem}>
                <input type="hidden" name="id" value={item.id} />
                <input type="hidden" name="menu_id" value={menuId} />
                <input type="hidden" name="section_id" value={item.section_id ?? ""} />
                <input type="hidden" name="dir" value="up" />
                <Button type="submit" variant="ghost" size="sm" disabled={isFirst}>
                  ↑
                </Button>
              </form>
              <form action={moveItem}>
                <input type="hidden" name="id" value={item.id} />
                <input type="hidden" name="menu_id" value={menuId} />
                <input type="hidden" name="section_id" value={item.section_id ?? ""} />
                <input type="hidden" name="dir" value="down" />
                <Button type="submit" variant="ghost" size="sm" disabled={isLast}>
                  ↓
                </Button>
              </form>
            </div>
            <div className="flex gap-1">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setEditing(true)}
              >
                Edit
              </Button>
              <form action={toggleItemAvailable}>
                <input type="hidden" name="id" value={item.id} />
                <input type="hidden" name="menu_id" value={menuId} />
                <input
                  type="hidden"
                  name="available"
                  value={item.is_available ? "false" : "true"}
                />
                <Button type="submit" variant="ghost" size="sm">
                  {item.is_available ? "86" : "Restore"}
                </Button>
              </form>
              <form action={deleteItem}>
                <input type="hidden" name="id" value={item.id} />
                <input type="hidden" name="menu_id" value={menuId} />
                <ConfirmSubmit
                  variant="ghost"
                  size="sm"
                  className="text-muted-foreground hover:text-destructive"
                  message={`Remove "${item.name}"?`}
                >
                  Delete
                </ConfirmSubmit>
              </form>
            </div>
          </div>
        </div>
      )}
    </li>
  );
}
