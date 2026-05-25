import { defineEventHandler, readBody, setResponseStatus, getRouterParam } from 'h3';
import { getDbAdapter } from '../../../db/index';
import { addVector } from '../../../services/vector-store';

// PUT /api/kb/documents/:id - Edit a document
export default defineEventHandler(async (event) => {
  try {
    const id = getRouterParam(event, 'id');

    if (!id) {
      setResponseStatus(event, 400);
      return { success: false, error: '文档ID不能为空' };
    }

    const body = await readBody(event);
    const { title, content, category, tags } = body;

    const adapter = await getDbAdapter();
    const existing = await adapter.findById('knowledge', id);

    if (!existing) {
      setResponseStatus(event, 404);
      return { success: false, error: '文档不存在' };
    }

    // Build update fields
    const updateFields: Record<string, unknown> = {
      updatedAt: new Date().toISOString(),
    };

    if (title !== undefined) updateFields.title = title;
    if (content !== undefined) updateFields.content = content;
    if (category !== undefined) updateFields.category = category;
    if (tags !== undefined) updateFields.tags = tags;

    await adapter.updateOne('knowledge', id, updateFields);

    // Re-generate embedding if title, content, tags, or category changed
    if (title !== undefined || content !== undefined || tags !== undefined || category !== undefined) {
      try {
        const newTitle = title || existing.title;
        const newContent = content || existing.content;
        const newCategory = category || existing.category;
        const newTags = tags || existing.tags;
        await addVector({
          id,
          title: newTitle,
          content: newContent,
          category: newCategory,
          tags: newTags,
        });
      } catch (embedErr) {
        console.error('[Document Edit] Re-embedding failed:', embedErr);
        // Document is updated but embedding may be stale
      }
    }

    const updated = await adapter.findById('knowledge', id);

    return {
      success: true,
      data: updated,
    };
  } catch (error) {
    console.error('[Document Edit] Error:', error);
    setResponseStatus(event, 500);
    return { success: false, error: `编辑失败: ${(error as Error).message}` };
  }
});
