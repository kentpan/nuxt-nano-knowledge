import { getKbConfig } from '../config/kb';
import type { IVectorStore } from './vector-types';
import { LanceDbVectorAdapter } from './lancedb-vector-adapter';
import { OnDemandVectorAdapter } from './ondemand-vector-adapter';

export type { IDbAdapter } from './types';
export type { IVectorStore, VectorRecord, VectorSearchOptions } from './vector-types';
export { getDbAdapter, disconnectDbAdapter } from './factory';
export { LowDbAdapter } from './lowdb-adapter';
export { SqliteAdapter } from './sqlite-adapter';
export { MongoDbAdapter } from './mongodb-adapter';
export { LanceDbVectorAdapter } from './lancedb-vector-adapter';
export { OnDemandVectorAdapter } from './ondemand-vector-adapter';

let vectorStoreInstance: IVectorStore | null = null;

export async function getVectorStore(): Promise<IVectorStore> {
  if (!vectorStoreInstance) {
    const config = getKbConfig();
    vectorStoreInstance =
      config.vectorStore === 'lancedb'
        ? new LanceDbVectorAdapter()
        : new OnDemandVectorAdapter();
    await vectorStoreInstance.connect();
    console.log(`[KB] Vector search: ${config.vectorStore}`);
  }
  if (!vectorStoreInstance.isConnected()) {
    await vectorStoreInstance.connect();
  }
  return vectorStoreInstance;
}

export async function getLanceVectorStore(): Promise<LanceDbVectorAdapter | null> {
  const config = getKbConfig();
  if (config.vectorStore !== 'lancedb') return null;
  return (await getVectorStore()) as LanceDbVectorAdapter;
}

export async function disconnectKb(): Promise<void> {
  if (vectorStoreInstance?.isConnected()) {
    await vectorStoreInstance.disconnect();
  }
  vectorStoreInstance = null;
  const { disconnectDbAdapter } = await import('./factory');
  await disconnectDbAdapter();
}
