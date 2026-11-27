import Image from "next/image";
import { Link } from "@/i18n/routing";
import { formatMoney } from "@/lib/money";
import { optimizedUrl } from "@/lib/storage";
import type { Prisma } from "@prisma/client";
type P = Prisma.ProductGetPayload<{ include: { images: true; variants: { include: { inventory: true } } } }>;
export function ProductCard({ p, locale, soldOut }: { p: P; locale: string; soldOut: string }) {
  const title = locale === "bn" ? p.titleBn : p.titleEn;
  const out = p.variants.every((v) => !v.inventory || v.inventory.onHand - v.inventory.reserved <= 0);
  const img = p.images[0];
  const off = p.compareAtMinor && p.compareAtMinor > p.priceMinor;
  return (
    <Link href={`/products/${p.slug}` as never} className="group block">
      <div className="arch relative aspect-[3/4] overflow-hidden bg-stone">
        {img ? <Image src={optimizedUrl(img.url, 600)} alt={(locale === "bn" ? img.altBn : img.altEn) ?? title} fill sizes="(max-width:768px) 50vw, 25vw" className="object-cover transition-transform duration-500 group-hover:scale-105" /> : <div className="grid h-full place-items-center text-xs text-ink/40">No image</div>}
        {out && <span className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-ink px-3 py-1 text-xs text-porcelain">{soldOut}</span>}
      </div>
      <h3 className="mt-3 text-lg">{title}</h3>
      <p className="text-sm"><span>{formatMoney(p.priceMinor, locale)}</span>{off && <s className="ml-2 opacity-50">{formatMoney(p.compareAtMinor!, locale)}</s>}</p>
    </Link>
  );
}
