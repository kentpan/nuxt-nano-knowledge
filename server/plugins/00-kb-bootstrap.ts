import { getDbAdapter, getVectorStore } from '../db/index';
import { syncVectorsFromDocuments } from '../services/vector-sync';
import { getKbConfig } from '../config/kb';

export default defineNitroPlugin(async () => {
  try {
    const config = getKbConfig();
    await getDbAdapter();
    await getVectorStore();

    if (config.vectorStore === 'lancedb') {
      const result = await syncVectorsFromDocuments();
      if (result.synced > 0 || result.stripped > 0) {
        console.log(
          `[KB] Bootstrap: synced=${result.synced}, stripped=${result.stripped}`
        );
      }
    }

    console.log(`[KB] Ready (db=${config.dbBackend}, vectors=${config.vectorStore})`);
  } catch (err) {
    console.error('[KB] Bootstrap failed:', err);
  }
});
