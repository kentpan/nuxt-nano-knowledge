/**
 * Vector store facade — on-demand (default) or LanceDB.
 */
import { getVectorStore } from '../db/index';
import type { VectorRecord } from '../db/vector-types';
import type { SearchResult } from '~/types/knowledge';

export async function addVector(doc: VectorRecord): Promise<void> {
  const store = await getVectorStore();
  await store.add(doc);
}

export async function addVectors(docs: VectorRecord[]): Promise<void> {
  const store = await getVectorStore();
  await store.addMany(docs);
}

export async function searchVectors(
  query: string,
  topK?: number,
  filterCategory?: string
): Promise<SearchResult[]> {
  const store = await getVectorStore();
  return store.search(query, { topK, filterCategory });
}

export async function getVectorCount(): Promise<number> {
  const store = await getVectorStore();
  return store.count();
}

export async function deleteVector(id: string): Promise<void> {
  const store = await getVectorStore();
  await store.delete(id);
}

export async function clearVectors(): Promise<void> {
  const store = await getVectorStore();
  await store.clear();
}
