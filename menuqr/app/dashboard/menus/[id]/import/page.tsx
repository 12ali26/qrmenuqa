import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { isAnthropicConfigured } from "@/lib/anthropic";
import { ImportWizard } from "@/components/menu-import/import-wizard";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata = { title: "Import items" };

export default async function ImportPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  if (!isSupabaseConfigured) notFound();
  const { id } = await params;
  const supabase = await createClient();

  const { data: menu } = await supabase
    .from("menus")
    .select("id, name")
    .eq("id", id)
    .maybeSingle();
  if (!menu) notFound();

  const { data: sections } = await supabase
    .from("menu_sections")
    .select("name")
    .eq("menu_id", id)
    .order("sort_order", { ascending: true });

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link
        href={`/dashboard/menus/${id}`}
        className="text-sm text-muted-foreground hover:text-foreground"
      >
        ← Back to {menu.name}
      </Link>

      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Import items</h1>
        <p className="text-sm text-muted-foreground">
          Upload your existing menu as a PDF, CSV, or Excel file. We&apos;ll pull
          out the items so you can review and add them in one go.
        </p>
      </div>

      {isAnthropicConfigured ? (
        <ImportWizard
          menuId={menu.id}
          existingSections={(sections ?? []).map((s) => s.name)}
        />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>One setup step left</CardTitle>
            <CardDescription>
              Menu import uses Claude to read your file. It needs an API key.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-muted-foreground">
            <p>
              1. Create a key at{" "}
              <a
                className="underline"
                href="https://console.anthropic.com/settings/keys"
                target="_blank"
                rel="noreferrer"
              >
                console.anthropic.com
              </a>
              .
            </p>
            <p>
              2. In Vercel → your project → Settings → Environment Variables, add{" "}
              <code className="rounded bg-muted px-1">ANTHROPIC_API_KEY</code>{" "}
              with that value.
            </p>
            <p>3. Redeploy. Then this page will let you upload a file.</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
