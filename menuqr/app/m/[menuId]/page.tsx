import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { createAnonClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import {
  MenuBrowser,
  type BrowserSection,
} from "@/components/public-menu/menu-browser";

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
  const isEmpty = items.length === 0;

  const groups: BrowserSection[] = [];
  if (unsectioned.length > 0) {
    groups.push({
      id: "_more",
      name: "More",
      description: null,
      image_url: null,
      items: unsectioned,
    });
  }
  for (const s of sections) {
    const secItems = itemsFor(s.id);
    if (secItems.length === 0) continue;
    groups.push({
      id: s.id,
      name: s.name,
      description: s.description,
      image_url: s.image_url,
      items: secItems,
    });
  }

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
          <MenuBrowser sections={groups} currency={currency} />
        )}

        <footer className="mt-8 border-t pt-6 text-center text-xs text-muted-foreground">
          Powered by Menuto
        </footer>
      </div>
    </div>
  );
}
