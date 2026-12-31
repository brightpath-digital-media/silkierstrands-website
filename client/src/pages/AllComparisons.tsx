// SilkierStrands.com - All Comparisons Page
// Design: Warm editorial — cream/burgundy palette, asymmetric filter bar, card grid

import { useEffect, useState } from "react";
import { Link } from "wouter";
import SiteLayout from "@/components/SiteLayout";
import ComparisonCard from "@/components/ComparisonCard";
import { comparisons } from "@/lib/products";
import { updateDocumentMeta } from "@/lib/seo";
import { QUIZ_RESULT_KEY } from "@/pages/HairQuiz";
import { Sparkles, ArrowRight, X, Filter } from "lucide-react";

// Hair type labels
const HAIR_TYPE_OPTIONS: { id: string; label: string; emoji: string }[] = [
  { id: "fine",          label: "Fine",          emoji: "🌿" },
  { id: "thick",         label: "Thick",         emoji: "🌳" },
  { id: "curly",         label: "Curly",         emoji: "🌀" },
  { id: "coarse",        label: "Coarse",        emoji: "🪨" },
  { id: "dry",           label: "Dry",           emoji: "🏜️" },
  { id: "normal",        label: "Normal",        emoji: "✨" },
  { id: "color-treated", label: "Color-Treated", emoji: "🎨" },
];

const HAIR_LABELS: Record<string, { label: string; color: string; bg: string }> = {
  fine:            { label: "Fine Hair",          color: "#6B4E9B", bg: "#F5F0FF" },
  thick:           { label: "Thick Hair",         color: "#2C6B2F", bg: "#EDFAEE" },
  curly:           { label: "Curly Hair",         color: "#D4822A", bg: "#FFF8EE" },
  coarse:          { label: "Coarse Hair",        color: "#8B4513", bg: "#FFF5EE" },
  dry:             { label: "Dry Hair",           color: "#C0392B", bg: "#FFF5F5" },
  normal:          { label: "Normal Hair",        color: "#2C6B2F", bg: "#EDFAEE" },
  "color-treated": { label: "Color-Treated Hair", color: "#8B1A2F", bg: "#FFF5F7" },
};

const CATEGORY_OPTIONS = [
  { id: "all",                label: "All Categories" },
  { id: "shampoo-conditioner",label: "Shampoo & Conditioner" },
  { id: "hair-masks",         label: "Hair Masks" },
  { id: "serums-oils",        label: "Serums & Oils" },
  { id: "hair-dryers",        label: "Hair Dryers" },
  { id: "flat-irons",         label: "Flat Irons" },
  { id: "curling-irons",      label: "Curling Irons" },
];

function QuizEntryBanner() {
  const [savedHairType, setSavedHairType] = useState<string | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(QUIZ_RESULT_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed?.primary) setSavedHairType(parsed.primary);
      }
    } catch {}
  }, []);

  if (dismissed) return null;

  const meta = savedHairType ? HAIR_LABELS[savedHairType] : null;

  if (meta && savedHairType) {
    return (
      <div className="border-b px-6 py-4" style={{ backgroundColor: meta.bg, borderColor: `${meta.color}33` }}>
        <div className="container flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
          <div className="flex items-center gap-3">
            <Sparkles size={16} style={{ color: meta.color, flexShrink: 0 }} />
            <div>
              <span className="font-body font-semibold text-sm" style={{ color: meta.color }}>
                Comparing products for {meta.label}?
              </span>
              <span className="font-body text-xs ml-2 hidden sm:inline" style={{ color: "#6B5B4E" }}>
                Use the hair type filter below to surface the most relevant comparisons.
              </span>
            </div>
          </div>
          <div className="flex items-center gap-3 flex-shrink-0">
            <Link href="/hair-quiz">
              <span
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded font-body font-semibold text-xs transition-all duration-200 hover:opacity-90 cursor-pointer"
                style={{ backgroundColor: meta.color, color: "#FDF6EE" }}
              >
                View My Profile <ArrowRight size={12} />
              </span>
            </Link>
            <button
              onClick={() => setDismissed(true)}
              className="hover:opacity-60 transition-opacity"
              style={{ color: "#8C8C8C", background: "none", border: "none", padding: 0 }}
              aria-label="Dismiss"
            >
              <X size={14} />
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="border-b px-6 py-4" style={{ backgroundColor: "#FFF8F0", borderColor: "#E8DDD0" }}>
      <div className="container flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
        <div className="flex items-center gap-3">
          <Sparkles size={16} style={{ color: "#8B1A2F", flexShrink: 0 }} />
          <div>
            <span className="font-body font-semibold text-sm" style={{ color: "#8B1A2F" }}>
              Not sure which product is right for you?
            </span>
            <span className="font-body text-xs ml-2 hidden sm:inline" style={{ color: "#6B5B4E" }}>
              Your hair type can help — take our 2-minute quiz to find out.
            </span>
          </div>
        </div>
        <div className="flex items-center gap-3 flex-shrink-0">
          <Link href="/hair-quiz">
            <span
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded font-body font-semibold text-xs transition-all duration-200 hover:opacity-90 cursor-pointer"
              style={{ backgroundColor: "#8B1A2F", color: "#FDF6EE" }}
            >
              Take the Hair Type Quiz <ArrowRight size={12} />
            </span>
          </Link>
          <button
            onClick={() => setDismissed(true)}
            className="hover:opacity-60 transition-opacity"
            style={{ color: "#8C8C8C", background: "none", border: "none", padding: 0 }}
            aria-label="Dismiss"
          >
            <X size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}

export default function AllComparisons() {
  const [activeCategory, setActiveCategory] = useState("all");
  const [activeHairType, setActiveHairType] = useState<string | null>(null);

  useEffect(() => {
    updateDocumentMeta({
      title: "Hair Product Head-to-Head Comparisons | SilkierStrands",
      description: "Research-based head-to-head comparisons of hair products and styling tools, built from published specs and ingredient information.",
      canonical: "https://silkierstrands.com/comparisons",
    });
    // Pre-select hair type from saved quiz result
    try {
      const saved = localStorage.getItem(QUIZ_RESULT_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed?.primary) setActiveHairType(parsed.primary);
      }
    } catch {}
  }, []);

  const filtered = comparisons
    .filter(c => {
      const categoryMatch = activeCategory === "all" || c.categorySlug === activeCategory;
      const hairTypeMatch = !activeHairType || (c.hairTypes && c.hairTypes.includes(activeHairType));
      return categoryMatch && hairTypeMatch;
    })
    .sort((a, b) => new Date(b.publishDate).getTime() - new Date(a.publishDate).getTime());

  return (
    <SiteLayout>
      {/* Quiz Entry Banner */}
      <QuizEntryBanner />

      {/* Header */}
      <section className="py-16 border-b" style={{ borderColor: "#E8DDD0", backgroundColor: "#FFF8F0" }}>
        <div className="container">
          <p className="section-label mb-2">Head-to-Head</p>
          <h1 className="font-display font-bold" style={{ fontSize: "clamp(2rem, 4vw, 3rem)", color: "#2C2C2C" }}>
            Product Comparisons
          </h1>
          <p className="font-body text-lg mt-3" style={{ color: "#6C6C6C", maxWidth: "600px" }}>
            We put the top products head-to-head so you know exactly which one to buy. New comparisons added every Monday.
          </p>
        </div>
      </section>

      {/* Filter Bar */}
      <section className="sticky top-0 z-20 border-b" style={{ backgroundColor: "#FDFAF6", borderColor: "#E8DDD0" }}>
        <div className="container py-4">
          <div className="flex flex-col gap-3">

            {/* Hair Type Filter */}
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 font-label text-xs font-semibold mr-1" style={{ color: "#8B1A2F", letterSpacing: "0.08em", textTransform: "uppercase" }}>
                <Filter size={11} /> Hair Type
              </span>
              <button
                onClick={() => setActiveHairType(null)}
                className="px-3 py-1.5 rounded-full font-body text-xs font-medium transition-all duration-150"
                style={
                  activeHairType === null
                    ? { backgroundColor: "#8B1A2F", color: "#FDF6EE", border: "1.5px solid #8B1A2F" }
                    : { backgroundColor: "transparent", color: "#6B5B4E", border: "1.5px solid #D4C5B5" }
                }
              >
                All Types
              </button>
              {HAIR_TYPE_OPTIONS.map(ht => (
                <button
                  key={ht.id}
                  onClick={() => setActiveHairType(activeHairType === ht.id ? null : ht.id)}
                  className="px-3 py-1.5 rounded-full font-body text-xs font-medium transition-all duration-150"
                  style={
                    activeHairType === ht.id
                      ? { backgroundColor: "#8B1A2F", color: "#FDF6EE", border: "1.5px solid #8B1A2F" }
                      : { backgroundColor: "transparent", color: "#6B5B4E", border: "1.5px solid #D4C5B5" }
                  }
                >
                  {ht.emoji} {ht.label}
                </button>
              ))}
            </div>

            {/* Category Filter */}
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 font-label text-xs font-semibold mr-1" style={{ color: "#6B5B4E", letterSpacing: "0.08em", textTransform: "uppercase" }}>
                Category
              </span>
              {CATEGORY_OPTIONS.map(cat => (
                <button
                  key={cat.id}
                  onClick={() => setActiveCategory(cat.id)}
                  className="px-3 py-1.5 rounded-full font-body text-xs font-medium transition-all duration-150"
                  style={
                    activeCategory === cat.id
                      ? { backgroundColor: "#3D2B1F", color: "#FDF6EE", border: "1.5px solid #3D2B1F" }
                      : { backgroundColor: "transparent", color: "#6B5B4E", border: "1.5px solid #D4C5B5" }
                  }
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Results count */}
      <div className="container pt-6 pb-2">
        <p className="font-body text-sm" style={{ color: "#8C8C8C" }}>
          {filtered.length === comparisons.length
            ? `${comparisons.length} comparisons`
            : `${filtered.length} of ${comparisons.length} comparisons`}
          {activeHairType && (
            <span style={{ color: "#8B1A2F" }}>
              {" "}matching <strong>{HAIR_TYPE_OPTIONS.find(h => h.id === activeHairType)?.label} Hair</strong>
            </span>
          )}
          {activeCategory !== "all" && (
            <span style={{ color: "#6B5B4E" }}>
              {" "}in <strong>{CATEGORY_OPTIONS.find(c => c.id === activeCategory)?.label}</strong>
            </span>
          )}
        </p>
      </div>

      {/* Comparisons Grid */}
      <section className="py-8">
        <div className="container">
          {filtered.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filtered.map(c => <ComparisonCard key={c.id} comparison={c} variant="featured" />)}
            </div>
          ) : (
            <div className="py-20 text-center">
              <p className="font-display text-2xl font-semibold mb-3" style={{ color: "#2C2C2C" }}>No comparisons found</p>
              <p className="font-body text-base mb-6" style={{ color: "#6C6C6C" }}>
                No comparisons match the selected filters. Try removing a filter to see more results.
              </p>
              <button
                onClick={() => { setActiveCategory("all"); setActiveHairType(null); }}
                className="px-5 py-2.5 rounded font-body font-semibold text-sm transition-all hover:opacity-90"
                style={{ backgroundColor: "#8B1A2F", color: "#FDF6EE" }}
              >
                Clear All Filters
              </button>
            </div>
          )}
        </div>
      </section>
    </SiteLayout>
  );
}
