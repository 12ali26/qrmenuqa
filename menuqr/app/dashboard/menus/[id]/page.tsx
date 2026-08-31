import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSection, deleteMenu, updateMenu } from "../../actions";
import {
  SectionCard,
  type EditorSection,
} from "@/components/menu-editor/section-card";
import { ItemRow, type EditorItem } from "@/components/menu-editor/item-row";
import { SubmitButton } from "@/components/submit-button";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default async function MenuEditorPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  if (!isSupabaseConfigured) notFound();
  const { id } = await params;
  const supabase = await createClient();

  const { data: menu } = await supabase
    .from("menus")
    .select("id, name, description, is_published, organizations(currency)")
    .eq("id", id)
    .maybeSingle();
  if (!menu) notFound();

  const org = (
    Array.isArray(menu.organizations) ? menu.organizations[0] : menu.organizations
  ) as { currency: string } | null;
  const currency = org?.currency ?? "USD";

  const [{ data: sections }, { data: items }] = await Promise.all([
    supabase
      .from("menu_sections")
      .select("id, name, description, image_url")
      .eq("menu_id", id)
      .order("sort_order", { ascending: true }),
    supabase
      .from("menu_items")
      .select("id, name, description, price, is_available, image_url, section_id")
      .eq("menu_id", id)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true }),
  ]);

  const allSections = (sections ?? []) as EditorSection[];
  const allItems = (items ?? []) as EditorItem[];
  const bySection = (sectionId: string | null) =>
    allItems.filter((it) => it.section_id === sectionId);
  const unsectioned = bySection(null);

  return (
    <div className="space-y-8">
      <Link
        href="/dashboard"
        className="text-sm text-muted-foreground hover:text-foreground"
      >
        ← All menus
      </Link>

      <div className="grid gap-8 lg:grid-cols-[1fr_300px]">
        <div className="space-y-8">
          {/* Menu details */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Menu details</CardTitle>
            </CardHeader>
            <CardContent>
              <form action={updateMenu} className="space-y-4">
                <input type="hidden" name="id" value={menu.id} />
                <div className="space-y-2">
                  <Label htmlFor="name">Name</Label>
                  <Input id="name" name="name" defaultValue={menu.name} required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    name="description"
                    defaultValue={menu.description ?? ""}
                    placeholder="Served daily from 5pm"
                  />
                </div>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    name="is_published"
                    defaultChecked={menu.is_published}
                    className="h-4 w-4"
                  />
                  Published (visible to customers who scan the QR code)
                </label>
                <SubmitButton pendingText="Saving…">Save changes</SubmitButton>
              </form>
            </CardContent>
          </Card>

          {/* Add section */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Add a section</CardTitle>
              <CardDescription>
                Sections group items — Starters, Mains, Drinks, and so on. Have a
                lot of items already?{" "}
                <Link
                  href={`/dashboard/menus/${menu.id}/import`}
                  className="font-medium text-brand-teal-600 underline"
                >
                  Import from a PDF or spreadsheet
                </Link>
                .
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form
                action={createSection}
                className="flex flex-col gap-2 sm:flex-row"
              >
                <input type="hidden" name="menu_id" value={menu.id} />
                <Input name="name" placeholder="Section name" required />
                <SubmitButton pendingText="Adding…">Add section</SubmitButton>
              </form>
            </CardContent>
          </Card>

          {/* Sections */}
          {allSections.map((section, i) => (
            <SectionCard
              key={section.id}
              menuId={menu.id}
              section={section}
              items={bySection(section.id)}
              allSections={allSections.map((s) => ({ id: s.id, name: s.name }))}
              isFirst={i === 0}
              isLast={i === allSections.length - 1}
              currency={currency}
            />
          ))}

          {/* Items with no section */}
          {unsectioned.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">No section</CardTitle>
                <CardDescription>
                  These items show at the top of the menu. Assign them to a section
                  from the item&apos;s Edit form.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="divide-y rounded-md border">
                  {unsectioned.map((it, i) => (
                    <ItemRow
                      key={it.id}
                      menuId={menu.id}
                      item={it}
                      sections={allSections.map((s) => ({
                        id: s.id,
                        name: s.name,
                      }))}
                      isFirst={i === 0}
                      isLast={i === unsectioned.length - 1}
                      currency={currency}
                    />
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}

          {allSections.length === 0 && unsectioned.length === 0 && (
            <p className="text-sm text-muted-foreground">
              No items yet. Add a section above, then add items to it.
            </p>
          )}
        </div>

        {/* Share / QR */}
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Share this menu</CardTitle>
              <CardDescription>
                Print this QR code — it always shows the latest version.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`/api/qr/${menu.id}`}
                alt="QR code for this menu"
                width={220}
                height={220}
                className="rounded-lg border bg-white p-2"
              />
              <div className="flex flex-col gap-2">
                <Button asChild variant="outline" size="sm">
                  <a href={`/m/${menu.id}`} target="_blank" rel="noreferrer">
                    Open public menu
                  </a>
                </Button>
                <Button asChild variant="outline" size="sm">
                  <a href={`/api/qr/${menu.id}?download=1`}>Download QR code</a>
                </Button>
              </div>
              {!menu.is_published && (
                <p className="text-xs text-destructive">
                  This menu is a draft — publish it above so customers can see it.
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base text-destructive">
                Danger zone
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form action={deleteMenu}>
                <input type="hidden" name="id" value={menu.id} />
                <ConfirmSubmit
                  variant="outline"
                  size="sm"
                  className="text-destructive"
                  message="Delete this menu and everything on it? This cannot be undone."
                >
                  Delete menu
                </ConfirmSubmit>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
