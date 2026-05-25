import { defineEventHandler, readBody } from 'h3';
import { ragAnswer } from '../../services/rag';
import type { ConversationMessage } from '../../services/rag';

export default defineEventHandler(async (event) => {
  try {
    const body = await readBody(event);
    const { message, history = [] } = body;

    if (!message) {
      return {
        success: false,
        error: '消息不能为空',
      };
    }

    const conversationHistory: ConversationMessage[] = (history || []).map((h: { role: string; content: string }) => ({
      role: h.role as 'user' | 'assistant' | 'system',
      content: h.content,
    }));

    const { answer, sources } = await ragAnswer(message, 3, undefined, conversationHistory);

    return {
      success: true,
      data: {
        answer,
        sources,
      }
    };
  } catch (error) {
    return {
      success: false,
      error: (error as Error).message,
    };
  }
});
