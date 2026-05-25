import Database from 'better-sqlite3';
import { v4 as uuidv4 } from 'uuid';
import type { IDbAdapter } from './types';
import type { KnowledgeDocument } from '~/types/knowledge';

const COLLECTION = 'knowledge';

function rowToDoc(row: Record<string, unknown>): KnowledgeDocument {
  return {
    id: String(row.id),
    title: String(row.title),
    content: String(row.content),
    category: String(row.category),
    tags: JSON.parse(String(row.tags || '[]')) as string[],
    embedding: row.embedding ? (JSON.parse(String(row.embedding)) as number[]) : undefined,
    createdAt: String(row.createdAt),
    updatedAt: String(row.updatedAt),
  };
}

/**
 * SQLite document store (better-sqlite3). Embeddings stored as JSON text.
 */
export class SqliteAdapter implements IDbAdapter {
  private db: Database.Database | null = null;

  constructor(private readonly dbPath: string) {}

  async connect(): Promise<void> {
    if (this.db) return;
    this.db = new Database(this.dbPath);
    this.db.pragma('journal_mode = WAL');
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS knowledge (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        content TEXT NOT NULL,
        category TEXT NOT NULL DEFAULT '未分类',
        tags TEXT NOT NULL DEFAULT '[]',
        embedding TEXT,
        createdAt TEXT NOT NULL,
        updatedAt TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_knowledge_category ON knowledge(category);
    `);
    console.log(`[SQLite] Connected: ${this.dbPath}`);
  }

  async disconnect(): Promise<void> {
    this.db?.close();
    this.db = null;
  }

  isConnected(): boolean {
    return this.db !== null;
  }

  private db_(): Database.Database {
    if (!this.db) throw new Error('SQLite not connected');
    return this.db;
  }

  async findAll(_collection: string): Promise<KnowledgeDocument[]> {
    const rows = this.db_().prepare('SELECT * FROM knowledge').all() as Record<string, unknown>[];
    return rows.map(rowToDoc);
  }

  async findById(_collection: string, id: string): Promise<KnowledgeDocument | null> {
    const row = this.db_().prepare('SELECT * FROM knowledge WHERE id = ?').get(id) as
      | Record<string, unknown>
      | undefined;
    return row ? rowToDoc(row) : null;
  }

  async findByQuery(
    _collection: string,
    query: Partial<KnowledgeDocument>
  ): Promise<KnowledgeDocument[]> {
    let results = await this.findAll(_collection);
    for (const [key, value] of Object.entries(query)) {
      if (value === undefined || value === null) continue;
      results = results.filter((doc) => {
        const v = doc[key as keyof KnowledgeDocument];
        if (typeof value === 'string') {
          return typeof v === 'string' && v.includes(value);
        }
        if (Array.isArray(value)) {
          return Array.isArray(v) && value.some((x) => (v as string[]).includes(x));
        }
        return v === value;
      });
    }
    return results;
  }

  async insertOne(
    _collection: string,
    doc: Omit<KnowledgeDocument, 'id' | 'createdAt' | 'updatedAt'>
  ): Promise<KnowledgeDocument> {
    const now = new Date().toISOString();
    const newDoc: KnowledgeDocument = { ...doc, id: uuidv4(), createdAt: now, updatedAt: now };
    this.db_()
      .prepare(
        `INSERT INTO knowledge (id, title, content, category, tags, embedding, createdAt, updatedAt)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        newDoc.id,
        newDoc.title,
        newDoc.content,
        newDoc.category,
        JSON.stringify(newDoc.tags ?? []),
        newDoc.embedding ? JSON.stringify(newDoc.embedding) : null,
        newDoc.createdAt,
        newDoc.updatedAt
      );
    return newDoc;
  }

  async insertMany(
    _collection: string,
    docs: Omit<KnowledgeDocument, 'id' | 'createdAt' | 'updatedAt'>[]
  ): Promise<KnowledgeDocument[]> {
    const insert = this.db_().prepare(
      `INSERT INTO knowledge (id, title, content, category, tags, embedding, createdAt, updatedAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    );
    const now = new Date().toISOString();
    const created: KnowledgeDocument[] = [];
    const run = this.db_().transaction((items: typeof docs) => {
      for (const doc of items) {
        const row: KnowledgeDocument = { ...doc, id: uuidv4(), createdAt: now, updatedAt: now };
        insert.run(
          row.id,
          row.title,
          row.content,
          row.category,
          JSON.stringify(row.tags ?? []),
          row.embedding ? JSON.stringify(row.embedding) : null,
          row.createdAt,
          row.updatedAt
        );
        created.push(row);
      }
    });
    run(docs);
    return created;
  }

  async updateOne(
    _collection: string,
    id: string,
    update: Partial<KnowledgeDocument>
  ): Promise<KnowledgeDocument | null> {
    const existing = await this.findById(_collection, id);
    if (!existing) return null;
    const merged = { ...existing, ...update, id, updatedAt: new Date().toISOString() };
    this.db_()
      .prepare(
        `UPDATE knowledge SET title=?, content=?, category=?, tags=?, embedding=?, updatedAt=? WHERE id=?`
      )
      .run(
        merged.title,
        merged.content,
        merged.category,
        JSON.stringify(merged.tags ?? []),
        merged.embedding?.length ? JSON.stringify(merged.embedding) : null,
        merged.updatedAt,
        id
      );
    return merged;
  }

  async deleteOne(_collection: string, id: string): Promise<boolean> {
    const r = this.db_().prepare('DELETE FROM knowledge WHERE id = ?').run(id);
    return r.changes > 0;
  }

  async deleteMany(
    _collection: string,
    query: Partial<KnowledgeDocument>
  ): Promise<number> {
    const toDelete = await this.findByQuery(_collection, query);
    const del = this.db_().prepare('DELETE FROM knowledge WHERE id = ?');
    const run = this.db_().transaction((ids: string[]) => {
      for (const id of ids) del.run(id);
    });
    run(toDelete.map((d) => d.id));
    return toDelete.length;
  }

  async count(_collection: string, query?: Partial<KnowledgeDocument>): Promise<number> {
    if (query) return (await this.findByQuery(_collection, query)).length;
    const row = this.db_().prepare('SELECT COUNT(*) AS c FROM knowledge').get() as { c: number };
    return row.c;
  }

  async clear(_collection: string): Promise<void> {
    this.db_().prepare('DELETE FROM knowledge').run();
  }
}
