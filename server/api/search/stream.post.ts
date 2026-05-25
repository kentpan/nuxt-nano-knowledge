import { defineEventHandler, readBody, setResponseHeader, setResponseStatus } from 'h3';
import { searchVectors } from '../../services/vector-store';

// POST /api/search/stream - Semantic search (SSE streaming, results arrive one by one)
export default defineEventHandler(async (event) => {
  try {
    const body = await readBody(event);
    const { query, topK = 3, category } = body;

    if (!query || typeof query !== 'string') {
      setResponseStatus(event, 400);
      return { success: false, error: '查询内容不能为空' };
    }

    setResponseHeader(event, 'Content-Type', 'text/event-stream');
    setResponseHeader(event, 'Cache-Control', 'no-cache');
    setResponseHeader(event, 'Connection', 'keep-alive');

    const encoder = new TextEncoder();

    const stream = new ReadableStream({
      async start(controller) {
        try {
          // Yield query echo first
          controller.enqueue(
            encoder.encode(
              `data: ${JSON.stringify({ type: 'query', data: { query } })}\n\n`
            )
          );

          // Perform vector search
          const results = await searchVectors(query, topK, category);

          // Yield meta info
          controller.enqueue(
            encoder.encode(
              `data: ${JSON.stringify({
                type: 'meta',
                data: { total: results.length, topK },
              })}\n\n`
            )
          );

          // Yield each result one by one
          for (let i = 0; i < results.length; i++) {
            const r = results[i];
            if (!r) continue;
            controller.enqueue(
              encoder.encode(
                `data: ${JSON.stringify({
                  type: 'result',
                  data: {
                    index: i + 1,
                    id: r.id,
                    title: r.title,
                    content: r.content,
                    score: r.score,
                    category: r.category,
                  },
                })}\n\n`
              )
            );
          }

          // Done
          controller.enqueue(encoder.encode('data: [DONE]\n\n'));
          controller.close();
        } catch (error) {
          const errData = JSON.stringify({
            type: 'error',
            data: (error as Error).message,
          });
          controller.enqueue(encoder.encode(`data: ${errData}\n\n`));
          controller.close();
        }
      },
    });

    return stream;
  } catch (error) {
    console.error('[Search Stream] Error:', error);
    setResponseStatus(event, 500);
    return { success: false, error: `搜索失败: ${(error as Error).message}` };
  }
});
