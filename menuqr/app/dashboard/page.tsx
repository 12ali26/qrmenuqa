import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getCurrentOrg } from "@/lib/org";
import { createMenu, createOrg } from "./actions";
import { SubmitButton } from "@/components/submit-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata = { title: "Your menus" };

export default async function DashboardPage() {
  const org = await getCurrentOrg();

  if (!org) {
    return (
      <div className="mx-auto max-w-md">
        <Card>
          <CardHeader>
            <CardTitle>Name your restaurant</CardTitle>
            <CardDescription>
              This is what customers see at the top of your menu. You can change
              it later.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form action={createOrg} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Restaurant name</Label>
                <Input
                  id="name"
                  name="name"
                  required
                  placeholder="The Corner Cafe"
                />
              </div>
              <SubmitButton className="w-full" pendingText="Creating…">
                Create
              </SubmitButton>
            </form>
          </CardContent>
        </Card>
      </div>
    );
  }

  const supabase = await createClient();
  const { data: menus } = await supabase
    .from("menus")
    .select("id, name, is_published, updated_at")
    .order("created_at", { ascending: true });

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Your menus</h1>
          <p className="text-sm text-muted-foreground">{org.name}</p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">New menu</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={createMenu} className="flex flex-col gap-3 sm:flex-row">
            <Input name="name" required placeholder="Dinner menu" />
            <SubmitButton pendingText="Adding…">Add menu</SubmitButton>
          </form>
        </CardContent>
      </Card>

      {menus && menus.length > 0 ? (
        <ul className="divide-y rounded-lg border">
          {menus.map((menu) => (
            <li key={menu.id}>
              <Link
                href={`/dashboard/menus/${menu.id}`}
                className="flex items-center justify-between px-4 py-3 hover:bg-muted/50"
              >
                <span className="font-medium">{menu.name}</span>
                <span
                  className={
                    "rounded-full px-2 py-0.5 text-xs " +
                    (menu.is_published
                      ? "bg-brand-teal/10 text-brand-teal-600"
                      : "bg-muted text-muted-foreground")
                  }
                >
                  {menu.is_published ? "Published" : "Draft"}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">
          No menus yet. Add your first one above.
        </p>
      )}
    </div>
  );
}
