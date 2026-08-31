"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentOrg, slugify } from "@/lib/org";

function randomSuffix() {
  return Math.random().toString(36).slice(2, 6);
}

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

  if (error || !org) {
    throw new Error(error?.message ?? "Could not create restaurant");
  }

  const { error: memberError } = await supabase
    .from("organization_members")
    .insert({ organization_id: org.id, user_id: user.id, role: "owner" });

  if (memberError) throw new Error(memberError.message);

  revalidatePath("/dashboard");
}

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

export async function addItem(formData: FormData) {
  const menuId = String(formData.get("menu_id") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  const section = String(formData.get("section") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const priceRaw = String(formData.get("price") ?? "").trim();
  if (!menuId || !name) return;

  const price = priceRaw ? Number(priceRaw.replace(/[^0-9.]/g, "")) : null;

  const supabase = await createClient();
  const { error } = await supabase.from("menu_items").insert({
    menu_id: menuId,
    name,
    section: section || null,
    description: description || null,
    price: Number.isFinite(price as number) ? price : null,
  });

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
