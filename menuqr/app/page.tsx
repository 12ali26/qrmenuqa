import Link from "next/link";
import { QrCode, RefreshCw, Smartphone } from "lucide-react";
import { Wordmark } from "@/components/brand";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const features = [
  {
    icon: QrCode,
    title: "One QR code, forever",
    body: "Print it once. The code never changes — update the menu behind it as often as you like.",
  },
  {
    icon: RefreshCw,
    title: "Edit in seconds",
    body: "Change a price or 86 a dish from your phone. Customers see it the moment they scan.",
  },
  {
    icon: Smartphone,
    title: "Built for phones",
    body: "A clean, fast menu that loads instantly — no app, no pinch-to-zoom, no PDF.",
  },
];

const tiers = [
  {
    name: "Starter",
    price: "$0",
    note: "1 menu, unlimited scans",
    cta: "Start free",
  },
  {
    name: "Pro",
    price: "$19",
    note: "Unlimited menus, custom branding, analytics",
    cta: "Start free trial",
    featured: true,
  },
  {
    name: "Multi-location",
    price: "Let's talk",
    note: "Central control for every location",
    cta: "Contact us",
  },
];

export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b">
        <div className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between px-4">
          <Wordmark />
          <nav className="flex items-center gap-2">
            <Button asChild variant="ghost" size="sm">
              <Link href="/login">Sign in</Link>
            </Button>
            <Button asChild size="sm">
              <Link href="/login">Get started</Link>
            </Button>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        <section className="mx-auto w-full max-w-5xl px-4 py-20 text-center sm:py-28">
          <h1 className="mx-auto max-w-3xl text-4xl font-semibold tracking-tight text-brand-navy sm:text-5xl">
            Instant menus. Zero hassle.
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-lg text-muted-foreground">
            Menuto turns your menu into a QR code customers scan at the table.
            Update it anytime — no designers, no reprinting.
          </p>
          <div className="mt-8 flex justify-center gap-3">
            <Button asChild size="lg">
              <Link href="/login">Build your menu</Link>
            </Button>
            <Button asChild variant="outline" size="lg">
              <Link href="#pricing">See pricing</Link>
            </Button>
          </div>
        </section>

        <section className="border-y bg-secondary/40">
          <div className="mx-auto grid w-full max-w-5xl gap-6 px-4 py-16 sm:grid-cols-3">
            {features.map(({ icon: Icon, title, body }) => (
              <div key={title} className="space-y-3">
                <div className="inline-flex rounded-lg bg-brand-teal/10 p-2.5 text-brand-teal-600">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="font-semibold text-foreground">{title}</h3>
                <p className="text-sm text-muted-foreground">{body}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="pricing" className="mx-auto w-full max-w-5xl px-4 py-20">
          <h2 className="text-center text-3xl font-semibold tracking-tight text-brand-navy">
            Simple pricing
          </h2>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {tiers.map((tier) => (
              <Card
                key={tier.name}
                className={tier.featured ? "border-brand-teal shadow-sm" : ""}
              >
                <CardHeader>
                  <CardTitle className="text-lg">{tier.name}</CardTitle>
                  <CardDescription>{tier.note}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-3xl font-semibold text-brand-navy">
                    {tier.price}
                    {tier.price.startsWith("$") && tier.price !== "$0" && (
                      <span className="text-sm font-normal text-muted-foreground">
                        {" "}
                        /mo
                      </span>
                    )}
                  </p>
                  <Button
                    asChild
                    variant={tier.featured ? "default" : "outline"}
                    className="w-full"
                  >
                    <Link href="/login">{tier.cta}</Link>
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t">
        <div className="mx-auto flex w-full max-w-5xl flex-col items-center justify-between gap-2 px-4 py-8 text-sm text-muted-foreground sm:flex-row">
          <span>© {new Date().getFullYear()} Menuto</span>
          <span>Instant menus. Zero hassle.</span>
        </div>
      </footer>
    </div>
  );
}
