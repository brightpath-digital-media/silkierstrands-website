/**
 * Fails the build on duplicate product or comparison ids/slugs and on comparisons that point at a
 * product that does not exist. getProductById returns the FIRST match, so a repeated id silently
 * shows the wrong product (this happened: three "Leave-In" comparisons showed a hair mask).
 */
import { pathToFileURL } from "node:url";
import { allProducts, comparisons } from "../client/src/lib/products";

type Ids = { id: string; slug: string };
type Pairing = Ids & { product1Id?: string; product2Id?: string; winnerId?: string; productIds?: string[]; winner?: string };

export function findCatalogProblems(products: Ids[], pairings: Pairing[]): string[] {
  const problems: string[] = [];
  const repeated = (label: string, values: string[]) => {
    const seen = new Set<string>();
    for (const value of values) {
      if (!value) problems.push(`${label} is missing`);
      else if (seen.has(value)) problems.push(`duplicate ${label}: ${value}`);
      seen.add(value);
    }
  };
  repeated("product id", products.map((p) => p.id));
  repeated("product slug", products.map((p) => p.slug));
  repeated("comparison id", pairings.map((c) => c.id));
  repeated("comparison slug", pairings.map((c) => c.slug));

  const known = new Set(products.map((p) => p.id));
  for (const c of pairings) {
    const first = c.product1Id ?? c.productIds?.[0];
    const second = c.product2Id ?? c.productIds?.[1];
    const winner = c.winnerId ?? c.winner;
    for (const [field, id] of [["product 1", first], ["product 2", second]] as const) {
      if (!id || !known.has(id)) problems.push(`comparison ${c.slug}: ${field} does not exist: ${id ?? "(none)"}`);
    }
    if (first && first === second) problems.push(`comparison ${c.slug}: compares a product with itself`);
    if (winner && winner !== first && winner !== second) problems.push(`comparison ${c.slug}: winner is not one of the two products: ${winner}`);
  }
  return problems;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const problems = findCatalogProblems(allProducts, comparisons);
  if (problems.length) {
    console.error(`Product id check failed (${problems.length}):\n- ${problems.join("\n- ")}`);
    process.exit(1);
  }
  console.log(`Product id check passed: ${allProducts.length} products, ${comparisons.length} comparisons.`);
}
