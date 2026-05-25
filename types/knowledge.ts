export interface KnowledgeDocument {
  id: string;
  title: string;
  content: string;
  category: string;
  tags: string[];
  embedding?: number[];
  createdAt: string;
  updatedAt: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: string;
  sources?: SearchResult[];
  thinking?: string;
  searchResults?: SearchResult[];
  searchStatus?: string;
  isStreaming?: boolean;
}

export interface SearchResult {
  id: string;
  title: string;
  content: string;
  score: number;
  category: string;
  similarity?: number;
}

export interface SearchQuery {
  query: string;
  topK?: number;
  category?: string;
}

export interface ChatRequest {
  message: string;
  history?: { role: string; content: string }[];
}

export interface AddDocumentRequest {
  title: string;
  content: string;
  category?: string;
  tags?: string[];
}

export interface KbInitResponse {
  success: boolean;
  documentCount: number;
  vectorCount: number;
  message: string;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
}

export interface KbStatus {
  initialized: boolean;
  docCount: number;
  vectorCount: number;
  modelLoaded: boolean;
  dbBackend?: 'lowdb' | 'mongodb' | 'sqlite';
  vectorStore?: 'ondemand' | 'lancedb';
  embedding?: {
    modelId: string;
    modelPath: string;
    dim: number | null;
  };
  llmConfigured?: boolean;
}

export interface KbStats {
  totalDocuments: number;
  totalVectors: number;
  categories: { name: string; count: number }[];
  tags: { name: string; count: number }[];
}
