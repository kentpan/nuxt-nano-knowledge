import path from 'node:path';

const projectRoot = process.cwd();

function resolvePath(p: string): string {
  return path.isAbsolute(p) ? p : path.resolve(projectRoot, p);
}

export type KbDbBackend = 'lowdb' | 'mongodb' | 'sqlite';
/** ondemand = read vectors from document DB per request (default, lowest RAM) */
export type VectorStoreBackend = 'ondemand' | 'lancedb';

export interface KbConfig {
  dbBackend: KbDbBackend;
  vectorStore: VectorStoreBackend;
  lowdbPath: string;
  sqlitePath: string;
  mongodbUri: string;
  mongodbCollection: string;
  lanceDbPath: string;
  lanceTableName: string;
  embeddingModelPath: string;
  embeddingModelId: string;
  allowRemoteModels: boolean;
  useLLM: boolean;
  searchMinSimilarity: number;
  searchMaxScoreDrop: number;
  searchHybridWeight: number;
  defaultTopK: number;
}

function envDbBackend(): KbDbBackend {
  const v = (process.env.KB_DB || 'lowdb').toLowerCase();
  if (v === 'mongodb' || v === 'mongo') return 'mongodb';
  if (v === 'sqlite') return 'sqlite';
  return 'lowdb';
}

function envVectorStore(): VectorStoreBackend {
  const v = (process.env.KB_VECTOR_STORE || 'ondemand').toLowerCase();
  if (v === 'lancedb' || v === 'lance') return 'lancedb';
  return 'ondemand';
}

/** Central knowledge-base configuration (env overrides). */
export function getKbConfig(): KbConfig {
  const defaultModelPath = resolvePath(
    process.env.KB_EMBEDDING_MODEL_PATH || path.join(projectRoot, '../ai-models')
  );

  return {
    dbBackend: envDbBackend(),
    vectorStore: envVectorStore(),
    lowdbPath: resolvePath(process.env.KB_LOWDB_PATH || './server/data/lowdb-knowledge.json'),
    sqlitePath: resolvePath(process.env.KB_SQLITE_PATH || './server/data/knowledge.db'),
    mongodbUri: process.env.KB_MONGODB_URI || 'mongodb://127.0.0.1:27017/nano_kb',
    mongodbCollection: process.env.KB_MONGODB_COLLECTION || 'knowledge',
    lanceDbPath: resolvePath(process.env.KB_LANCE_DB_PATH || './server/data/lancedb'),
    lanceTableName: process.env.KB_LANCE_TABLE || 'knowledge_vectors',
    embeddingModelPath: defaultModelPath,
    embeddingModelId: process.env.KB_EMBEDDING_MODEL_ID || 'bge-small-zh-v1.5',
    allowRemoteModels: process.env.KB_ALLOW_REMOTE_MODELS === 'true',
    useLLM: process.env.KB_USE_LLM === 'true',
    searchMinSimilarity: Number(process.env.KB_SEARCH_MIN_SIMILARITY || '0.35'),
    searchMaxScoreDrop: Number(process.env.KB_SEARCH_MAX_SCORE_DROP || '0.10'),
    searchHybridWeight: Number(process.env.KB_SEARCH_HYBRID_WEIGHT || '0.3'),
    defaultTopK: Number(process.env.KB_DEFAULT_TOP_K || '3'),
  };
}

export function getEmbeddingText(doc: { title: string; content: string; category?: string; tags?: string[] }): string {
  const parts: string[] = [];
  if (doc.category && doc.category !== '未分类') {
    parts.push(`类别:${doc.category}`);
  }
  if (doc.tags && doc.tags.length > 0) {
    parts.push(`标签:${doc.tags.join(',')}`);
  }
  parts.push(doc.title);
  parts.push(doc.content);
  return parts.join('. ');
}
