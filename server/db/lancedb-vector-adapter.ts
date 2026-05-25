import * as lancedb from '@lancedb/lancedb';
import type { Table } from '@lancedb/lancedb';
import { getKbConfig, getEmbeddingText } from '../config/kb';
import { embedText, embedTexts, getEmbeddingDim } from '../services/embedding';
import type { SearchResult } from '~/types/knowledge';
import type { IVectorStore, VectorRecord, VectorSearchOptions } from './vector-types';

interface LanceRow {
  id: string;
  vector: number[];
  title: string;
  content: string;
  category: string;
}

function escapeSqlLiteral(value: string): string {
  return value.replace(/'/g, "''");
}

import { applySearchFilters } from './vector-math';

function distanceToSimilarity(distance: number): number {
  return Math.max(0, Math.min(1, 1 - distance));
}

/**
 * LanceDB — disk ANN only; no in-process vector preload. Optional via KB_VECTOR_STORE=lancedb.
 */
export class LanceDbVectorAdapter implements IVectorStore {
  private db: lancedb.Connection | null = null;
  private table: Table | null = null;
  private _connected = false;
  private readonly config = getKbConfig();

  async connect(): Promise<void> {
    if (this._connected && this.table) return;

    this.db = await lancedb.connect(this.config.lanceDbPath);
    const names = await this.db.tableNames();

    if (names.includes(this.config.lanceTableName)) {
      this.table = await this.db.openTable(this.config.lanceTableName);
      await this.validateVectorDimension();
    } else {
      await this.createFreshTable();
    }

    this._connected = true;
    const count = await this.table!.countRows();
    console.log(`[LanceDB] Opened on disk (${count} rows, no RAM preload)`);
  }

  async disconnect(): Promise<void> {
    if (this.table?.isOpen()) {
      this.table.close();
    }
    this.table = null;
    this.db = null;
    this._connected = false;
    console.log('[LanceDB] Disconnected');
  }

  isConnected(): boolean {
    return this._connected;
  }

  private async createFreshTable(): Promise<void> {
    const dim = await getEmbeddingDim();
    this.table = await this.db!.createTable(this.config.lanceTableName, [
      {
        id: '__schema__',
        vector: new Array(dim).fill(0),
        title: '',
        content: '',
        category: '',
      },
    ]);
    await this.table.delete("id = '__schema__'");
    console.log(`[LanceDB] Created table "${this.config.lanceTableName}" (dim=${dim})`);
  }

  /** Recreate table when model / dimension changes (e.g. 384 → 512). */
  private async validateVectorDimension(): Promise<void> {
    const table = this.table!;
    const dim = await getEmbeddingDim();
    const count = await table.countRows();
    if (count === 0) return;

    try {
      const probe = new Array(dim).fill(0);
      await table.vectorSearch(probe).limit(1).toArray();
    } catch {
      console.warn(`[LanceDB] Dimension mismatch detected — recreating table (expected dim=${dim})`);
      await this.db!.dropTable(this.config.lanceTableName);
      await this.createFreshTable();
    }
  }

  private ensureTable(): Table {
    if (!this.table || !this._connected) {
      throw new Error('LanceDB vector store not connected. Call connect() first.');
    }
    return this.table;
  }

  private async upsertRow(row: LanceRow): Promise<void> {
    const table = this.ensureTable();
    const safeId = escapeSqlLiteral(row.id);
    await table.delete(`id = '${safeId}'`);
    await table.add([row]);
  }

  async add(record: VectorRecord): Promise<void> {
    const text = getEmbeddingText(record);
    const vector = Array.from(await embedText(text));
    await this.upsertRow({
      id: record.id,
      vector,
      title: record.title,
      content: record.content,
      category: record.category,
    });
  }

  async addMany(records: VectorRecord[]): Promise<void> {
    if (records.length === 0) return;
    const table = this.ensureTable();
    const texts = records.map(getEmbeddingText);
    const vectors = await embedTexts(texts);

    for (let i = 0; i < records.length; i++) {
      const safeId = escapeSqlLiteral(records[i].id);
      await table.delete(`id = '${safeId}'`);
    }

    const rows: LanceRow[] = records.map((r, i) => ({
      id: r.id,
      vector: Array.from(vectors[i]),
      title: r.title,
      content: r.content,
      category: r.category,
    }));
    await table.add(rows);
    console.log(`[LanceDB] Upserted ${records.length} vectors`);
  }

  /** Bulk insert pre-computed vectors (migration / sync). */
  async addManyWithVectors(
    records: VectorRecord[],
    vectors: number[][]
  ): Promise<void> {
    if (records.length === 0) return;
    const table = this.ensureTable();

    for (const r of records) {
      const safeId = escapeSqlLiteral(r.id);
      await table.delete(`id = '${safeId}'`);
    }

    const rows: LanceRow[] = records.map((r, i) => ({
      id: r.id,
      vector: vectors[i],
      title: r.title,
      content: r.content,
      category: r.category,
    }));
    await table.add(rows);
  }

  async search(query: string, options: VectorSearchOptions = {}): Promise<SearchResult[]> {
    const table = this.ensureTable();
    const config = getKbConfig();
    const topK = options.topK ?? config.defaultTopK;
    const minSimilarity = options.minSimilarity ?? config.searchMinSimilarity;
    const maxScoreDrop = options.maxScoreDrop ?? config.searchMaxScoreDrop;

    const queryVector = Array.from(await embedText(query));
    let q = table
      .vectorSearch(queryVector)
      .distanceType('cosine')
      .limit(Math.max(topK * 5, 20));

    if (options.filterCategory) {
      const cat = escapeSqlLiteral(options.filterCategory);
      q = q.where(`category = '${cat}'`);
    }

    const rows = await q.toArray();
    const scored: (SearchResult & { similarity: number })[] = rows.map((row: Record<string, unknown>) => {
      const distance = typeof row._distance === 'number' ? row._distance : 1;
      const similarity = distanceToSimilarity(distance);
      return {
        id: String(row.id),
        title: String(row.title),
        content: String(row.content),
        category: String(row.category),
        score: similarity,
        similarity,
      };
    });

    const results = applySearchFilters(scored, topK, minSimilarity, maxScoreDrop);
    console.log(
      `[LanceDB] Query: "${query.slice(0, 40)}${query.length > 40 ? '…' : ''}" → ${results.length} results`
    );
    return results;
  }

  async count(): Promise<number> {
    return this.ensureTable().countRows();
  }

  async has(id: string): Promise<boolean> {
    const safeId = escapeSqlLiteral(id);
    return (await this.ensureTable().countRows(`id = '${safeId}'`)) > 0;
  }

  async delete(id: string): Promise<void> {
    const safeId = escapeSqlLiteral(id);
    await this.ensureTable().delete(`id = '${safeId}'`);
  }

  async clear(): Promise<void> {
    const table = this.ensureTable();
    await table.delete('true');
  }

  /** Build vector index when collection is large enough for ANN speed. */
  async ensureSearchIndex(): Promise<void> {
    const table = this.ensureTable();
    const n = await table.countRows();
    if (n < 50) return;

    try {
      const indices = await table.listIndices();
      if (indices.length > 0) return;
      await table.createIndex('vector');
      console.log(`[LanceDB] Created vector index (${n} vectors)`);
    } catch (err) {
      console.warn('[LanceDB] Index creation skipped:', (err as Error).message);
    }
  }
}
