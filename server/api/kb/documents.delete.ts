import { defineEventHandler, getQuery } from 'h3';
import { getDbAdapter } from '../../db/index';
import { deleteVector } from '../../services/vector-store';

export default defineEventHandler(async (event) => {
  try {
    const query = getQuery(event);
    const id = query.id as string;

    if (!id) {
      return {
        success: false,
        error: '缺少文档 ID',
      };
    }

    const adapter = await getDbAdapter();
    const deleted = await adapter.deleteOne('knowledge', id);

    if (deleted) {
      await deleteVector(id);
    }

    return {
      success: deleted,
      error: deleted ? undefined : '文档未找到',
    };
  } catch (error) {
    return {
      success: false,
      error: (error as Error).message,
    };
  }
});
