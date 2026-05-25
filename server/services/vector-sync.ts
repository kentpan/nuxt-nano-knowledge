/**
 * Sync LowDB documents → LanceDB vectors; strip inline embeddings from JSON when using Lance.
 */
import { getKbConfig, getEmbeddingText } from '../config/kb';
import { getDbAdapter, getLanceVectorStore } from '../db/index';
import { embedTexts } from './embedding';
import type { KnowledgeDocument } from '~/types/knowledge';

const SYNC_BATCH = 16;

export async function stripLowdbEmbeddings(): Promise<number> {
  const adapter = await getDbAdapter();
  const docs = await adapter.findAll('knowledge');
  let stripped = 0;

  for (const doc of docs) {
    if (doc.embedding && doc.embedding.length > 0) {
      await adapter.updateOne('knowledge', doc.id, { embedding: undefined });
      stripped++;
    }
  }

  if (stripped > 0) {
    console.log(`[VectorSync] Stripped ${stripped} inline embeddings from LowDB`);
  }
  return stripped;
}

export async function syncVectorsFromDocuments(): Promise<{
  synced: number;
  skipped: number;
  stripped: number;
}> {
  const config = getKbConfig();
  if (config.vectorStore !== 'lancedb') {
    return { synced: 0, skipped: 0, stripped: 0 };
  }

  const lance = await getLanceVectorStore();
  if (!lance) {
    return { synced: 0, skipped: 0, stripped: 0 };
  }

  const adapter = await getDbAdapter();
  const docs = await adapter.findAll('knowledge');
  const missing: KnowledgeDocument[] = [];

  for (const doc of docs) {
    const exists = await lance.has(doc.id);
    if (!exists) missing.push(doc);
  }

  let synced = 0;
  const expectedDim = await import('./embedding').then((m) => m.getEmbeddingDim());

  for (let i = 0; i < missing.length; i += SYNC_BATCH) {
    const batch = missing.slice(i, i + SYNC_BATCH);
    const texts = batch.map(getEmbeddingText);
    const vectors = await embedTexts(texts);
    await lance.addManyWithVectors(
      batch.map((d) => ({
        id: d.id,
        title: d.title,
        content: d.content,
        category: d.category,
      })),
      vectors.map((v) => {
        const arr = Array.from(v);
        if (arr.length !== expectedDim) {
          throw new Error(`Embedding dim ${arr.length} != expected ${expectedDim}`);
        }
        return arr;
      })
    );
    synced += batch.length;
  }

  await lance.ensureSearchIndex();
  const stripped = await stripLowdbEmbeddings();

  const skipped = docs.length - synced;
  if (synced > 0) {
    console.log(`[VectorSync] Synced ${synced} vectors to LanceDB`);
  }

  return { synced, skipped: Math.max(0, skipped), stripped };
}
