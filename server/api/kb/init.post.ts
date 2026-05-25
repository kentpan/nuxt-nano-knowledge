import { defineEventHandler } from 'h3';
import { getDbAdapter } from '../../db/index';
import { SAMPLE_KNOWLEDGE } from '../../data/sample-knowledge';
import { addVectors, clearVectors } from '../../services/vector-store';
import { syncVectorsFromDocuments } from '../../services/vector-sync';

export default defineEventHandler(async () => {
  try {
    const adapter = await getDbAdapter();

    // Clear existing data
    await adapter.clear('knowledge');
    await clearVectors();

    // Insert sample documents
    const docs = await adapter.insertMany('knowledge', SAMPLE_KNOWLEDGE);

    // Generate vectors for all documents
    await addVectors(docs.map((d) => ({
      id: d.id,
      title: d.title,
      content: d.content,
      category: d.category,
      tags: d.tags,
    })));

    await syncVectorsFromDocuments();

    const vectorCount = docs.length;

    return {
      success: true,
      data: {
        documentCount: docs.length,
        vectorCount,
        message: `知识库初始化成功！已加载 ${docs.length} 篇文档并生成向量索引。`,
      }
    };
  } catch (error) {
    return {
      success: false,
      error: (error as Error).message,
    };
  }
});
