/**
 * RAG (Retrieval-Augmented Generation) Service
 * Combines vector search with LLM to generate contextual answers.
 * Supports streaming output, thinking, and multi-turn conversation context.
 *
 * Uses native LLM service with fetch-based OpenAI-compatible API.
 */

import { searchVectors } from './vector-store';
import { chatCompletion, chatCompletionStream, chatSimple, chatSimpleStream } from './llm';
import { getKbConfig } from '../config/kb';
import type { SearchResult } from '~/types/knowledge';

export interface ConversationMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

const RAG_SYSTEM_PROMPT = `你是一个专业的知识库助手。请根据以下检索到的知识内容来回答用户的问题。

规则：
1. 仅根据提供的知识内容回答，不要编造信息
2. 如果知识内容不足以回答问题，请明确说明
3. 回答时引用相关的知识来源编号，如 [1]、[2]
4. 使用清晰、简洁的中文回答
5. 如果问题与知识内容无关，请礼貌地告知用户
6. 使用 Markdown 格式进行排版`;

function buildSystemPrompt(context: string): string {
  return `${RAG_SYSTEM_PROMPT}\n\n检索到的知识内容：\n${context}`;
}

// ============================================
// Template answer generator (no-LLM fallback)
// ============================================

function summarizeContent(content: string, maxLen: number = 120): string {
  const cleaned = content.replace(/\n+/g, ' ').trim();
  if (cleaned.length <= maxLen) return cleaned;
  return cleaned.slice(0, maxLen) + '...';
}

function generateTemplateAnswer(question: string, sources: SearchResult[]): string {
  const lines: string[] = [];
  lines.push(`您好！关于您提到的"${question}"，我在知识库中为您整理了以下相关内容：`);
  lines.push('');

  for (let i = 0; i < sources.length; i++) {
    const s = sources[i]!;
    const summary = summarizeContent(s.content);
    lines.push(`${s.title}：${summary} [${i + 1}]`);
    lines.push('');
  }

  lines.push('以上是知识库中与您问题最相关的内容。如果您有更具体的问题或需要进一步了解某个方面，欢迎继续提问！😊');
  return lines.join('\n');
}

async function* streamText(text: string, delayMs: number = 15): AsyncGenerator<string> {
  for (const ch of text) {
    yield ch;
    await new Promise((r) => setTimeout(r, delayMs));
  }
}

// ============================================
// Internal: Retrieve and build context
// ============================================

async function retrieveAndBuildContext(question: string, topK?: number, category?: string): Promise<{ sources: SearchResult[]; contextStr: string }> {
  const searchResults = await searchVectors(question, topK, category);
  const sources: SearchResult[] = searchResults.map((r) => ({
    id: r.id,
    title: r.title,
    content: r.content,
    score: r.score,
    category: r.category,
  }));
  const contextParts = sources.map((s, i) => `[${i + 1}] ${s.title}\n${s.content}`);
  const contextStr = contextParts.join('\n\n---\n\n');
  return { sources, contextStr };
}

// ============================================
// Legacy functions (backward compatible)
// ============================================

/**
 * Non-streaming RAG answer (backward compatible).
 */
export async function ragAnswer(question: string, topK?: number, category?: string, history: ConversationMessage[] = []): Promise<{ answer: string; sources: SearchResult[] }> {
  const { sources, contextStr } = await retrieveAndBuildContext(question, topK, category);
  if (sources.length === 0) {
    return { answer: '抱歉，我在知识库中没有找到与您问题相关的内容。您可以尝试换个方式提问，或者添加更多相关知识条目。', sources: [] };
  }
  const systemPrompt = buildSystemPrompt(contextStr);
  const messages = [
    { role: 'system' as const, content: systemPrompt },
    ...history.slice(-6),
    { role: 'user' as const, content: question },
  ];
  const answer = await chatSimple(messages);
  return { answer, sources };
}

/**
 * Streaming RAG answer (legacy, backward compatible).
 * Returns sources immediately, then streams the answer token by token.
 */
export async function* ragStreamAnswer(question: string, topK?: number, category?: string, history: ConversationMessage[] = []): AsyncGenerator<{ type: 'sources' | 'token' | 'done' | 'error'; data: unknown }> {
  try {
    const { sources, contextStr } = await retrieveAndBuildContext(question, topK, category);
    yield { type: 'sources', data: sources };
    if (sources.length === 0) {
      const noAnswer = '抱歉，我在知识库中没有找到与您问题相关的内容。您可以尝试换个方式提问，或者添加更多相关知识条目。';
      for (const char of noAnswer) { yield { type: 'token', data: char }; }
      yield { type: 'done', data: null };
      return;
    }
    const systemPrompt = buildSystemPrompt(contextStr);
    const messages = [
      { role: 'system' as const, content: systemPrompt },
      ...history.slice(-6),
      { role: 'user' as const, content: question },
    ];
    for await (const token of chatSimpleStream(messages)) {
      yield { type: 'token', data: token };
    }
    yield { type: 'done', data: null };
  } catch (error) {
    yield { type: 'error', data: (error as Error).message };
  }
}

// ============================================
// New unified functions (with thinking support)
// ============================================

/**
 * Unified RAG stream with thinking support.
 * Returns: search results → thinking → answer tokens → done
 */
export type UnifiedRagChunk =
  | { type: 'status'; data: string }
  | { type: 'sources'; data: SearchResult[] }
  | { type: 'search_results'; data: SearchResult[] }
  | { type: 'thinking'; data: string }
  | { type: 'token'; data: string }
  | { type: 'done'; data: null }
  | { type: 'error'; data: string };

export async function* ragUnifiedStream(
  question: string,
  topK?: number,
  category?: string,
  history: ConversationMessage[] = []
): AsyncGenerator<UnifiedRagChunk> {
  try {
    // Status: received request
    yield { type: 'status', data: `search.received:${question}` };

    // Status: preparing search
    yield { type: 'status', data: 'search.preparing' };

    // Step 1: Retrieve documents
    const { sources, contextStr } = await retrieveAndBuildContext(question, topK, category);

    // Status: search complete
    yield { type: 'status', data: `search.found:${sources.length}` };

    // Yield search results for the result list display (NOT sources/citations)
    yield { type: 'search_results', data: sources };

    if (sources.length === 0) {
      yield { type: 'status', data: 'search.noResults' };
      yield { type: 'sources', data: sources };
      const noAnswer = '抱歉，我在知识库中没有找到与您问题相关的内容。您可以尝试换个方式提问，或者添加更多相关知识条目。';
      for (const char of noAnswer) {
        yield { type: 'token', data: char };
      }
      yield { type: 'done', data: null };
      return;
    }

    // Status: thinking
    yield { type: 'status', data: 'search.thinking' };

    const config = getKbConfig();
    if (!config.useLLM) {
      const templateAnswer = generateTemplateAnswer(question, sources);
      yield { type: 'status', data: 'search.generating' };

      for await (const ch of streamText(templateAnswer, 15)) {
        yield { type: 'token', data: ch };
      }

      yield { type: 'sources', data: sources };
      yield { type: 'done', data: null };
      return;
    }

    // Step 2: Generate answer with real streaming (LLM enabled)
    const systemPrompt = buildSystemPrompt(contextStr);
    const messages = [
      { role: 'system' as const, content: systemPrompt },
      ...history.slice(-6),
      { role: 'user' as const, content: question },
    ];

    let thinking = '';
    let answer = '';

    try {
      const stream = chatCompletionStream({
        messages,
        thinking: { type: 'enabled' },
      });

      // Status: generating (streaming tokens now)
      yield { type: 'status', data: 'search.generating' };

      for await (const token of stream) {
        answer += token;
        for (const ch of token) {
          yield { type: 'token', data: ch };
          await new Promise((r) => setTimeout(r, 15));
        }
      }

      // If model returned no tokens via stream, try non-streaming fallback
      if (!answer) {
        const fallback = await chatCompletion({
          messages,
          thinking: { type: 'disabled' },
        });
        thinking = fallback.thinking;
        answer = fallback.answer;
        if (answer) {
          for (const ch of answer) {
            yield { type: 'token', data: ch };
          }
        }
      }
    } catch {
      yield { type: 'status', data: 'search.generating' };
      // Fallback: try non-streaming
      try {
        answer = await chatSimple(messages);
        if (answer) {
          for (const ch of answer) {
            yield { type: 'token', data: ch };
          }
        }
      } catch {
        answer = sources.map((s, i) => `[${i + 1}] ${s.title}`).join('\n');
        const intro = '⚠️ AI服务暂时不可用，但我已为您整理了相关信息：\n\n';
        for (const ch of intro + answer) {
          yield { type: 'token', data: ch };
        }
      }
    }

    // Yield thinking content if available
    if (thinking) {
      yield { type: 'thinking', data: thinking };
    }

    // Sources emitted AFTER all content is done
    yield { type: 'sources', data: sources };

    yield { type: 'done', data: null };
  } catch (error) {
    yield { type: 'error', data: (error as Error).message };
  }
}

/**
 * Non-streaming unified RAG answer (JSON mode, no thinking).
 * Returns answer and search results.
 */
export async function ragUnifiedAnswer(
  question: string,
  topK?: number,
  category?: string,
  history: ConversationMessage[] = []
): Promise<{ answer: string; sources: SearchResult[]; searchResults: SearchResult[] }> {
  const { sources, contextStr } = await retrieveAndBuildContext(question, topK, category);

  if (sources.length === 0) {
    return {
      answer: '抱歉，我在知识库中没有找到与您问题相关的内容。您可以尝试换个方式提问，或者添加更多相关知识条目。',
      sources: [],
      searchResults: [],
    };
  }

  const config = getKbConfig();
  if (!config.useLLM) {
    const templateAnswer = generateTemplateAnswer(question, sources);
    return { answer: templateAnswer, sources, searchResults: sources };
  }

  const systemPrompt = buildSystemPrompt(contextStr);
  const messages = [
    { role: 'system' as const, content: systemPrompt },
    ...history.slice(-6),
    { role: 'user' as const, content: question },
  ];

  const answer = await chatSimple(messages);
  return { answer, sources, searchResults: sources };
}
