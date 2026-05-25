import type { KbStatus, KbStats, KnowledgeDocument, SearchResult, KbInitResponse } from '~/types/knowledge';

export function useKbApi() {
  const BASE = '/api';

  async function getKbStatus(): Promise<KbStatus> {
    const res = await $fetch<{ success: boolean; data: KbStatus }>(`${BASE}/kb/init`);
    if (!res.success) throw new Error('Failed to get KB status');
    return res.data;
  }

  async function initKb(): Promise<KbInitResponse> {
    const res = await $fetch<{ success: boolean; data: KbInitResponse; error?: string }>(`${BASE}/kb/init`, { method: 'POST' });
    if (!res.success) throw new Error(res.error || 'Failed to initialize KB');
    return res.data;
  }

  async function getDocuments(): Promise<Omit<KnowledgeDocument, 'embedding'>[]> {
    const res = await $fetch<{ success: boolean; data: Omit<KnowledgeDocument, 'embedding'>[] }>(`${BASE}/kb/documents`);
    if (!res.success) throw new Error('Failed to get documents');
    return res.data;
  }

  async function addDocument(doc: { title: string; content: string; category?: string; tags?: string[] }): Promise<{ id: string; title: string; category: string }> {
    const res = await $fetch<{ success: boolean; data: { id: string; title: string; category: string }; error?: string }>(`${BASE}/kb/documents`, {
      method: 'POST',
      body: doc,
    });
    if (!res.success) throw new Error(res.error || 'Failed to add document');
    return res.data;
  }

  async function deleteDocument(id: string): Promise<boolean> {
    const res = await $fetch<{ success: boolean }>(`${BASE}/kb/documents?id=${id}`, { method: 'DELETE' });
    return res.success;
  }

  async function getStats(): Promise<KbStats> {
    const res = await $fetch<{ success: boolean; data: KbStats }>(`${BASE}/kb/stats`);
    if (!res.success) throw new Error('Failed to get stats');
    return res.data;
  }

  async function search(query: string, topK?: number, category?: string): Promise<SearchResult[]> {
    const res = await $fetch<{ success: boolean; data: SearchResult[]; error?: string }>(`${BASE}/search`, {
      method: 'POST',
      body: { query, topK, category },
    });
    if (!res.success) throw new Error(res.error || 'Search failed');
    return res.data;
  }

  // ============================================
  // Legacy chat stream (backward compatible)
  // ============================================

  async function chatStream(
    message: string,
    history: { role: string; content: string }[],
    onSources: (sources: SearchResult[]) => void,
    onToken: (token: string) => void,
    onDone: () => void,
    onError: (error: string) => void,
  ): Promise<void> {
    const response = await fetch(`${BASE}/chat/stream`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message, history }),
    });

    if (!response.ok) {
      throw new Error(`Stream request failed: ${response.status}`);
    }

    const reader = response.body?.getReader();
    if (!reader) throw new Error('No readable stream');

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
          if (line.startsWith('data: ')) {
            try {
              const data = JSON.parse(line.slice(6));
              const chunk = typeof data === 'string' ? JSON.parse(data) : data;

              switch (chunk.type) {
                case 'sources':
                  onSources(chunk.data as SearchResult[]);
                  break;
                case 'token':
                  onToken(chunk.data as string);
                  break;
                case 'done':
                  onDone();
                  break;
                case 'error':
                  onError(chunk.data as string);
                  break;
              }
            } catch {
              // Ignore parse errors for incomplete chunks
            }
          }
        }
      }
    } finally {
      reader.releaseLock();
    }
  }

  // ============================================
  // New unified ask stream (with thinking + search results)
  // ============================================

  async function askUnifiedStream(
    query: string,
    history: { role: string; content: string }[],
    callbacks: {
      onSearchResults?: (results: SearchResult[]) => void;
      onSources?: (sources: SearchResult[]) => void;
      onStatus?: (status: string) => void;
      onThinking?: (thinking: string) => void;
      onToken?: (token: string) => void;
      onDone?: () => void;
      onError?: (error: string) => void;
    },
    topK?: number,
    category?: string,
  ): Promise<void> {
    const response = await fetch(`${BASE}/kb/ask/stream`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query, history, topK, category }),
    });

    if (!response.ok) {
      throw new Error(`Stream request failed: ${response.status}`);
    }

    const reader = response.body?.getReader();
    if (!reader) throw new Error('No readable stream');

    const decoder = new TextDecoder();
    let buffer = '';
    let fullThinking = '';

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          const data = line.slice(6).trim();
          if (data === '[DONE]') continue;

          try {
            const parsed = JSON.parse(data);

            switch (parsed.type) {
              case 'status':
                callbacks.onStatus?.(parsed.data as string);
                break;
              case 'search_results':
                callbacks.onSearchResults?.(parsed.data as SearchResult[]);
                break;
              case 'sources':
                // Citation sources - emitted after content is complete
                callbacks.onSources?.(parsed.data as SearchResult[]);
                break;
              case 'thinking':
                fullThinking += parsed.data;
                callbacks.onThinking?.(fullThinking);
                break;
              case 'token':
                callbacks.onToken?.(parsed.data as string);
                break;
              case 'done':
                callbacks.onDone?.();
                break;
              case 'error':
                callbacks.onError?.(parsed.data as string);
                break;
            }
          } catch {
            // Ignore parse errors
          }
        }
      }
      // Stream ended naturally - ensure done is called
      callbacks.onDone?.();
    } catch (err) {
      callbacks.onError?.((err as Error).message || 'Stream connection failed');
    } finally {
      reader.releaseLock();
    }
  }

  // ============================================
  // New unified ask JSON (one-shot, no thinking)
  // ============================================

  async function askUnified(
    query: string,
    history: { role: string; content: string }[],
    topK?: number,
    category?: string,
  ): Promise<{
    answer: string;
    sources: SearchResult[];
    searchResults: SearchResult[];
  }> {
    const res = await $fetch<{
      success: boolean;
      data: {
        answer: string;
        sources: SearchResult[];
        searchResults: SearchResult[];
      };
      error?: string;
    }>(`${BASE}/kb/ask`, {
      method: 'POST',
      body: { query, history, topK, category },
    });

    if (!res.success) throw new Error(res.error || 'Ask failed');
    return res.data;
  }

  return {
    getKbStatus,
    initKb,
    getDocuments,
    addDocument,
    deleteDocument,
    getStats,
    search,
    chatStream,
    askUnifiedStream,
    askUnified,
  };
}
