import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isAnthropicConfigured } from "@/lib/anthropic";
import { parseMenuFile } from "@/lib/menu-import";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_BYTES = 10 * 1024 * 1024;

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ menuId: string }> },
) {
  if (!isAnthropicConfigured) {
    return NextResponse.json(
      { error: "Menu import isn't set up yet — an ANTHROPIC_API_KEY is needed." },
      { status: 503 },
    );
  }

  const { menuId } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  }

  // RLS: this only returns the row if the user manages the menu's org.
  const { data: menu } = await supabase
    .from("menus")
    .select("id")
    .eq("id", menuId)
    .maybeSingle();
  if (!menu) {
    return NextResponse.json({ error: "Menu not found." }, { status: 404 });
  }

  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No file uploaded." }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json(
      { error: "That file is over 10 MB. Split it into smaller files." },
      { status: 413 },
    );
  }

  try {
    const bytes = Buffer.from(await file.arrayBuffer());
    const parsed = await parseMenuFile(bytes, file.type, file.name);
    const itemCount = parsed.sections.reduce((n, s) => n + s.items.length, 0);
    return NextResponse.json({ ...parsed, itemCount });
  } catch (e) {
    const message =
      e instanceof Error ? e.message : "Could not read that file.";
    return NextResponse.json({ error: message }, { status: 422 });
  }
}
