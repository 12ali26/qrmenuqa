import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export type Org = {
  id: string;
  name: string;
  slug: string;
};

/**
 * Returns the organization (restaurant) the logged-in user belongs to,
 * or null if they haven't created one yet. Menuto v1 = one org per user.
 */
export async function getCurrentOrg(): Promise<Org | null> {
  if (!isSupabaseConfigured) return null;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data } = await supabase
    .from("organization_members")
    .select("organizations(id, name, slug)")
    .eq("user_id", user.id)
    .limit(1)
    .maybeSingle();

  const org = (data?.organizations ?? null) as Org | null;
  return org;
}

/** Turn a restaurant name into a URL-safe slug. */
export function slugify(input: string): string {
  return (
    input
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || "restaurant"
  );
}
