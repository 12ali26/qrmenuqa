import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { addItem, deleteItem, deleteMenu, updateMenu } from "../../actions";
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

type Item = {
  id: string;
  section: string | null;
  name: string;
  description: string | null;
  price: number | null;
};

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
    .select("id, name, description, is_published")
    .eq("id", id)
    .maybeSingle();

  if (!menu) notFound();

  const { data: items } = await supabase
    .from("menu_items")
    .select("id, section, name, description, price")
    .eq("menu_id", id)
    .order("section", { ascending: true, nullsFirst: true })
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  const grouped = new Map<string, Item[]>();
  for (const item of (items ?? []) as Item[]) {
    const key = item.section?.trim() || "Menu";
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key)!.push(item);
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-3 text-sm">
        <Link href="/dashboard" className="text-muted-foreground hover:text-foreground">
          ← All menus
        </Link>
      </div>

      <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
        {/* Left column: menu settings + items */}
        <div className="space-y-8">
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

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Add an item</CardTitle>
              <CardDescription>
                Use the section field to group items (e.g. Starters, Mains,
                Drinks).
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form action={addItem} className="space-y-3">
                <input type="hidden" name="menu_id" value={menu.id} />
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="section">Section</Label>
                    <Input id="section" name="section" placeholder="Mains" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="price">Price</Label>
                    <Input id="price" name="price" placeholder="12.50" />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="item-name">Name</Label>
                  <Input
                    id="item-name"
                    name="name"
                    required
                    placeholder="Margherita pizza"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="item-description">Description</Label>
                  <Textarea
                    id="item-description"
                    name="description"
                    placeholder="San Marzano tomato, mozzarella, basil"
                  />
                </div>
                <SubmitButton pendingText="Adding…">Add item</SubmitButton>
              </form>
            </CardContent>
          </Card>

          <div className="space-y-6">
            {grouped.size === 0 && (
              <p className="text-sm text-muted-foreground">
                No items yet. Add your first one above.
              </p>
            )}
            {[...grouped.entries()].map(([section, sectionItems]) => (
              <div key={section} className="space-y-2">
                <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                  {section}
                </h3>
                <ul className="divide-y rounded-lg border">
                  {sectionItems.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-start justify-between gap-4 px-4 py-3"
                    >
                      <div>
                        <div className="flex items-baseline gap-2">
                          <span className="font-medium">{item.name}</span>
                          {item.price != null && (
                            <span className="text-sm text-muted-foreground">
                              ${Number(item.price).toFixed(2)}
                            </span>
                          )}
                        </div>
                        {item.description && (
                          <p className="text-sm text-muted-foreground">
                            {item.description}
                          </p>
                        )}
                      </div>
                      <form action={deleteItem}>
                        <input type="hidden" name="id" value={item.id} />
                        <input type="hidden" name="menu_id" value={menu.id} />
                        <Button
                          type="submit"
                          variant="ghost"
                          size="sm"
                          className="text-muted-foreground hover:text-destructive"
                        >
                          Remove
                        </Button>
                      </form>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        {/* Right column: share / QR */}
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Share this menu</CardTitle>
              <CardDescription>
                Print this QR code or put it on a table tent. It always shows the
                latest version.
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
                  This menu is a draft — customers can&apos;t see it until you
                  publish it above.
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
                  message="Delete this menu and all its items? This cannot be undone."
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
