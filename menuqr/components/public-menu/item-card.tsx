import Image from "next/image";
import { formatPrice } from "@/lib/format";

export type MenuItem = {
  id: string;
  name: string;
  description: string | null;
  price: number | null;
  image_url: string | null;
};

export function ItemCard({
  item,
  currency,
}: {
  item: MenuItem;
  currency: string;
}) {
  const price = item.price != null ? formatPrice(item.price, currency) : null;

  if (item.image_url) {
    return (
      <li className="flex gap-4 py-4">
        <Image
          src={item.image_url}
          alt={item.name}
          width={112}
          height={112}
          sizes="112px"
          className="h-24 w-24 shrink-0 rounded-xl border object-cover sm:h-28 sm:w-28"
        />
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-3">
            <h3 className="text-base font-semibold text-foreground">
              {item.name}
            </h3>
            {price && (
              <span className="shrink-0 text-base font-medium tabular-nums text-foreground">
                {price}
              </span>
            )}
          </div>
          {item.description && (
            <p className="mt-1 text-[15px] leading-relaxed text-muted-foreground">
              {item.description}
            </p>
          )}
        </div>
      </li>
    );
  }

  return (
    <li className="py-3.5">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-base font-medium text-foreground">{item.name}</h3>
        {price && (
          <span className="shrink-0 text-base tabular-nums text-foreground">
            {price}
          </span>
        )}
      </div>
      {item.description && (
        <p className="mt-0.5 text-[15px] leading-relaxed text-muted-foreground">
          {item.description}
        </p>
      )}
    </li>
  );
}
