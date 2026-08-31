import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { createAnonClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const dynamic = "force-dynamic";

type Item = {
  id: string;
  section: string | null;
  name: string;
  description: string | null;
  price: number | null;
};

async function loadMenu(menuId: string) {
  const supabase = createAnonClient();
  const { data: menu } = await supabase
    .from("menus")
    .select("id, name, description, is_published, organizations(name)")
    .eq("id", menuId)
    .eq("is_published", true)
    .maybeSingle();

  if (!menu) return null;

  const { data: items } = await supabase
    .from("menu_items")
    .select("id, section, name, description, price")
    .eq("menu_id", menuId)
    .eq("is_available", true)
    .order("section", { ascending: true, nullsFirst: true })
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  const orgRel = menu.organizations as
    | { name: string }
    | { name: string }[]
    | null;
  const org = Array.isArray(orgRel) ? orgRel[0] : orgRel;
  return { menu, items: (items ?? []) as Item[], orgName: org?.name ?? null };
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
    title: data.orgName ? `${data.menu.name} · ${data.orgName}` : data.menu.name,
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

  const { menu, items, orgName } = data;

  // Best-effort view logging — never blocks the page.
  try {
    const supabase = createAnonClient();
    const ua = (await headers()).get("user-agent");
    await supabase.from("menu_views").insert({ menu_id: menu.id, user_agent: ua });
  } catch {
    // ignore
  }

  const grouped = new Map<string, Item[]>();
  for (const item of items) {
    const key = item.section?.trim() || "Menu";
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key)!.push(item);
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-xl px-5 py-10">
        <header className="border-b pb-6">
          {orgName && (
            <p className="text-sm font-medium uppercase tracking-widest text-brand-teal-600">
              {orgName}
            </p>
          )}
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-brand-navy">
            {menu.name}
          </h1>
          {menu.description && (
            <p className="mt-2 text-muted-foreground">{menu.description}</p>
          )}
        </header>

        {grouped.size === 0 ? (
          <p className="py-16 text-center text-muted-foreground">
            This menu doesn&apos;t have any items yet.
          </p>
        ) : (
          <div className="divide-y">
            {[...grouped.entries()].map(([section, sectionItems]) => (
              <section key={section} className="py-6">
                <h2 className="mb-3 text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                  {section}
                </h2>
                <ul className="space-y-4">
                  {sectionItems.map((item) => (
                    <li key={item.id}>
                      <div className="flex items-baseline justify-between gap-4">
                        <span className="font-medium text-foreground">
                          {item.name}
                        </span>
                        {item.price != null && (
                          <span className="shrink-0 tabular-nums text-foreground">
                            ${Number(item.price).toFixed(2)}
                          </span>
                        )}
                      </div>
                      {item.description && (
                        <p className="mt-0.5 text-sm text-muted-foreground">
                          {item.description}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}

        <footer className="mt-10 border-t pt-6 text-center text-xs text-muted-foreground">
          Powered by Menuto
        </footer>
      </div>
    </div>
  );
}
