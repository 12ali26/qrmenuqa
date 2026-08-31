import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { createAnonClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { formatPrice } from "@/lib/format";

export const dynamic = "force-dynamic";

type Item = {
  id: string;
  section_id: string | null;
  name: string;
  description: string | null;
  price: number | null;
  image_url: string | null;
};

type Section = {
  id: string;
  name: string;
  description: string | null;
  image_url: string | null;
};

async function loadMenu(menuId: string) {
  const supabase = createAnonClient();
  const { data: menu } = await supabase
    .from("menus")
    .select(
      "id, name, description, is_published, organizations(name, logo_url, currency)",
    )
    .eq("id", menuId)
    .eq("is_published", true)
    .maybeSingle();
  if (!menu) return null;

  const [{ data: sections }, { data: items }] = await Promise.all([
    supabase
      .from("menu_sections")
      .select("id, name, description, image_url")
      .eq("menu_id", menuId)
      .order("sort_order", { ascending: true }),
    supabase
      .from("menu_items")
      .select("id, section_id, name, description, price, image_url")
      .eq("menu_id", menuId)
      .eq("is_available", true)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true }),
  ]);

  const orgRel = menu.organizations as
    | { name: string; logo_url: string | null; currency: string }
    | { name: string; logo_url: string | null; currency: string }[]
    | null;
  const org = Array.isArray(orgRel) ? orgRel[0] : orgRel;

  return {
    menu,
    org,
    sections: (sections ?? []) as Section[],
    items: (items ?? []) as Item[],
  };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ menuId: string }>;
}): Promise<Metadata> {
  if (!isSupabaseConfigured) return { title: "Menu" };
  const { menuId } = await params;
  const data = await loadMenu(menuId);
  if (!data) return { title: "Menu not found" };
  return {
    title: data.org?.name
      ? `${data.menu.name} · ${data.org.name}`
      : data.menu.name,
  };
}

export default async function PublicMenuPage({
  params,
}: {
  params: Promise<{ menuId: string }>;
}) {
  if (!isSupabaseConfigured) notFound();
  const { menuId } = await params;
  const data = await loadMenu(menuId);
  if (!data) notFound();

  const { menu, org, sections, items } = data;
  const currency = org?.currency ?? "USD";

  try {
    const supabase = createAnonClient();
    const ua = (await headers()).get("user-agent");
    await supabase.from("menu_views").insert({ menu_id: menu.id, user_agent: ua });
  } catch {
    // ignore
  }

  const itemsFor = (sectionId: string | null) =>
    items.filter((it) => it.section_id === sectionId);
  const unsectioned = itemsFor(null);
  const orderedSections = sections.filter((s) => itemsFor(s.id).length > 0);
  const isEmpty = items.length === 0;

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-xl px-5 py-10">
        <header className="flex flex-col items-center gap-3 border-b pb-8 text-center">
          {org?.logo_url && (
            <Image
              src={org.logo_url}
              alt={org.name ?? ""}
              width={72}
              height={72}
              className="h-16 w-16 rounded-full border object-cover"
            />
          )}
          {org?.name && (
            <p className="text-sm font-medium uppercase tracking-[0.2em] text-brand-teal-600">
              {org.name}
            </p>
          )}
          <h1 className="text-3xl font-semibold tracking-tight text-brand-navy">
            {menu.name}
          </h1>
          {menu.description && (
            <p className="max-w-sm text-muted-foreground">{menu.description}</p>
          )}
        </header>

        {isEmpty ? (
          <p className="py-20 text-center text-muted-foreground">
            This menu doesn&apos;t have any items yet.
          </p>
        ) : (
          <div className="space-y-10 py-8">
            {unsectioned.length > 0 && (
              <ItemList items={unsectioned} currency={currency} />
            )}
            {orderedSections.map((section) => (
              <section key={section.id} className="space-y-4">
                {section.image_url && (
                  <div className="relative aspect-[3/1] w-full overflow-hidden rounded-lg">
                    <Image
                      src={section.image_url}
                      alt={section.name}
                      fill
                      sizes="(max-width: 640px) 100vw, 576px"
                      className="object-cover"
                    />
                  </div>
                )}
                <div>
                  <h2 className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                    {section.name}
                  </h2>
                  {section.description && (
                    <p className="mt-1 text-sm text-muted-foreground">
                      {section.description}
                    </p>
                  )}
                </div>
                <ItemList items={itemsFor(section.id)} currency={currency} />
              </section>
            ))}
          </div>
        )}

        <footer className="mt-8 border-t pt-6 text-center text-xs text-muted-foreground">
          Powered by Menuto
        </footer>
      </div>
    </div>
  );
}

function ItemList({ items, currency }: { items: Item[]; currency: string }) {
  return (
    <ul className="space-y-5">
      {items.map((item) => (
        <li key={item.id} className="flex gap-4">
          {item.image_url && (
            <Image
              src={item.image_url}
              alt={item.name}
              width={80}
              height={80}
              className="h-20 w-20 shrink-0 rounded-lg border object-cover"
            />
          )}
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between gap-4">
              <span className="font-medium text-foreground">{item.name}</span>
              {item.price != null && (
                <span className="shrink-0 tabular-nums text-foreground">
                  {formatPrice(item.price, currency)}
                </span>
              )}
            </div>
            {item.description && (
              <p className="mt-0.5 text-sm text-muted-foreground">
                {item.description}
              </p>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
