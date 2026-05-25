import { defineEventHandler, readBody } from 'h3';
import { getDbAdapter } from '../../db/index';
import { addVector } from '../../services/vector-store';

export default defineEventHandler(async (event) => {
  try {
    const body = await readBody(event);
    const { title, content, category = '未分类', tags = [] } = body;

    if (!title || !content) {
      return {
        success: false,
        error: '标题和内容不能为空',
      };
    }

    const adapter = await getDbAdapter();
    const doc = await adapter.insertOne('knowledge', { title, content, category, tags });

    // Generate vector for the new document
    await addVector({
      id: doc.id,
      title: doc.title,
      content: doc.content,
      category: doc.category,
      tags: doc.tags,
    });

    return {
      success: true,
      data: { id: doc.id, title: doc.title, category: doc.category },
    };
  } catch (error) {
    return {
      success: false,
      error: (error as Error).message,
    };
  }
});
