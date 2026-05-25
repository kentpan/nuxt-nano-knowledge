import { defineEventHandler } from 'h3';
import { getDbAdapter } from '../../db/index';

export default defineEventHandler(async () => {
  try {
    const adapter = await getDbAdapter();
    const docs = await adapter.findAll('knowledge');

    // Compute category stats
    const categoryMap = new Map<string, number>();
    const tagMap = new Map<string, number>();

    for (const doc of docs) {
      categoryMap.set(doc.category, (categoryMap.get(doc.category) || 0) + 1);
      for (const tag of doc.tags) {
        tagMap.set(tag, (tagMap.get(tag) || 0) + 1);
      }
    }

    return {
      success: true,
      data: {
        totalDocuments: docs.length,
        totalVectors: docs.filter((d) => d.embedding && d.embedding.length > 0).length,
        categories: Array.from(categoryMap.entries())
          .map(([name, count]) => ({ name, count }))
          .sort((a, b) => b.count - a.count),
        tags: Array.from(tagMap.entries())
          .map(([name, count]) => ({ name, count }))
          .sort((a, b) => b.count - a.count)
          .slice(0, 20),
      }
    };
  } catch (error) {
    return {
      success: false,
      error: (error as Error).message,
    };
  }
});
