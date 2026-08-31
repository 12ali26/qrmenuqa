"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentOrg, slugify } from "@/lib/org";
import { CURRENCIES } from "@/lib/format";

function randomSuffix() {
  return Math.random().toString(36).slice(2, 6);
}

function num(value: FormDataEntryValue | null): number | null {
  const raw = String(value ?? "").trim();
  if (!raw) return null;
  const n = Number(raw.replace(/[^0-9.]/g, ""));
  return Number.isFinite(n) ? n : null;
}

/** Renumber a set of sibling rows and move one of them up or down by one. */
async function reorderSiblings(
  table: "menu_sections" | "menu_items",
  match: Record<string, string | null>,
  id: string,
  dir: "up" | "down",
) {
  const supabase = await createClient();
  let query = supabase
    .from(table)
    .select("id")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });
  for (const [k, v] of Object.entries(match)) {
    query = v === null ? query.is(k, null) : query.eq(k, v);
  }
  const { data } = await query;
  const ids = (data ?? []).map((r) => r.id as string);
  const i = ids.indexOf(id);
  if (i === -1) return;
  const j = dir === "up" ? i - 1 : i + 1;
  if (j < 0 || j >= ids.length) return;
  [ids[i], ids[j]] = [ids[j], ids[i]];
  await Promise.all(
    ids.map((rowId, order) =>
      supabase.from(table).update({ sort_order: order }).eq("id", rowId),
    ),
  );
}

// ---------- Organization ----------

export async function createOrg(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  if (!name) return;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: org, error } = await supabase
    .from("organizations")
    .insert({ name, slug: `${slugify(name)}-${randomSuffix()}` })
    .select("id")
    .single();
  if (error || !org) throw new Error(error?.message ?? "Could not create restaurant");

  const { error: memberError } = await supabase
    .from("organization_members")
    .insert({ organization_id: org.id, user_id: user.id, role: "owner" });
  if (memberError) throw new Error(memberError.message);

  revalidatePath("/dashboard");
}

export async function updateOrg(formData: FormData) {
  const org = await getCurrentOrg();
  if (!org) redirect("/dashboard");

  const name = String(formData.get("name") ?? "").trim();
  const currency = String(formData.get("currency") ?? "USD").trim().toUpperCase();
  if (!name) return;

  const supabase = await createClient();
  const { error } = await supabase
    .from("organizations")
    .update({
      name,
      currency: (CURRENCIES as readonly string[]).includes(currency)
        ? currency
        : "USD",
    })
    .eq("id", org.id);
  if (error) throw new Error(error.message);

  revalidatePath("/dashboard/settings");
  revalidatePath("/dashboard");
}

export async function setOrgLogo(url: string) {
  const org = await getCurrentOrg();
  if (!org) return;
  const supabase = await createClient();
  const { error } = await supabase
    .from("organizations")
    .update({ logo_url: url || null })
    .eq("id", org.id);
  if (error) throw new Error(error.message);
  revalidatePath("/dashboard/settings");
}

// ---------- Menus ----------

export async function createMenu(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  if (!name) return;

  const org = await getCurrentOrg();
  if (!org) redirect("/dashboard");

  const supabase = await createClient();
  const { data: menu, error } = await supabase
    .from("menus")
    .insert({ organization_id: org.id, name })
    .select("id")
    .single();
  if (error || !menu) throw new Error(error?.message ?? "Could not create menu");

  revalidatePath("/dashboard");
  redirect(`/dashboard/menus/${menu.id}`);
}

export async function updateMenu(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const isPublished = formData.get("is_published") === "on";
  if (!id || !name) return;

  const supabase = await createClient();
  const { error } = await supabase
    .from("menus")
    .update({
      name,
      description: description || null,
      is_published: isPublished,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);
  if (error) throw new Error(error.message);

  revalidatePath(`/dashboard/menus/${id}`);
  revalidatePath("/dashboard");
}

export async function deleteMenu(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  const supabase = await createClient();
  const { error } = await supabase.from("menus").delete().eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/dashboard");
  redirect("/dashboard");
}

// ---------- Sections ----------

export async function createSection(formData: FormData) {
  const menuId = String(formData.get("menu_id") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  if (!menuId || !name) return;

  const supabase = await createClient();
  const { count } = await supabase
    .from("menu_sections")
    .select("id", { count: "exact", head: true })
    .eq("menu_id", menuId);

  const { error } = await supabase
    .from("menu_sections")
    .insert({ menu_id: menuId, name, sort_order: count ?? 0 });
  if (error) throw new Error(error.message);
  revalidatePath(`/dashboard/menus/${menuId}`);
}

export async function updateSection(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const menuId = String(formData.get("menu_id") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  if (!id || !name) return;

  const supabase = await createClient();
  const { error } = await supabase
    .from("menu_sections")
    .update({ name, description: description || null })
    .eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath(`/dashboard/menus/${menuId}`);
}

export async function deleteSection(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const menuId = String(formData.get("menu_id") ?? "");
  if (!id) return;
  const supabase = await createClient();
  const { error } = await supabase.from("menu_sections").delete().eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath(`/dashboard/menus/${menuId}`);
}

export async function moveSection(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const menuId = String(formData.get("menu_id") ?? "");
  const dir = formData.get("dir") === "up" ? "up" : "down";
  if (!id || !menuId) return;
  await reorderSiblings("menu_sections", { menu_id: menuId }, id, dir);
  revalidatePath(`/dashboard/menus/${menuId}`);
}

export async function setSectionImage(
  sectionId: string,
  menuId: string,
  url: string,
) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("menu_sections")
    .update({ image_url: url || null })
    .eq("id", sectionId);
  if (error) throw new Error(error.message);
  revalidatePath(`/dashboard/menus/${menuId}`);
}

// ---------- Items ----------

export async function addItem(formData: FormData) {
  const menuId = String(formData.get("menu_id") ?? "");
  const sectionId = String(formData.get("section_id") ?? "") || null;
  const name = String(formData.get("name") ?? "").trim();
  if (!menuId || !name) return;

  const supabase = await createClient();
  const countQuery = supabase
    .from("menu_items")
    .select("id", { count: "exact", head: true })
    .eq("menu_id", menuId);
  const { count } = await (sectionId
    ? countQuery.eq("section_id", sectionId)
    : countQuery.is("section_id", null));

  // `id` and `image_url` are optional: the richer add-item form pre-generates an
  // id so it can upload a photo to storage before the row exists.
  const providedId = String(formData.get("id") ?? "").trim();
  const imageUrl = String(formData.get("image_url") ?? "").trim();

  const { error } = await supabase.from("menu_items").insert({
    id: providedId || crypto.randomUUID(),
    menu_id: menuId,
    section_id: sectionId,
    name,
    description: String(formData.get("description") ?? "").trim() || null,
    price: num(formData.get("price")),
    image_url: imageUrl || null,
    sort_order: count ?? 0,
  });
  if (error) throw new Error(error.message);
  revalidatePath(`/dashboard/menus/${menuId}`);
}

export async function updateItem(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const menuId = String(formData.get("menu_id") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  if (!id || !name) return;

  const supabase = await createClient();
  const { error } = await supabase
    .from("menu_items")
    .update({
      name,
      description: String(formData.get("description") ?? "").trim() || null,
      price: num(formData.get("price")),
      section_id: String(formData.get("section_id") ?? "") || null,
    })
    .eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath(`/dashboard/menus/${menuId}`);
}

export async function toggleItemAvailable(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const menuId = String(formData.get("menu_id") ?? "");
  const next = formData.get("available") === "true";
  if (!id) return;
  const supabase = await createClient();
  const { error } = await supabase
    .from("menu_items")
    .update({ is_available: next })
    .eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath(`/dashboard/menus/${menuId}`);
}

export async function moveItem(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const menuId = String(formData.get("menu_id") ?? "");
  const sectionId = String(formData.get("section_id") ?? "") || null;
  const dir = formData.get("dir") === "up" ? "up" : "down";
  if (!id || !menuId) return;
  await reorderSiblings(
    "menu_items",
    { menu_id: menuId, section_id: sectionId },
    id,
    dir,
  );
  revalidatePath(`/dashboard/menus/${menuId}`);
}

export async function setItemImage(itemId: string, menuId: string, url: string) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("menu_items")
    .update({ image_url: url || null })
    .eq("id", itemId);
  if (error) throw new Error(error.message);
  revalidatePath(`/dashboard/menus/${menuId}`);
}

export async function deleteItem(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const menuId = String(formData.get("menu_id") ?? "");
  if (!id) return;
  const supabase = await createClient();
  const { error } = await supabase.from("menu_items").delete().eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath(`/dashboard/menus/${menuId}`);
}

// ---------- Bulk import ----------

type ImportPayload = {
  sections: {
    name: string;
    items: { name: string; description: string | null; price: number | null }[];
  }[];
};

export async function commitImport(menuId: string, payload: ImportPayload) {
  if (!menuId || !payload?.sections?.length) {
    return { sectionsCreated: 0, itemsAdded: 0 };
  }
  const supabase = await createClient();

  // RLS check: only proceeds if the user manages this menu.
  const { data: menu } = await supabase
    .from("menus")
    .select("id")
    .eq("id", menuId)
    .maybeSingle();
  if (!menu) throw new Error("Menu not found");

  const { data: existingSections } = await supabase
    .from("menu_sections")
    .select("id, name, sort_order")
    .eq("menu_id", menuId);

  const byName = new Map<string, string>();
  let maxOrder = -1;
  for (const s of existingSections ?? []) {
    byName.set(s.name.trim().toLowerCase(), s.id as string);
    maxOrder = Math.max(maxOrder, s.sort_order as number);
  }

  // Create any sections that don't already exist.
  const toCreate = payload.sections
    .map((s) => s.name.trim())
    .filter((n) => n && !byName.has(n.toLowerCase()))
    .filter((n, i, arr) => arr.findIndex((x) => x.toLowerCase() === n.toLowerCase()) === i);

  let sectionsCreated = 0;
  if (toCreate.length) {
    const rows = toCreate.map((name, i) => ({
      menu_id: menuId,
      name,
      sort_order: maxOrder + 1 + i,
    }));
    const { data: created, error } = await supabase
      .from("menu_sections")
      .insert(rows)
      .select("id, name");
    if (error) throw new Error(error.message);
    for (const c of created ?? []) {
      byName.set((c.name as string).trim().toLowerCase(), c.id as string);
    }
    sectionsCreated = created?.length ?? 0;
  }

  // Current item counts per target section, for sort_order continuation.
  const counts = new Map<string, number>();
  for (const sectionId of new Set(byName.values())) {
    const { count } = await supabase
      .from("menu_items")
      .select("id", { count: "exact", head: true })
      .eq("menu_id", menuId)
      .eq("section_id", sectionId);
    counts.set(sectionId, count ?? 0);
  }

  const itemRows: {
    menu_id: string;
    section_id: string | null;
    name: string;
    description: string | null;
    price: number | null;
    sort_order: number;
  }[] = [];

  for (const section of payload.sections) {
    const sectionId = byName.get(section.name.trim().toLowerCase()) ?? null;
    let order = sectionId ? (counts.get(sectionId) ?? 0) : 0;
    for (const item of section.items) {
      const name = item.name?.trim();
      if (!name) continue;
      itemRows.push({
        menu_id: menuId,
        section_id: sectionId,
        name,
        description: item.description?.trim() || null,
        price:
          item.price != null && Number.isFinite(item.price) ? item.price : null,
        sort_order: order++,
      });
    }
    if (sectionId) counts.set(sectionId, order);
  }

  if (itemRows.length) {
    const { error } = await supabase.from("menu_items").insert(itemRows);
    if (error) throw new Error(error.message);
  }

  revalidatePath(`/dashboard/menus/${menuId}`);
  return { sectionsCreated, itemsAdded: itemRows.length };
}
