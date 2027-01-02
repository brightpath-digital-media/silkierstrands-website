import assert from "node:assert/strict";
import { findCatalogProblems } from "./validate-product-ids";
import { allProducts, comparisons, getProductById } from "../client/src/lib/products";

const p = (id: string) => ({ id, slug: `${id}-review` });
const c = (over: object = {}) => ({ id: "c", slug: "c", product1Id: "a", product2Id: "b", winnerId: "a", ...over });

assert.deepEqual(findCatalogProblems([p("a"), p("b")], [c()]), []);
assert.match(findCatalogProblems([p("a"), p("b"), { id: "a", slug: "other" }], [c()]).join(), /duplicate product id: a/);
assert.match(findCatalogProblems([p("a"), p("b")], [c({ product2Id: "gone" })]).join(), /product 2 does not exist: gone/);
assert.match(findCatalogProblems([p("a"), p("b")], [c(), c()]).join(), /duplicate comparison slug/);
assert.match(findCatalogProblems([p("a"), p("b")], [c({ product2Id: "a" })]).join(), /itself/);
assert.match(findCatalogProblems([p("a"), p("b")], [c({ winnerId: "z" })]).join(), /winner/);

// The real catalog is clean, and every "Leave-In" comparison resolves to the leave-in, not the mask.
assert.deepEqual(findCatalogProblems(allProducts, comparisons), []);
const leaveIn = comparisons.filter((x) => /It's a 10 Miracle Leave-In/.test(x.title));
assert.equal(leaveIn.length, 3);
for (const x of leaveIn) {
  const ids = [x.product1Id, x.product2Id];
  assert.equal(getProductById(ids.find((id) => id.startsWith("itsa10"))!)?.asin, "B005PV0FDG", x.slug);
}
assert.equal(getProductById("itsa10-miracle-hair-mask")?.asin, "B005IEK634");
assert.equal(getProductById("moroccanoil-treatment-original")?.asin, "B001AO0WCG");
console.log("product id check: all tests passed");
