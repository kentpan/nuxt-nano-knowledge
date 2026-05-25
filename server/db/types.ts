import type { KnowledgeDocument } from '~/types/knowledge';

/**
 * Database Adapter Interface
 * Using the Adapter Pattern to support multiple database backends.
 * Current implementation: LowDB (simulating MongoDB 4.4)
 * Future: MongoDB, PostgreSQL, etc.
 */
export interface IDbAdapter {
  connect(): Promise<void>;
  disconnect(): Promise<void>;
  isConnected(): boolean;
  findAll(collection: string): Promise<KnowledgeDocument[]>;
  findById(collection: string, id: string): Promise<KnowledgeDocument | null>;
  findByQuery(
    collection: string,
    query: Partial<KnowledgeDocument>
  ): Promise<KnowledgeDocument[]>;
  insertOne(collection: string, doc: Omit<KnowledgeDocument, 'id' | 'createdAt' | 'updatedAt'>): Promise<KnowledgeDocument>;
  insertMany(collection: string, docs: Omit<KnowledgeDocument, 'id' | 'createdAt' | 'updatedAt'>[]): Promise<KnowledgeDocument[]>;
  updateOne(collection: string, id: string, update: Partial<KnowledgeDocument>): Promise<KnowledgeDocument | null>;
  deleteOne(collection: string, id: string): Promise<boolean>;
  deleteMany(collection: string, query: Partial<KnowledgeDocument>): Promise<number>;
  count(collection: string, query?: Partial<KnowledgeDocument>): Promise<number>;
  clear(collection: string): Promise<void>;
}
