import { ExternalLink } from "lucide-react";
import { type Product, amazonLink } from "@/lib/products";
import { isProductPriceFresh } from "@/lib/priceFreshness.generated";
import { trackAffiliateClick } from "@/lib/analytics";
import { AFFILIATE_TAG } from "@/lib/products";
import { chooseProductLink, type SourceRecord } from "@/lib/linkChoice";

type CommerceProduct = Pick<Product, "asin" | "name" | "shortDescription" | "bestFor" | "price" | "priceDisplay" | "successorAsin" | "successorName" | "affiliateAvailable"> & {
  brand?: string;
  sourceRecord?: SourceRecord;
  availability?: string;
  isBuyBoxWinner?: boolean;
};

export function hasVerifiedAsin(asin?: string): boolean {
  return Boolean(asin && /^[A-Z0-9]{10}$/i.test(asin));
}

export function commerceAsin(product?: CommerceProduct): string {
  return product?.successorAsin || product?.asin || "";
}

export function hasVerifiedAffiliateLink(product?: CommerceProduct): boolean {
  return Boolean(product?.affiliateAvailable !== false && hasVerifiedAsin(commerceAsin(product)));
}

export function catalogIsFresh(product?: CommerceProduct): boolean {
  return Boolean(product && isProductPriceFresh(product.asin));
}

/** True when every product given is a maker-sourced record whose link earns nothing. */
export function noneEarns(products: CommerceProduct[]): boolean {
  return products.every((p) => p.sourceRecord && !chooseProductLink(p.brand ?? "", p.sourceRecord, AFFILIATE_TAG).sponsored);
}

export function FreshCatalogPrice({ product, className = "", color = "#8B1A2F" }: { product: CommerceProduct; className?: string; color?: string }) {
  if (product.affiliateAvailable === false || product.successorAsin || !catalogIsFresh(product) || !product.priceDisplay || Number(product.price) <= 0) return null;
  return (
    <span className={`inline-flex items-baseline flex-wrap gap-x-1.5 font-label font-bold ${className}`} style={{ color }}>
      <span className="whitespace-nowrap">{product.priceDisplay}</span>
      {product.availability ? <><span aria-hidden="true" style={{ color: "#8C8C8C" }}>·</span><span className="font-body text-xs font-normal whitespace-nowrap" style={{ color: "#6C6C6C" }}>{product.availability}</span></> : null}
    </span>
  );
}

export function VerifiedAmazonCta({ product, label = "Check Price on Amazon", className = "", compact = false }: { product: CommerceProduct; label?: string; className?: string; compact?: boolean }) {
  if (product.sourceRecord) {
    const link = chooseProductLink(product.brand ?? "", product.sourceRecord, AFFILIATE_TAG);
    const anchor = (
      <a
        href={link.href}
        target="_blank"
        rel={link.sponsored ? "sponsored nofollow noopener" : "noopener"}
        data-link-kind={link.kind}
        className={`btn-amazon inline-flex items-center justify-center gap-2 rounded-sm ${compact ? "py-2 px-3 text-xs" : "py-2.5 px-4 text-sm"} ${className}`}
        onClick={link.sponsored ? () => trackAffiliateClick(product.name, link.href) : undefined}
      >
        {link.label} <ExternalLink size={compact ? 10 : 12} />
      </a>
    );
    // An affiliate link on a record without a licensed photo says why it has none (image-coverage gate).
    return link.sponsored && product.sourceRecord.image.policy === "none"
      ? <span data-product data-image-free="maker-sourced record without a licensed photo">{anchor}</span>
      : anchor;
  }
  if (!hasVerifiedAffiliateLink(product)) {
    return <span className={`font-body text-xs ${className}`} style={{ color: "#8C8C8C" }}>No verified link</span>;
  }
  const href = amazonLink(commerceAsin(product));
  return (
    <a
      href={href}
      target="_blank"
      rel="sponsored nofollow noopener"
      className={`btn-amazon inline-flex items-center justify-center gap-2 rounded-sm ${compact ? "py-2 px-3 text-xs" : "py-2.5 px-4 text-sm"} ${className}`}
      onClick={() => trackAffiliateClick(product.name, href)}
    >
      {product.successorAsin ? "View current successor on Amazon" : label} <ExternalLink size={compact ? 10 : 12} />
    </a>
  );
}

function keySpec(product: CommerceProduct): string {
  const description = product.shortDescription?.split(/[.!?]/)[0]?.trim();
  return description || `Best for: ${product.bestFor}`;
}

export function ProductComparisonTable({ products }: { products: CommerceProduct[] }) {
  return (
    <section className="mb-10 overflow-x-auto" aria-label="Product comparison">
      <div className="rounded-sm border min-w-[680px]" style={{ borderColor: "#E8DDD0", background: "#FFFCF8" }}>
        <div className="px-5 py-4 border-b" style={{ borderColor: "#E8DDD0" }}>
          <h2 className="font-display font-bold text-2xl" style={{ color: "#2C2C2C" }}>Compare the Top Picks</h2>
          <p className="font-body text-xs mt-1" style={{ color: "#6C6C6C" }}>{products.every((p) => p.sourceRecord) ? "We do not list prices for these products." : "Prices appear only when a current Amazon catalog response is available."}</p>
        </div>
        <table className="w-full text-left border-collapse min-w-[700px]">
          <thead><tr className="font-label text-xs uppercase tracking-wide" style={{ color: "#6C6C6C" }}>
            <th className="px-5 py-3 min-w-[190px]">Product</th><th className="px-5 py-3 min-w-[250px]">Key detail</th><th className="px-5 py-3 min-w-[160px]">Price</th><th className="px-5 py-3 min-w-[185px]">Buy</th>
          </tr></thead>
          <tbody>
            {products.map((product) => <tr key={product.asin || product.name} className="border-t" style={{ borderColor: "#EDE5DC" }}>
              <td className="px-5 py-4 font-body font-semibold text-sm" style={{ color: "#2C2C2C" }}>{product.name}</td>
              <td className="px-5 py-4 font-body text-xs leading-relaxed" style={{ color: "#6C6C6C" }}>{keySpec(product)}</td>
              <td className="px-5 py-4 whitespace-nowrap align-middle"><FreshCatalogPrice product={product} className="text-sm" />{product.sourceRecord ? <span className="font-body text-xs">Not listed</span> : !catalogIsFresh(product) || Number(product.price) <= 0 ? <span className="font-body text-xs" style={{ color: "#8C8C8C" }}>{hasVerifiedAffiliateLink(product) ? "See price on Amazon" : "Not linked"}</span> : null}</td>
              <td className="px-5 py-4 whitespace-nowrap align-middle"><VerifiedAmazonCta product={product} compact /></td>
            </tr>)}
          </tbody>
        </table>
      </div>
    </section>
  );
}
