import { defineEventHandler } from 'h3';
import { syncVectorsFromDocuments } from '../../services/vector-sync';
import { getVectorCount } from '../../services/vector-store';
import { getKbConfig } from '../../config/kb';

/** POST /api/kb/sync — Re-sync LowDB documents into LanceDB vectors */
export default defineEventHandler(async () => {
  try {
    const config = getKbConfig();
    if (config.vectorStore !== 'lancedb') {
      return {
        success: false,
        error: 'Vector sync only applies when KB_VECTOR_STORE=lancedb',
      };
    }

    const result = await syncVectorsFromDocuments();
    const vectorCount = await getVectorCount();

    return {
      success: true,
      data: {
        ...result,
        vectorCount,
        message: `已同步 ${result.synced} 条向量，当前共 ${vectorCount} 条索引`,
      },
    };
  } catch (error) {
    return {
      success: false,
      error: (error as Error).message,
    };
  }
});
