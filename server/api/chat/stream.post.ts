import { defineEventHandler, readBody, setResponseHeader, setResponseStatus } from 'h3';
import { ragStreamAnswer } from '../../services/rag';
import type { ConversationMessage } from '../../services/rag';

export default defineEventHandler(async (event) => {
  try {
    const body = await readBody(event);
    const { message, history = [] } = body;

    if (!message) {
      setResponseStatus(event, 400);
      return { error: '消息不能为空' };
    }

    setResponseHeader(event, 'Content-Type', 'text/event-stream');
    setResponseHeader(event, 'Cache-Control', 'no-cache');
    setResponseHeader(event, 'Connection', 'keep-alive');

    const conversationHistory: ConversationMessage[] = (history || []).map((h: { role: string; content: string }) => ({
      role: h.role as 'user' | 'assistant' | 'system',
      content: h.content,
    }));

    const stream = new ReadableStream({
      async start(controller) {
        const encoder = new TextEncoder();

        function sendSSE(data: string) {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
        }

        try {
          for await (const chunk of ragStreamAnswer(message, 3, undefined, conversationHistory)) {
            sendSSE(JSON.stringify(chunk));
          }
        } catch (error) {
          sendSSE(JSON.stringify({ type: 'error', data: (error as Error).message }));
        } finally {
          controller.close();
        }
      },
    });

    return stream;
  } catch (error) {
    setResponseStatus(event, 500);
    return { error: (error as Error).message };
  }
});
