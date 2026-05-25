import { JSONFilePreset } from 'lowdb/node';
import { v4 as uuidv4 } from 'uuid';
import { getKbConfig } from '../config/kb';
import type { IDbAdapter } from './types';
import type { KnowledgeDocument } from '~/types/knowledge';

interface DbSchema {
  knowledge: KnowledgeDocument[];
}

const DEFAULT_DATA: DbSchema = {
  knowledge: [],
};

/**
 * LowDB Adapter - Simulates MongoDB 4.4 behavior
 * Uses a JSON file as the underlying storage,
 * providing MongoDB-like CRUD operations.
 */
export class LowDbAdapter implements IDbAdapter {
  private db: Awaited<ReturnType<typeof JSONFilePreset<DbSchema>>> | null = null;
  private _connected = false;
  private readonly dbPath: string;

  constructor(dbPath?: string) {
    this.dbPath = dbPath ?? getKbConfig().lowdbPath;
  }

  async connect(): Promise<void> {
    if (this._connected) return;

    this.db = await JSONFilePreset<DbSchema>(this.dbPath, DEFAULT_DATA);
    this._connected = true;
    console.log(`[LowDB] Connected: ${this.dbPath}`);
  }

  async disconnect(): Promise<void> {
    this._connected = false;
    this.db = null;
    console.log('[LowDB] Disconnected');
  }

  isConnected(): boolean {
    return this._connected;
  }

  private ensureConnected(): void {
    if (!this.db || !this._connected) {
      throw new Error('Database not connected. Call connect() first.');
    }
  }

  async findAll(collection: string): Promise<KnowledgeDocument[]> {
    this.ensureConnected();
    if (collection !== 'knowledge') {
      throw new Error(`Unknown collection: ${collection}`);
    }
    return [...this.db.data.knowledge];
  }

  async findById(collection: string, id: string): Promise<KnowledgeDocument | null> {
    this.ensureConnected();
    const docs = await this.findByQuery(collection, { id } as Partial<KnowledgeDocument>);
    return docs[0] || null;
  }

  async findByQuery(
    collection: string,
    query: Partial<KnowledgeDocument>
  ): Promise<KnowledgeDocument[]> {
    this.ensureConnected();
    if (collection !== 'knowledge') {
      throw new Error(`Unknown collection: ${collection}`);
    }

    let results = [...this.db.data.knowledge];

    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null) {
        results = results.filter((doc) => {
          const docValue = doc[key as keyof KnowledgeDocument];
          if (typeof value === 'string') {
            return typeof docValue === 'string' && docValue.includes(value);
          }
          if (Array.isArray(value)) {
            return Array.isArray(docValue) &&
              value.some((v) => docValue.includes(v));
          }
          return docValue === value;
        });
      }
    }

    return results;
  }

  async insertOne(
    collection: string,
    doc: Omit<KnowledgeDocument, 'id' | 'createdAt' | 'updatedAt'>
  ): Promise<KnowledgeDocument> {
    this.ensureConnected();
    const now = new Date().toISOString();
    const newDoc: KnowledgeDocument = {
      ...doc,
      id: uuidv4(),
      createdAt: now,
      updatedAt: now,
    };
    this.db.data.knowledge.push(newDoc);
    await this.db.write();
    return newDoc;
  }

  async insertMany(
    collection: string,
    docs: Omit<KnowledgeDocument, 'id' | 'createdAt' | 'updatedAt'>[]
  ): Promise<KnowledgeDocument[]> {
    this.ensureConnected();
    const now = new Date().toISOString();
    const newDocs: KnowledgeDocument[] = docs.map((doc) => ({
      ...doc,
      id: uuidv4(),
      createdAt: now,
      updatedAt: now,
    }));
    this.db.data.knowledge.push(...newDocs);
    await this.db.write();
    return newDocs;
  }

  async updateOne(
    collection: string,
    id: string,
    update: Partial<KnowledgeDocument>
  ): Promise<KnowledgeDocument | null> {
    this.ensureConnected();
    const index = this.db.data.knowledge.findIndex((d) => d.id === id);
    if (index === -1) return null;

    this.db.data.knowledge[index] = {
      ...this.db.data.knowledge[index],
      ...update,
      id,
      updatedAt: new Date().toISOString(),
    };
    await this.db.write();
    return { ...this.db.data.knowledge[index] };
  }

  async deleteOne(collection: string, id: string): Promise<boolean> {
    this.ensureConnected();
    const index = this.db.data.knowledge.findIndex((d) => d.id === id);
    if (index === -1) return false;

    this.db.data.knowledge.splice(index, 1);
    await this.db.write();
    return true;
  }

  async deleteMany(
    collection: string,
    query: Partial<KnowledgeDocument>
  ): Promise<number> {
    this.ensureConnected();
    const docsToDelete = await this.findByQuery(collection, query);
    const idsToDelete = new Set(docsToDelete.map((d) => d.id));
    const before = this.db.data.knowledge.length;
    this.db.data.knowledge = this.db.data.knowledge.filter(
      (d) => !idsToDelete.has(d.id)
    );
    await this.db.write();
    return before - this.db.data.knowledge.length;
  }

  async count(
    collection: string,
    query?: Partial<KnowledgeDocument>
  ): Promise<number> {
    if (query) {
      return (await this.findByQuery(collection, query)).length;
    }
    return (await this.findAll(collection)).length;
  }

  async clear(collection: string): Promise<void> {
    this.ensureConnected();
    this.db.data.knowledge = [];
    await this.db.write();
  }
}
