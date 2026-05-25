import type { ChatMessage } from '~/types/knowledge';
import { v4 as uuidv4 } from 'uuid';

const STORAGE_KEY = 'nano-search-chat-history';

function loadHistory(): ChatMessage[] {
  if (import.meta.client) {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch { /* ignore */ }
  }
  return [];
}

function saveHistory(messages: ChatMessage[]) {
  if (import.meta.client) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
    } catch { /* ignore */ }
  }
}

export function useChatHistory() {
  const messages = ref<ChatMessage[]>(loadHistory());

  function addMessage(role: 'user' | 'assistant' | 'system', content: string, sources?: any[]): ChatMessage {
    const msg: ChatMessage = {
      id: uuidv4(),
      role,
      content,
      timestamp: new Date().toISOString(),
      sources,
      thinking: '',
      searchResults: [],
      isStreaming: false,
    };
    messages.value.push(msg);
    saveHistory(messages.value);
    return msg;
  }

  function updateMessage(id: string, updates: Partial<ChatMessage>) {
    const idx = messages.value.findIndex((m) => m.id === id);
    if (idx !== -1) {
      const msg = messages.value[idx];
      messages.value[idx] = { ...msg, ...updates } as ChatMessage;
      saveHistory(messages.value);
    }
  }

  function appendToMessage(id: string, token: string) {
    const idx = messages.value.findIndex((m) => m.id === id);
    if (idx !== -1) {
      const msg = messages.value[idx];
      if (msg) {
        messages.value.splice(idx, 1, { ...msg, content: msg.content + token });
      }
      // Don't save on every token for performance
    }
  }

  function finishMessage(id: string) {
    const idx = messages.value.findIndex((m) => m.id === id);
    if (idx !== -1) {
      const msg = messages.value[idx];
      if (msg) {
        msg.isStreaming = false;
      }
      saveHistory(messages.value);
    }
  }

  function clearHistory() {
    messages.value = [];
    saveHistory([]);
  }

  function exportAsMarkdown(locale: string = 'zh'): string {
    const isEn = locale === 'en';
    let md = isEn
      ? `# Knowledge Base Chat History\n\n`
      : `# 知识库对话记录\n\n`;
    md += `> ${isEn ? 'Exported' : '导出时间'}：${new Date().toLocaleString()}\n\n---\n\n`;

    for (const msg of messages.value) {
      if (msg.role === 'user') {
        md += `### ${isEn ? '👤 User' : '👤 用户'}\n\n${msg.content}\n\n`;
      } else if (msg.role === 'assistant') {
        md += `### ${isEn ? '🤖 Assistant' : '🤖 助手'}\n\n${msg.content}\n\n`;
        if (msg.thinking) {
          md += `> **${isEn ? 'Thinking' : '思考过程'}：** ${msg.thinking}\n\n`;
        }
        if (msg.sources && msg.sources.length > 0) {
          md += `**${isEn ? 'Sources' : '引用来源'}：**\n`;
          for (const s of msg.sources) {
            md += `- [${s.title}] (${isEn ? 'relevance' : '相关度'}: ${Math.round(s.score * 100)}%)\n`;
          }
          md += '\n';
        }
        md += '---\n\n';
      }
    }

    return md;
  }

  return {
    messages,
    addMessage,
    updateMessage,
    appendToMessage,
    finishMessage,
    clearHistory,
    exportAsMarkdown,
  };
}
