import type { SearchResult } from '~/types/knowledge';

export interface VectorRecord {
  id: string;
  title: string;
  content: string;
  category: string;
  tags?: string[];
}

export interface VectorSearchOptions {
  topK?: number;
  filterCategory?: string;
  minSimilarity?: number;
  maxScoreDrop?: number;
  keywordWeight?: number;
}

/**
 * Vector store adapter — LanceDB (production) or in-memory + LowDB (fallback).
 */
export interface IVectorStore {
  connect(): Promise<void>;
  disconnect(): Promise<void>;
  isConnected(): boolean;
  add(record: VectorRecord): Promise<void>;
  addMany(records: VectorRecord[]): Promise<void>;
  search(query: string, options?: VectorSearchOptions): Promise<SearchResult[]>;
  count(): Promise<number>;
  delete(id: string): Promise<void>;
  clear(): Promise<void>;
  has(id: string): Promise<boolean>;
}
