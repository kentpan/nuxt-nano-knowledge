import type { SearchResult } from '~/types/knowledge';

export function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length || a.length === 0) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    const ai = a[i] ?? 0;
    const bi = b[i] ?? 0;
    dot += ai * bi;
    normA += ai * ai;
    normB += bi * bi;
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom === 0 ? 0 : dot / denom;
}

export function tokenizeQuery(query: string): string[] {
  const tokens = new Set<string>();
  const lower = query.toLowerCase();

  tokens.add(lower);

  if (query.length >= 2) {
    for (let i = 0; i < query.length - 1; i++) {
      tokens.add(lower.slice(i, i + 2));
    }
  }

  for (const ch of query) {
    if (/[\u4e00-\u9fff]/.test(ch)) {
      tokens.add(ch);
    }
  }

  const words = lower.match(/[a-z0-9]+/g) || [];
  words.forEach((w) => tokens.add(w));

  return [...tokens];
}

export interface KeywordScoreInput {
  title: string;
  content: string;
  category: string;
  tags?: string[];
}

export function calculateKeywordScore(queryTokens: string[], doc: KeywordScoreInput): number {
  let score = 0;
  const titleLower = doc.title.toLowerCase();
  const categoryLower = doc.category.toLowerCase();
  const contentLower = doc.content.toLowerCase();
  const tagsLower = (doc.tags || []).map((t) => t.toLowerCase());

  // Exact match bonus
  let exactMatchCount = 0;
  for (const token of queryTokens) {
    if (token.length < 1) continue;

    // Check for exact word matches (not just substring)
    const titleWords = titleLower.split(/\s+/);
    const categoryWords = categoryLower.split(/\s+/);
    const tagWords = tagsLower.flatMap(t => t.split(/\s+/));

    if (titleWords.includes(token)) score += 0.5;
    if (categoryWords.includes(token)) score += 0.45;
    if (tagWords.includes(token)) score += 0.3;
    
    // Substring match (less precise)
    if (titleLower.includes(token) && !titleWords.includes(token)) score += 0.3;
    if (categoryLower.includes(token) && !categoryWords.includes(token)) score += 0.25;
    if (tagsLower.some((t) => t.includes(token) && !tagWords.includes(token))) score += 0.15;
    if (contentLower.includes(token)) score += 0.05;

    // Count exact matches for bonus
    if (titleWords.includes(token) || categoryWords.includes(token) || tagWords.includes(token)) {
      exactMatchCount++;
    }
  }

  // Bonus for multiple exact matches
  if (exactMatchCount > 1) score += 0.1 * (exactMatchCount - 1);

  return Math.min(1, score);
}

export function hybridScore(vectorScore: number, keywordScore: number, keywordWeight: number): number {
  return vectorScore * (1 - keywordWeight) + keywordScore * keywordWeight;
}

export function applySearchFilters(
  scored: (SearchResult & { similarity: number; keywordScore?: number })[],
  topK: number,
  minSimilarity: number,
  maxScoreDrop: number,
  keywordWeight: number = 0.3
): SearchResult[] {
  const sorted = [...scored].sort((a, b) => {
    const aFinal = a.keywordScore !== undefined
      ? hybridScore(a.similarity, a.keywordScore, keywordWeight)
      : a.similarity;
    const bFinal = b.keywordScore !== undefined
      ? hybridScore(b.similarity, b.keywordScore, keywordWeight)
      : b.similarity;
    return bFinal - aFinal;
  });

  if (sorted.length === 0) return [];

  const firstItem = sorted[0]!;
  const bestScore = firstItem.keywordScore !== undefined
    ? hybridScore(firstItem.similarity, firstItem.keywordScore, keywordWeight)
    : firstItem.similarity;

  const threshold = Math.max(minSimilarity, bestScore - maxScoreDrop);

  return sorted
    .filter((r) => {
      const final = r.keywordScore !== undefined
        ? hybridScore(r.similarity, r.keywordScore, keywordWeight)
        : r.similarity;
      return final >= threshold;
    })
    .slice(0, topK)
    .map(({ similarity: _s, keywordScore: _ks, ...rest }) => ({
      ...rest,
      score: Math.round(rest.score * 1000) / 1000,
    }));
}
