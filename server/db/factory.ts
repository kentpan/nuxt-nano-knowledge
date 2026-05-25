import { getKbConfig, type KbDbBackend } from '../config/kb';
import type { IDbAdapter } from './types';
import { LowDbAdapter } from './lowdb-adapter';

let dbAdapterInstance: IDbAdapter | null = null;

async function createDbAdapter(backend: KbDbBackend): Promise<IDbAdapter> {
  const config = getKbConfig();
  switch (backend) {
    case 'mongodb': {
      const { MongoDbAdapter } = await import('./mongodb-adapter');
      return new MongoDbAdapter(config.mongodbUri, config.mongodbCollection);
    }
    case 'sqlite': {
      const { SqliteAdapter } = await import('./sqlite-adapter');
      return new SqliteAdapter(config.sqlitePath);
    }
    default:
      return new LowDbAdapter(config.lowdbPath);
  }
}

export async function getDbAdapter(): Promise<IDbAdapter> {
  if (!dbAdapterInstance) {
    const config = getKbConfig();
    dbAdapterInstance = await createDbAdapter(config.dbBackend);
    await dbAdapterInstance.connect();
    console.log(`[KB] Document store: ${config.dbBackend}`);
  }
  if (!dbAdapterInstance.isConnected()) {
    await dbAdapterInstance.connect();
  }
  return dbAdapterInstance;
}

export async function disconnectDbAdapter(): Promise<void> {
  if (dbAdapterInstance?.isConnected()) {
    await dbAdapterInstance.disconnect();
  }
  dbAdapterInstance = null;
}
