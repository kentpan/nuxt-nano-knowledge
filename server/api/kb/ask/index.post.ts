import { defineEventHandler, readBody } from 'h3';
import { ragUnifiedAnswer } from '../../../services/rag';
import type { ConversationMessage } from '../../../services/rag';

// POST /api/kb/ask - Unified search + RAG (JSON one-shot, no thinking)
export default defineEventHandler(async (event) => {
  try {
    const body = await readBody(event);
    const { query, history, topK, category } = body;

    if (!query || typeof query !== 'string') {
      return {
        success: false,
        error: 'Query cannot be empty',
      };
    }

    const result = await ragUnifiedAnswer(
      query,
      topK,
      category,
      (history || []) as ConversationMessage[]
    );

    return {
      success: true,
      data: {
        answer: result.answer,
        sources: result.sources,
        searchResults: result.searchResults.map((r) => ({
          id: r.id,
          title: r.title,
          content: r.content,
          score: r.score,
          category: r.category,
        })),
      },
    };
  } catch (error) {
    console.error('[Ask JSON] Error:', error);
    return {
      success: false,
      error: `Request failed: ${(error as Error).message}`,
    };
  }
});
