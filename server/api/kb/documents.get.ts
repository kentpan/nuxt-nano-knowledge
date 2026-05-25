import { defineEventHandler } from 'h3';
import { getDbAdapter } from '../../db/index';

export default defineEventHandler(async () => {
  try {
    const adapter = await getDbAdapter();
    const docs = await adapter.findAll('knowledge');

    // Return documents without embeddings (they're large)
    const cleanDocs = docs.map(({ embedding, ...rest }) => rest);

    return {
      success: true,
      data: cleanDocs,
    };
  } catch (error) {
    return {
      success: false,
      error: (error as Error).message,
    };
  }
});
