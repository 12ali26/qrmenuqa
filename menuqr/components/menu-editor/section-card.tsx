"use client";

import { useState } from "react";
import {
  addItem,
  deleteSection,
  moveSection,
  setSectionImage,
  updateSection,
} from "@/app/dashboard/actions";
import { ImageUpload } from "@/components/image-upload";
import { ItemRow, type EditorItem } from "@/components/menu-editor/item-row";
import { SubmitButton } from "@/components/submit-button";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Card,
  CardContent,
  CardHeader,
} from "@/components/ui/card";

export type EditorSection = {
  id: string;
  name: string;
  description: string | null;
  image_url: string | null;
};

export function SectionCard({
  menuId,
  section,
  items,
  allSections,
  isFirst,
  isLast,
  currency,
}: {
  menuId: string;
  section: EditorSection;
  items: EditorItem[];
  allSections: { id: string; name: string }[];
  isFirst: boolean;
  isLast: boolean;
  currency: string;
}) {
  const [editing, setEditing] = useState(false);

  return (
    <Card>
      <CardHeader className="gap-3">
        {editing ? (
          <form
            action={async (fd) => {
              await updateSection(fd);
              setEditing(false);
            }}
            className="space-y-2"
          >
            <input type="hidden" name="id" value={section.id} />
            <input type="hidden" name="menu_id" value={menuId} />
            <Input name="name" defaultValue={section.name} required />
            <Textarea
              name="description"
              defaultValue={section.description ?? ""}
              placeholder="Optional note shown under the section title"
            />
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
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-lg font-semibold">{section.name}</h3>
              {section.description && (
                <p className="text-sm text-muted-foreground">
                  {section.description}
                </p>
              )}
            </div>
            <div className="flex shrink-0 gap-1">
              <form action={moveSection}>
                <input type="hidden" name="id" value={section.id} />
                <input type="hidden" name="menu_id" value={menuId} />
                <input type="hidden" name="dir" value="up" />
                <Button type="submit" variant="ghost" size="sm" disabled={isFirst}>
                  ↑
                </Button>
              </form>
              <form action={moveSection}>
                <input type="hidden" name="id" value={section.id} />
                <input type="hidden" name="menu_id" value={menuId} />
                <input type="hidden" name="dir" value="down" />
                <Button type="submit" variant="ghost" size="sm" disabled={isLast}>
                  ↓
                </Button>
              </form>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setEditing(true)}
              >
                Edit
              </Button>
              <form action={deleteSection}>
                <input type="hidden" name="id" value={section.id} />
                <input type="hidden" name="menu_id" value={menuId} />
                <ConfirmSubmit
                  variant="ghost"
                  size="sm"
                  className="text-muted-foreground hover:text-destructive"
                  message={`Delete section "${section.name}"? Its items stay on the menu with no section.`}
                >
                  Delete
                </ConfirmSubmit>
              </form>
            </div>
          </div>
        )}

        <ImageUpload
          bucket="menu-media"
          path={`${menuId}/sections/${section.id}`}
          currentUrl={section.image_url}
          label="section image"
          onSaved={setSectionImage.bind(null, section.id, menuId)}
        />
      </CardHeader>

      <CardContent className="space-y-4">
        {items.length > 0 && (
          <ul className="divide-y rounded-md border">
            {items.map((it, i) => (
              <ItemRow
                key={it.id}
                menuId={menuId}
                item={it}
                sections={allSections}
                isFirst={i === 0}
                isLast={i === items.length - 1}
                currency={currency}
              />
            ))}
          </ul>
        )}

        <form action={addItem} className="grid gap-2 sm:grid-cols-[1fr_110px_auto]">
          <input type="hidden" name="menu_id" value={menuId} />
          <input type="hidden" name="section_id" value={section.id} />
          <Input name="name" placeholder="New item name" required />
          <Input name="price" placeholder="Price" />
          <SubmitButton size="sm" pendingText="Adding…">
            Add
          </SubmitButton>
        </form>
      </CardContent>
    </Card>
  );
}
