import { redirect } from "next/navigation";
import Link from "next/link";
import { Wordmark } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getCurrentOrg } from "@/lib/org";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (!isSupabaseConfigured) {
    return (
      <main className="mx-auto max-w-lg px-4 py-24 text-center">
        <h1 className="text-xl font-semibold">Connect a database first</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Follow <code className="rounded bg-muted px-1">SETUP.md</code> to add
          your Supabase keys, then reload.
        </p>
      </main>
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const org = await getCurrentOrg();

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b">
        <div className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between px-4">
          <Wordmark href="/dashboard" />
          <div className="flex items-center gap-3 text-sm">
            {org && (
              <span className="hidden text-muted-foreground sm:inline">
                {org.name}
              </span>
            )}
            <Link
              href="/dashboard"
              className="text-muted-foreground hover:text-foreground"
            >
              Menus
            </Link>
            <Link
              href="/dashboard/settings"
              className="text-muted-foreground hover:text-foreground"
            >
              Settings
            </Link>
            <form action="/auth/signout" method="post">
              <Button type="submit" variant="ghost" size="sm">
                Sign out
              </Button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">{children}</main>
    </div>
  );
}
