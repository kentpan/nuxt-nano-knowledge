import { defineEventHandler, readBody, setResponseHeader, setResponseStatus } from 'h3';
import { ragUnifiedStream } from '../../../services/rag';
import type { ConversationMessage } from '../../../services/rag';

// POST /api/kb/ask/stream - Unified search + RAG (SSE streaming)
export default defineEventHandler(async (event) => {
  try {
    const body = await readBody(event);
    const { query, history, topK, category } = body;

    if (!query || typeof query !== 'string') {
      setResponseStatus(event, 400);
      return { success: false, error: 'Query cannot be empty' };
    }

    setResponseHeader(event, 'Content-Type', 'text/event-stream');
    setResponseHeader(event, 'Cache-Control', 'no-cache');
    setResponseHeader(event, 'Connection', 'keep-alive');

    const stream = ragUnifiedStream(
      query,
      topK,
      category,
      (history || []) as ConversationMessage[]
    );

    const readable = new ReadableStream({
      async start(controller) {
        const encoder = new TextEncoder();

        function sendSSE(data: unknown) {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
        }

        try {
          for await (const chunk of stream) {
            sendSSE(chunk);
          }
          controller.enqueue(encoder.encode('data: [DONE]\n\n'));
          controller.close();
        } catch (error) {
          sendSSE({ type: 'error', data: (error as Error).message });
          controller.close();
        }
      },
    });

    return readable;
  } catch (error) {
    console.error('[Ask Stream] Error:', error);
    setResponseStatus(event, 500);
    return { success: false, error: `Request failed: ${(error as Error).message}` };
  }
});
