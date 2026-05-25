/**
 * On-demand vector search: no in-process vector cache.
 * Each search reads embeddings from the document DB and scores in one pass.
 */
import { getKbConfig, getEmbeddingText } from '../config/kb';
import { embedText, embedTexts } from '../services/embedding';
import type { SearchResult } from '~/types/knowledge';
import type { IVectorStore, VectorRecord, VectorSearchOptions } from './vector-types';
import { applySearchFilters, calculateKeywordScore, cosineSimilarity, tokenizeQuery } from './vector-math';

async function getDocDb() {
  const { getDbAdapter } = await import('./factory');
  return getDbAdapter();
}

export class OnDemandVectorAdapter implements IVectorStore {
  private _connected = false;

  async connect(): Promise<void> {
    this._connected = true;
    console.log('[VectorStore:ondemand] Ready (no vector preload)');
  }

  async disconnect(): Promise<void> {
    this._connected = false;
  }

  isConnected(): boolean {
    return this._connected;
  }

  async add(record: VectorRecord): Promise<void> {
    const vector = Array.from(await embedText(getEmbeddingText(record)));
    const adapter = await getDocDb();
    await adapter.updateOne('knowledge', record.id, { embedding: vector });
  }

  async addMany(records: VectorRecord[]): Promise<void> {
    if (records.length === 0) return;
    const texts = records.map(getEmbeddingText);
    const vectors = await embedTexts(texts);
    const adapter = await getDocDb();
    for (let i = 0; i < records.length; i++) {
      await adapter.updateOne('knowledge', records[i].id, {
        embedding: Array.from(vectors[i]),
      });
    }
  }

  async search(query: string, options: VectorSearchOptions = {}): Promise<SearchResult[]> {
    const config = getKbConfig();
    const topK = options.topK ?? config.defaultTopK;
    const queryVec = Array.from(await embedText(query));
    const adapter = await getDocDb();
    const docs = await adapter.findAll('knowledge');

    const queryTokens = tokenizeQuery(query);

    const scored: (SearchResult & { similarity: number; keywordScore?: number })[] = [];
    for (const doc of docs) {
      if (options.filterCategory && doc.category !== options.filterCategory) continue;
      const emb = doc.embedding;
      if (!emb?.length) continue;
      const similarity = cosineSimilarity(queryVec, emb);
      const kwScore = calculateKeywordScore(queryTokens, {
        title: doc.title,
        content: doc.content,
        category: doc.category,
        tags: doc.tags,
      });
      scored.push({
        id: doc.id,
        title: doc.title,
        content: doc.content,
        category: doc.category,
        score: similarity,
        similarity,
        keywordScore: kwScore,
      });
    }

    const keywordWeight = options.keywordWeight ?? config.searchHybridWeight;
    const results = applySearchFilters(
      scored,
      topK,
      options.minSimilarity ?? config.searchMinSimilarity,
      options.maxScoreDrop ?? config.searchMaxScoreDrop,
      keywordWeight,
    );
    console.log(`[VectorStore:ondemand] "${query.slice(0, 32)}" → ${results.length} hits (hybrid, kwWeight=${keywordWeight})`);
    return results;
  }

  async count(): Promise<number> {
    const adapter = await getDocDb();
    const docs = await adapter.findAll('knowledge');
    return docs.filter((d) => d.embedding && d.embedding.length > 0).length;
  }

  async has(id: string): Promise<boolean> {
    const adapter = await getDocDb();
    const doc = await adapter.findById('knowledge', id);
    return Boolean(doc?.embedding?.length);
  }

  async delete(id: string): Promise<void> {
    const adapter = await getDocDb();
    await adapter.updateOne('knowledge', id, { embedding: [] });
  }

  async clear(): Promise<void> {
    const adapter = await getDocDb();
    const docs = await adapter.findAll('knowledge');
    for (const doc of docs) {
      if (doc.embedding?.length) {
        await adapter.updateOne('knowledge', doc.id, { embedding: [] });
      }
    }
  }
}
