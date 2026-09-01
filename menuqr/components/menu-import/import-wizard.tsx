"use client";

import { useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { commitImport } from "@/app/dashboard/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type Row = {
  key: string;
  include: boolean;
  name: string;
  price: string;
  description: string;
  section: string;
};

type ParseResponse = {
  sections: {
    name: string;
    items: { name: string; description: string | null; price: number | null }[];
  }[];
  itemCount: number;
};

export function ImportWizard({
  menuId,
  existingSections,
}: {
  menuId: string;
  existingSections: string[];
}) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);

  const [step, setStep] = useState<"upload" | "review" | "done">("upload");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [rows, setRows] = useState<Row[]>([]);
  const [result, setResult] = useState<{
    sectionsCreated: number;
    itemsAdded: number;
  } | null>(null);
  const [committing, startCommit] = useTransition();
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(
    null,
  );

  const sectionOptions = useMemo(() => {
    const set = new Set<string>(existingSections);
    for (const r of rows) if (r.section.trim()) set.add(r.section.trim());
    return [...set].sort((a, b) => a.localeCompare(b));
  }, [existingSections, rows]);

  const includedCount = rows.filter((r) => r.include && r.name.trim()).length;

  async function postChunk(part: File): Promise<ParseResponse> {
    const fd = new FormData();
    fd.append("file", part);
    const res = await fetch(`/api/menus/${menuId}/parse-import`, {
      method: "POST",
      body: fd,
    });
    const text = await res.text();
    let data: (ParseResponse & { error?: string }) | null = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      // Non-JSON body — almost always a serverless timeout page.
    }
    if (!res.ok || !data) {
      if (res.status === 504 || res.status === 413) {
        throw new Error(
          "That took too long for one pass. Try a smaller PDF (fewer pages) — big menus can be split into a few files.",
        );
      }
      throw new Error(data?.error || "Couldn't read that file.");
    }
    return data;
  }

  function mergeParsed(parts: ParseResponse[]): ParseResponse["sections"] {
    const order: string[] = [];
    const bySection = new Map<
      string,
      Map<string, ParseResponse["sections"][number]["items"][number]>
    >();
    for (const part of parts) {
      for (const section of part.sections) {
        const key = (section.name ?? "").trim();
        const lk = key.toLowerCase();
        if (!bySection.has(lk)) {
          bySection.set(lk, new Map());
          order.push(key);
        }
        const items = bySection.get(lk)!;
        for (const item of section.items) {
          const ik = (item.name ?? "").trim().toLowerCase();
          if (ik && !items.has(ik)) items.set(ik, item);
        }
      }
    }
    return order.map((name) => ({
      name,
      items: [...bySection.get(name.toLowerCase())!.values()],
    }));
  }

  async function handleUpload(file: File) {
    setError("");
    setBusy(true);
    setProgress(null);
    try {
      const isPdf =
        file.type === "application/pdf" || /\.pdf$/i.test(file.name);
      let sections: ParseResponse["sections"];

      if (isPdf) {
        const { PDFDocument } = await import("pdf-lib");
        const srcBytes = await file.arrayBuffer();
        const src = await PDFDocument.load(srcBytes, { ignoreEncryption: true });
        const total = src.getPageCount();
        const PER = 2;

        if (total <= PER) {
          sections = (await postChunk(file)).sections;
        } else {
          const parts: ParseResponse[] = [];
          const chunks = Math.ceil(total / PER);
          setProgress({ done: 0, total: chunks });
          for (let start = 0; start < total; start += PER) {
            const out = await PDFDocument.create();
            const idx = Array.from(
              { length: Math.min(PER, total - start) },
              (_, k) => start + k,
            );
            const pages = await out.copyPages(src, idx);
            pages.forEach((p) => out.addPage(p));
            const bytes = await out.save();
            const chunkFile = new File(
              [bytes],
              `chunk-${start + 1}.pdf`,
              { type: "application/pdf" },
            );
            parts.push(await postChunk(chunkFile));
            setProgress({ done: parts.length, total: chunks });
          }
          sections = mergeParsed(parts);
        }
      } else {
        sections = (await postChunk(file)).sections;
      }

      const flat: Row[] = [];
      for (const section of sections) {
        for (const item of section.items) {
          flat.push({
            key: crypto.randomUUID(),
            include: true,
            name: item.name ?? "",
            price: item.price != null ? String(item.price) : "",
            description: item.description ?? "",
            section: section.name ?? "",
          });
        }
      }
      if (flat.length === 0) {
        throw new Error("No menu items were found in that file.");
      }
      setRows(flat);
      setStep("review");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed.");
    } finally {
      setBusy(false);
      setProgress(null);
    }
  }

  function patch(key: string, next: Partial<Row>) {
    setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...next } : r)));
  }

  function handleCommit() {
    const grouped = new Map<
      string,
      { name: string; description: string | null; price: number | null }[]
    >();
    for (const r of rows) {
      if (!r.include || !r.name.trim()) continue;
      const key = r.section.trim();
      if (!grouped.has(key)) grouped.set(key, []);
      const priceNum = Number(r.price.replace(/[^0-9.]/g, ""));
      grouped.get(key)!.push({
        name: r.name.trim(),
        description: r.description.trim() || null,
        price: r.price.trim() && Number.isFinite(priceNum) ? priceNum : null,
      });
    }
    const payload = {
      sections: [...grouped.entries()].map(([name, items]) => ({ name, items })),
    };
    startCommit(async () => {
      try {
        const res = await commitImport(menuId, payload);
        setResult(res);
        setStep("done");
        router.refresh();
      } catch (e) {
        setError(e instanceof Error ? e.message : "Import failed.");
      }
    });
  }

  // ---------- Done ----------
  if (step === "done" && result) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Imported</CardTitle>
          <CardDescription>
            Added {result.itemsAdded} item{result.itemsAdded === 1 ? "" : "s"}
            {result.sectionsCreated > 0
              ? ` in ${result.sectionsCreated} new section${
                  result.sectionsCreated === 1 ? "" : "s"
                }`
              : ""}
            .
          </CardDescription>
        </CardHeader>
        <CardContent className="flex gap-2">
          <Button asChild size="sm">
            <Link href={`/dashboard/menus/${menuId}`}>Back to the menu</Link>
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setRows([]);
              setResult(null);
              setError("");
              setStep("upload");
            }}
          >
            Import another file
          </Button>
        </CardContent>
      </Card>
    );
  }

  // ---------- Upload ----------
  if (step === "upload") {
    return (
      <Card>
        <CardContent className="space-y-4 pt-6">
          <input
            ref={fileRef}
            type="file"
            accept=".pdf,.csv,.xlsx,.xls,application/pdf,text/csv"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleUpload(f);
              e.target.value = "";
            }}
          />
          <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed py-12 text-center">
            <p className="text-sm text-muted-foreground">
              PDF, CSV, or Excel — up to 10 MB
            </p>
            <Button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={busy}
            >
              {busy ? "Reading your menu…" : "Choose a file"}
            </Button>
            {busy && (
              <p className="text-xs text-muted-foreground">
                {progress
                  ? `Reading section ${progress.done} of ${progress.total}…`
                  : "This can take a bit for a large menu."}
              </p>
            )}
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
        </CardContent>
      </Card>
    );
  }

  // ---------- Review ----------
  return (
    <div className="space-y-4">
      <datalist id="import-sections">
        {sectionOptions.map((s) => (
          <option key={s} value={s} />
        ))}
      </datalist>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {includedCount} of {rows.length} items selected ·{" "}
          {new Set(rows.filter((r) => r.include).map((r) => r.section.trim())).size}{" "}
          sections
        </p>
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="ghost"
            onClick={() =>
              setRows((rs) => rs.map((r) => ({ ...r, include: true })))
            }
          >
            Select all
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() =>
              setRows((rs) => rs.map((r) => ({ ...r, include: false })))
            }
          >
            Select none
          </Button>
        </div>
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}

      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full text-sm">
          <thead className="border-b bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th className="w-8 p-2"></th>
              <th className="p-2">Name</th>
              <th className="w-24 p-2">Price</th>
              <th className="w-40 p-2">Section</th>
              <th className="p-2">Description</th>
              <th className="w-8 p-2"></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.key} className="border-b last:border-0">
                <td className="p-2 align-top">
                  <input
                    type="checkbox"
                    checked={r.include}
                    onChange={(e) => patch(r.key, { include: e.target.checked })}
                    className="mt-2 h-4 w-4"
                  />
                </td>
                <td className="p-2">
                  <Input
                    value={r.name}
                    onChange={(e) => patch(r.key, { name: e.target.value })}
                  />
                </td>
                <td className="p-2">
                  <Input
                    value={r.price}
                    onChange={(e) => patch(r.key, { price: e.target.value })}
                    placeholder="—"
                  />
                </td>
                <td className="p-2">
                  <Input
                    list="import-sections"
                    value={r.section}
                    onChange={(e) => patch(r.key, { section: e.target.value })}
                    placeholder="No section"
                  />
                </td>
                <td className="p-2">
                  <Input
                    value={r.description}
                    onChange={(e) =>
                      patch(r.key, { description: e.target.value })
                    }
                  />
                </td>
                <td className="p-2 align-top">
                  <button
                    type="button"
                    onClick={() =>
                      setRows((rs) => rs.filter((x) => x.key !== r.key))
                    }
                    className="mt-2 text-muted-foreground hover:text-destructive"
                    aria-label="Remove row"
                  >
                    ✕
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between gap-2">
        <Button
          size="sm"
          variant="outline"
          onClick={() =>
            setRows((rs) => [
              ...rs,
              {
                key: crypto.randomUUID(),
                include: true,
                name: "",
                price: "",
                description: "",
                section: rs[rs.length - 1]?.section ?? "",
              },
            ])
          }
        >
          Add a row
        </Button>
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              setRows([]);
              setError("");
              setStep("upload");
            }}
          >
            Start over
          </Button>
          <Button
            size="sm"
            onClick={handleCommit}
            disabled={committing || includedCount === 0}
          >
            {committing
              ? "Importing…"
              : `Import ${includedCount} item${includedCount === 1 ? "" : "s"}`}
          </Button>
        </div>
      </div>
    </div>
  );
}
