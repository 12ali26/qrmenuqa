"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { ItemCard, type MenuItem } from "./item-card";

export type BrowserSection = {
  id: string;
  name: string;
  description: string | null;
  image_url: string | null;
  items: MenuItem[];
};

export function MenuBrowser({
  sections,
  currency,
}: {
  sections: BrowserSection[];
  currency: string;
}) {
  const isLarge = sections.length > 8;
  const showNav = sections.length > 1;

  const [mounted, setMounted] = useState(false);
  const [query, setQuery] = useState("");
  const [activeId, setActiveId] = useState(sections[0]?.id ?? "");
  const [openIds, setOpenIds] = useState<Set<string>>(() =>
    new Set(isLarge ? [sections[0]?.id].filter(Boolean) : sections.map((s) => s.id)),
  );

  const sectionRefs = useRef(new Map<string, HTMLElement>());
  const chipRefs = useRef(new Map<string, HTMLAnchorElement>());

  useEffect(() => setMounted(true), []);

  const q = query.trim().toLowerCase();
  const visible = useMemo(() => {
    if (!q) return sections;
    return sections
      .map((s) => ({
        ...s,
        items: s.items.filter(
          (it) =>
            it.name.toLowerCase().includes(q) ||
            (it.description ?? "").toLowerCase().includes(q),
        ),
      }))
      .filter((s) => s.items.length > 0);
  }, [q, sections]);

  const resultCount = visible.reduce((n, s) => n + s.items.length, 0);

  // Scroll-spy: highlight the section nearest the top edge.
  useEffect(() => {
    if (!showNav) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const top = entries
          .filter((e) => e.isIntersecting)
          .sort(
            (a, b) => a.boundingClientRect.top - b.boundingClientRect.top,
          )[0];
        const id = top?.target.getAttribute("data-sec");
        if (id) setActiveId(id);
      },
      { rootMargin: "-120px 0px -65% 0px", threshold: 0 },
    );
    sectionRefs.current.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [showNav, visible.length]);

  // Keep the active chip in view within the (horizontally scrolling) nav.
  useEffect(() => {
    chipRefs.current
      .get(activeId)
      ?.scrollIntoView({ inline: "center", block: "nearest" });
  }, [activeId]);

  function jump(e: React.MouseEvent, id: string) {
    e.preventDefault();
    setActiveId(id);
    if (isLarge) setOpenIds((prev) => new Set(prev).add(id));
    requestAnimationFrame(() =>
      document
        .getElementById("sec-" + id)
        ?.scrollIntoView({ behavior: "smooth", block: "start" }),
    );
  }

  const isOpen = (id: string) => !mounted || q.length > 0 || openIds.has(id);

  return (
    <>
      {showNav && (
        <div className="sticky top-0 z-20 -mx-5 border-b bg-background/90 px-5 py-2 backdrop-blur">
          <nav className="flex gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {visible.map((s) => (
              <a
                key={s.id}
                href={"#sec-" + s.id}
                ref={(el) => {
                  if (el) chipRefs.current.set(s.id, el);
                }}
                onClick={(e) => jump(e, s.id)}
                className={
                  "shrink-0 rounded-full border px-3 py-1.5 text-sm transition-colors " +
                  (activeId === s.id
                    ? "border-brand-navy bg-brand-navy text-white"
                    : "border-border text-muted-foreground hover:text-foreground")
                }
              >
                {s.name || "More"}
              </a>
            ))}
          </nav>
          <input
            type="search"
            inputMode="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search the menu"
            className="mt-2 h-9 w-full rounded-md border border-input bg-transparent px-3 text-[15px] outline-none focus:ring-1 focus:ring-ring"
          />
        </div>
      )}

      {q && (
        <p className="pt-4 text-sm text-muted-foreground">
          {resultCount} result{resultCount === 1 ? "" : "s"} for &ldquo;
          {query.trim()}&rdquo; ·{" "}
          <button
            type="button"
            className="underline"
            onClick={() => setQuery("")}
          >
            Clear
          </button>
        </p>
      )}

      <div className="space-y-8 py-6">
        {visible.length === 0 && (
          <p className="py-16 text-center text-muted-foreground">
            Nothing matched.
          </p>
        )}

        {visible.map((s) =>
          isLarge ? (
            <details
              key={s.id}
              id={"sec-" + s.id}
              data-sec={s.id}
              ref={(el) => {
                if (el) sectionRefs.current.set(s.id, el);
                else sectionRefs.current.delete(s.id);
              }}
              open={isOpen(s.id)}
              onToggle={(e) => {
                const el = e.currentTarget as HTMLDetailsElement;
                setOpenIds((prev) => {
                  const next = new Set(prev);
                  if (el.open) next.add(s.id);
                  else next.delete(s.id);
                  return next;
                });
              }}
              className="scroll-mt-28 border-t pt-4 first:border-t-0"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 [&::-webkit-details-marker]:hidden">
                <span className="text-sm font-semibold uppercase tracking-[0.15em] text-brand-navy">
                  {s.name || "More"}
                </span>
                <span className="text-xs text-muted-foreground">
                  {s.items.length}
                </span>
              </summary>
              <SectionBody section={s} currency={currency} />
            </details>
          ) : (
            <section
              key={s.id}
              id={"sec-" + s.id}
              data-sec={s.id}
              ref={(el) => {
                if (el) sectionRefs.current.set(s.id, el);
                else sectionRefs.current.delete(s.id);
              }}
              className="scroll-mt-28"
            >
              <h2 className="text-sm font-semibold uppercase tracking-[0.15em] text-brand-navy">
                {s.name || "More"}
              </h2>
              <SectionBody section={s} currency={currency} />
            </section>
          ),
        )}
      </div>
    </>
  );
}

function SectionBody({
  section,
  currency,
}: {
  section: BrowserSection;
  currency: string;
}) {
  return (
    <>
      {section.image_url && (
        <div className="relative mt-3 aspect-[3/1] w-full overflow-hidden rounded-xl">
          <Image
            src={section.image_url}
            alt={section.name}
            fill
            sizes="(max-width: 640px) 100vw, 576px"
            className="object-cover"
          />
        </div>
      )}
      {section.description && (
        <p className="mt-2 text-[15px] text-muted-foreground">
          {section.description}
        </p>
      )}
      <ul className="mt-2 divide-y">
        {section.items.map((it) => (
          <ItemCard key={it.id} item={it} currency={currency} />
        ))}
      </ul>
    </>
  );
}
