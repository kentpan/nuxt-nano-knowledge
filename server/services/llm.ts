/**
 * Native LLM Service
 * Directly calls the OpenAI-compatible chat completions API using native fetch.
 * Reads configuration from .z-ai-config file (same locations as the SDK).
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';

interface LlmConfig {
  baseUrl: string;
  apiKey: string;
  chatId?: string;
  userId?: string;
  token?: string;
}

interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

interface ChatCompletionBody {
  messages: ChatMessage[];
  thinking?: { type: 'enabled' | 'disabled' };
  stream?: boolean;
  model?: string;
}

interface ChatCompletionResponse {
  choices: Array<{
    message: {
      content?: string;
      thinking?: string;
    };
    delta?: {
      content?: string;
    };
  }>;
}

let cachedConfig: LlmConfig | null = null;
let cachedConfigSource: 'file' | 'env' = 'env';

function normalizeBaseUrl(url: string): string {
  return url.replace(/\/+$/, '');
}

function configFromEnv(): LlmConfig | null {
  const baseUrl = process.env.LLM_BASE_URL || process.env.Z_AI_BASE_URL;
  const apiKey = process.env.LLM_API_KEY || process.env.Z_AI_API_KEY;
  if (!baseUrl || !apiKey) return null;
  return {
    baseUrl: normalizeBaseUrl(baseUrl),
    apiKey,
    chatId: process.env.LLM_CHAT_ID || process.env.Z_AI_CHAT_ID,
    userId: process.env.LLM_USER_ID || process.env.Z_AI_USER_ID,
    token: process.env.LLM_TOKEN || process.env.Z_AI_TOKEN,
  };
}

/** Check whether LLM credentials are available (file or env). */
export async function isLlmConfigured(): Promise<boolean> {
  try {
    await loadConfig();
    return true;
  } catch {
    return false;
  }
}

export async function getLlmConfigSource(): Promise<'file' | 'env' | null> {
  if (cachedConfig) return cachedConfigSource;
  try {
    await loadConfig();
    return cachedConfigSource;
  } catch {
    return null;
  }
}

async function loadConfig(): Promise<LlmConfig> {
  if (cachedConfig) return cachedConfig;

  const homeDir = os.homedir();
  const configPaths = [
    path.join(process.cwd(), '.z-ai-config'),
    path.join(homeDir, '.z-ai-config'),
    '/etc/.z-ai-config',
  ];

  for (const filePath of configPaths) {
    try {
      const configStr = await fs.readFile(filePath, 'utf-8');
      const config = JSON.parse(configStr);
      if (config.baseUrl && config.apiKey) {
        cachedConfig = {
          baseUrl: normalizeBaseUrl(String(config.baseUrl)),
          apiKey: String(config.apiKey),
          chatId: config.chatId,
          userId: config.userId,
          token: config.token,
        };
        cachedConfigSource = 'file';
        console.log(`[LLM] Config loaded from ${filePath}`);
        return cachedConfig;
      }
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
        console.error(`Error reading config at ${filePath}:`, error);
      }
    }
  }

  const fromEnv = configFromEnv();
  if (fromEnv) {
    cachedConfig = fromEnv;
    cachedConfigSource = 'env';
    console.log('[LLM] Config loaded from environment variables');
    return cachedConfig;
  }

  throw new Error(
    '未找到 LLM 配置。请在项目根目录创建 .z-ai-config（含 baseUrl、apiKey），或在 .env 中设置 LLM_BASE_URL 与 LLM_API_KEY。'
  );
}

function buildHeaders(config: LlmConfig): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${config.apiKey}`,
    'X-Z-AI-From': 'Z',
  };
  if (config.chatId) headers['X-Chat-Id'] = config.chatId;
  if (config.userId) headers['X-User-Id'] = config.userId;
  if (config.token) headers['X-Token'] = config.token;
  return headers;
}

/**
 * Non-streaming chat completion.
 * Supports optional thinking mode.
 */
export async function chatCompletion(
  body: ChatCompletionBody
): Promise<{ thinking: string; answer: string }> {
  const config = await loadConfig();
  const url = `${config.baseUrl}/chat/completions`;
  const headers = buildHeaders(config);

  const requestBody = {
    ...body,
    thinking: body.thinking || { type: 'disabled' },
  };

  const response = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify(requestBody),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`LLM API error ${response.status}: ${errorText}`);
  }

  const data = (await response.json()) as ChatCompletionResponse;
  const msg = data.choices?.[0]?.message || {};
  return {
    thinking: msg.thinking || '',
    answer: msg.content || '',
  };
}

/**
 * Streaming chat completion.
 * Returns an async generator yielding tokens.
 */
export async function* chatCompletionStream(
  body: ChatCompletionBody
): AsyncGenerator<string, void, unknown> {
  const config = await loadConfig();
  const url = `${config.baseUrl}/chat/completions`;
  const headers = buildHeaders(config);

  const requestBody = {
    ...body,
    thinking: body.thinking || { type: 'disabled' },
    stream: true,
  };

  const response = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify(requestBody),
  });

  if (!response.ok || !response.body) {
    const errorText = await response.text().catch(() => '');
    throw new Error(`LLM Stream API error ${response.status}: ${errorText}`);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || !trimmed.startsWith('data: ')) continue;
        const dataStr = trimmed.slice(6);
        if (dataStr === '[DONE]') return;

        try {
          const parsed = JSON.parse(dataStr) as ChatCompletionResponse;
          const content = parsed.choices?.[0]?.delta?.content;
          if (content && typeof content === 'string') {
            yield content;
          }
        } catch {
          // Skip malformed JSON lines
        }
      }
    }
  } finally {
    reader.releaseLock();
  }
}

/**
 * Simple non-streaming chat (no thinking, returns just the answer string).
 */
export async function chatSimple(messages: ChatMessage[]): Promise<string> {
  const result = await chatCompletion({ messages, thinking: { type: 'disabled' } });
  return result.answer || '无法生成回答，请稍后重试。';
}

/**
 * Simple streaming chat (no thinking, yields tokens).
 */
export async function* chatSimpleStream(messages: ChatMessage[]): AsyncGenerator<string, void, unknown> {
  yield* chatCompletionStream({ messages, thinking: { type: 'disabled' } });
}
