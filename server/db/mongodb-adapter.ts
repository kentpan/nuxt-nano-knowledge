import mongoose, { type Model, Schema } from 'mongoose';
import { v4 as uuidv4 } from 'uuid';
import type { IDbAdapter } from './types';
import type { KnowledgeDocument } from '~/types/knowledge';

const COLLECTION = 'knowledge';

const knowledgeSchema = new Schema<KnowledgeDocument>(
  {
    id: { type: String, required: true, unique: true, index: true },
    title: { type: String, required: true },
    content: { type: String, required: true },
    category: { type: String, default: '未分类' },
    tags: { type: [String], default: [] },
    embedding: { type: [Number], default: undefined },
    createdAt: { type: String, required: true },
    updatedAt: { type: String, required: true },
  },
  { versionKey: false }
);

/**
 * MongoDB 5.x document store via Mongoose.
 */
export class MongoDbAdapter implements IDbAdapter {
  private model: Model<KnowledgeDocument> | null = null;

  constructor(
    private readonly uri: string,
    private readonly collectionName: string = COLLECTION
  ) {}

  async connect(): Promise<void> {
    if (this.model) return;
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(this.uri);
    }
    this.model =
      mongoose.models[this.collectionName] ??
      mongoose.model<KnowledgeDocument>(this.collectionName, knowledgeSchema, this.collectionName);
    console.log(`[MongoDB] Connected: ${this.uri}`);
  }

  async disconnect(): Promise<void> {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
    this.model = null;
  }

  isConnected(): boolean {
    return mongoose.connection.readyState === 1 && this.model !== null;
  }

  private col(): Model<KnowledgeDocument> {
    if (!this.model) throw new Error('MongoDB not connected');
    return this.model;
  }

  async findAll(_collection: string): Promise<KnowledgeDocument[]> {
    return this.col().find({}).lean().exec();
  }

  async findById(_collection: string, id: string): Promise<KnowledgeDocument | null> {
    return this.col().findOne({ id }).lean().exec();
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
    await this.col().create(newDoc);
    return newDoc;
  }

  async insertMany(
    _collection: string,
    docs: Omit<KnowledgeDocument, 'id' | 'createdAt' | 'updatedAt'>[]
  ): Promise<KnowledgeDocument[]> {
    const now = new Date().toISOString();
    const rows = docs.map((d) => ({ ...d, id: uuidv4(), createdAt: now, updatedAt: now }));
    await this.col().insertMany(rows);
    return rows;
  }

  async updateOne(
    _collection: string,
    id: string,
    update: Partial<KnowledgeDocument>
  ): Promise<KnowledgeDocument | null> {
    const updated = await this.col()
      .findOneAndUpdate(
        { id },
        { ...update, updatedAt: new Date().toISOString() },
        { new: true }
      )
      .lean()
      .exec();
    return updated;
  }

  async deleteOne(_collection: string, id: string): Promise<boolean> {
    const r = await this.col().deleteOne({ id }).exec();
    return r.deletedCount > 0;
  }

  async deleteMany(
    _collection: string,
    query: Partial<KnowledgeDocument>
  ): Promise<number> {
    const toDelete = await this.findByQuery(_collection, query);
    if (toDelete.length === 0) return 0;
    const ids = toDelete.map((d) => d.id);
    const r = await this.col().deleteMany({ id: { $in: ids } }).exec();
    return r.deletedCount ?? 0;
  }

  async count(_collection: string, query?: Partial<KnowledgeDocument>): Promise<number> {
    if (query) return (await this.findByQuery(_collection, query)).length;
    return this.col().countDocuments().exec();
  }

  async clear(_collection: string): Promise<void> {
    await this.col().deleteMany({}).exec();
  }
}
