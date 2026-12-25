// SilkierStrands.com — Editorial Attribution
// All reviews and comparisons are attributed to the SilkierStrands Editorial
// Team (an Organization), not to named individual reviewers.
// Reviews are research-based: published specs, ingredient lists, owner feedback.

export interface Author {
  id: string;
  slug: string;
  name: string;
  role: string;
  bio: string;
  shortBio: string;
  url: string;
  imageUrl: string;
}

const EDITORIAL_TEAM: Author = {
  id: "editorial-team",
  slug: "editorial-team",
  name: "SilkierStrands Editorial Team",
  role: "Editorial Team",
  bio: "The SilkierStrands Editorial Team publishes research-based hair product reviews and comparisons drawn from published specifications, ingredient lists, and owner feedback. Our reviews are not hands-on testing.",
  shortBio: "Research-based hair product reviews from the SilkierStrands Editorial Team.",
  url: "https://silkierstrands.com/about",
  imageUrl: "",
};

export const authors: Author[] = [EDITORIAL_TEAM];

export function getAuthorBySlug(slug: string): Author | undefined {
  return authors.find(a => a.slug === slug);
}

export function getAuthorById(id: string): Author | undefined {
  return authors.find(a => a.id === id);
}

export function getAuthorForProduct(_slug: string): Author {
  return EDITORIAL_TEAM;
}

export function getAuthorForComparison(_slug: string): Author {
  return EDITORIAL_TEAM;
}
