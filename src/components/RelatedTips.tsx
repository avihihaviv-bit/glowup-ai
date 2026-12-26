"use client";
import { useMemo } from "react";
import { Library } from "lucide-react";
import { searchKB } from "@/lib/kb";
import { TipCard } from "./TipCard";
import { Card, SectionTitle } from "./ui";

/** The library's checked tips that best match a result (face shape, hair texture, style...). */
export function RelatedTips({ query, title = "מהספרייה: טיפים שמתאימים לתוצאה" }: { query: string; title?: string }) {
  const tips = useMemo(
    () =>
      {
        // One tip per subtopic, so four sunscreen tips don't crowd out the rest.
        const seen = new Set<string>();
        return searchKB(query, 20)
          .flatMap((h) => (h.kind === "tip" ? [h.tip] : []))
          .filter((t) => {
            const k = `${t.category}/${t.subcategory}`;
            const head = t.title.split(" ").slice(0, 2).join(" ");
            if (seen.has(k) || seen.has(head)) return false;
            seen.add(k).add(head);
            return true;
          })
          .slice(0, 4);
      },
    [query],
  );
  if (!tips.length) return null;
  return (
    <Card>
      <SectionTitle>
        <span className="flex items-center gap-2">
          <Library className="size-4 text-accent" /> {title}
        </span>
      </SectionTitle>
      <div className="grid gap-3 md:grid-cols-2">
        {tips.map((t) => (
          <TipCard key={t.id} tip={t} />
        ))}
      </div>
    </Card>
  );
}
