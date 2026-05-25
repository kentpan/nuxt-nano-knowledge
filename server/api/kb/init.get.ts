import { defineEventHandler } from 'h3';
import { getDbAdapter } from '../../db/index';
import { getKbConfig } from '../../config/kb';
import { getVectorCount } from '../../services/vector-store';
import { getEmbeddingDim, getEmbeddingModelInfo, isModelLoaded } from '../../services/embedding';
import { isLlmConfigured } from '../../services/llm';

export default defineEventHandler(async () => {
  try {
    const adapter = await getDbAdapter();
    const docs = await adapter.findAll('knowledge');
    const vectorCount = await getVectorCount();

    const config = getKbConfig();
    const embeddingInfo = getEmbeddingModelInfo();
    if (isModelLoaded() && embeddingInfo.dim === null) {
      embeddingInfo.dim = await getEmbeddingDim();
    }
    const llmConfigured = await isLlmConfigured();
    return {
      success: true,
      data: {
        initialized: docs.length > 0,
        docCount: docs.length,
        vectorCount,
        modelLoaded: isModelLoaded(),
        dbBackend: config.dbBackend,
        vectorStore: config.vectorStore,
        embedding: embeddingInfo,
        llmConfigured,
      }
    };
  } catch (error) {
    return {
      success: false,
      data: {
        initialized: false,
        docCount: 0,
        vectorCount: 0,
        modelLoaded: false,
      },
      error: (error as Error).message,
    };
  }
});
