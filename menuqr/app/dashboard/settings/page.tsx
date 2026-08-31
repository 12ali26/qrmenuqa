import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentOrg } from "@/lib/org";
import { setOrgLogo, updateOrg } from "../actions";
import { CURRENCIES } from "@/lib/format";
import { ImageUpload } from "@/components/image-upload";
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

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  const org = await getCurrentOrg();
  if (!org) redirect("/dashboard");

  const supabase = await createClient();
  const { data } = await supabase
    .from("organizations")
    .select("name, currency, logo_url")
    .eq("id", org.id)
    .single();

  const currency = data?.currency ?? "USD";
  const logoUrl = data?.logo_url ?? null;

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">Restaurant settings</h1>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Details</CardTitle>
          <CardDescription>
            Shown to customers at the top of every menu.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form action={updateOrg} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Restaurant name</Label>
              <Input id="name" name="name" defaultValue={data?.name ?? org.name} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="currency">Currency</Label>
              <select
                id="currency"
                name="currency"
                defaultValue={currency}
                className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
              >
                {CURRENCIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <SubmitButton pendingText="Saving…">Save</SubmitButton>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Logo</CardTitle>
          <CardDescription>Appears on the public menu header.</CardDescription>
        </CardHeader>
        <CardContent>
          <ImageUpload
            bucket="org-logos"
            path={`${org.id}/logo`}
            currentUrl={logoUrl}
            label="logo"
            onSaved={setOrgLogo}
          />
        </CardContent>
      </Card>
    </div>
  );
}
