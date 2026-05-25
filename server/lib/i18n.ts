/**
 * Lightweight i18n system for Nano Search (Server-side)
 * Translation dictionary used in API routes and server-side logic.
 */

export type Locale = 'zh' | 'en';

const STORAGE_KEY_LANG = 'nano-search-lang';

export function getInitialLocale(localeHeader?: string): Locale {
  const h = localeHeader?.toLowerCase();
  if (h?.startsWith('en')) return 'en';
  return 'zh';
}

export function saveLocale(_locale: Locale): void {
  // Server-side: no localStorage, this is a no-op on server
}

// ============================================
// Translation Dictionary
// ============================================

const translations: Record<Locale, Record<string, string>> = {
  zh: {
    // App
    'app.title': '知识库助手',
    'app.subtitle': '基于向量检索的智能问答',
    'app.powered': '本地知识库语义搜索 · 数据仅在本地处理',
    'app.version': 'v2.0',

    // Header
    'header.config': '设置',

    // Sidebar
    'sidebar.title': '知识库',
    'sidebar.ready': '已就绪',
    'sidebar.notReady': '未初始化',
    'sidebar.documents': '篇文档',
    'sidebar.vectors': '条向量',
    'sidebar.init': '初始化知识库',
    'sidebar.initializing': '正在初始化...',
    'sidebar.rebuild': '重建',
    'sidebar.addDoc': '添加文档',
    'sidebar.search': '搜索文档...',
    'sidebar.all': '全部',
    'sidebar.docList': '文档列表',
    'sidebar.noDocs': '暂无文档',
    'sidebar.noMatch': '没有匹配的文档',
    'sidebar.deleteDoc': '删除文档',
    'sidebar.footer': 'Nano Search · BGE Embedding + RAG',

    // Input
    'input.placeholder': '输入您的问题... (Enter 发送)',
    'input.placeholderNotReady': '请先初始化知识库...',
    'input.voice': '语音输入',
    'input.voice.listening': '正在聆听...',
    'input.voice.notSupported': '浏览器不支持语音输入',
    'input.voice.noPermission': '请允许麦克风权限',
    'input.send': '发送',

    // Controls
    'controls.stream': '流式输出',
    'controls.json': 'JSON',
    'controls.stats': '统计',
    'controls.clearChat': '清空会话',
    'controls.exportChat': '导出会话',

    // Search
    'search.searching': '正在搜索...',
    'search.searchingStream': '搜索中...',
    'search.found': '找到 {count} 条结果',
    'search.noResults': '未找到相关结果',
    'search.tryAgain': '试试更换关键词或调整搜索条件',
    'search.streamReceiving': '流式接收中 ({count})',
    'search.score': '相关度',
    'search.received': '接收到检索请求: {query}',
    'search.preparing': '准备检索...',
    'search.searchingNow': '检索中...',
    'search.thinkingStatus': '思考中...',
    'search.generating': '生成回答中...',
    'search.confidence': '置信度',

    // RAG
    'rag.thinking': '思考过程',
    'rag.thinkingProcess': '思考中...',
    'rag.retrieving': '检索中',
    'rag.noResults': '抱歉，我在知识库中没有找到与您问题相关的内容。您可以尝试换个方式提问，或者添加更多相关知识条目。',
    'rag.sources': '引用来源',
    'rag.answer': 'AI 回答',

    // Empty State
    'empty.title': 'Nano Search',
    'empty.description': '欢迎使用本地知识库智能问答系统。初始化知识库后，即可体验基于向量检索的语义搜索与 AI 问答。',
    'empty.descriptionReady': '知识库已就绪！在下方输入您的问题，我将为您提供精准的语义搜索与 AI 问答。',
    'empty.start': '初始化知识库开始体验',

    // Tech Stack
    'tech.embedding': 'BGE Embedding',
    'tech.embeddingDesc': '中文语义向量化',
    'tech.vector': '向量检索',
    'tech.vectorDesc': '余弦相似度搜索',
    'tech.rag': 'RAG',
    'tech.ragDesc': '检索增强生成',

    // Config
    'config.title': '设置',
    'config.language': '语言',
    'config.languageZh': '中文',
    'config.languageEn': 'English',
    'config.theme': '主题',
    'config.themeLight': '浅色',
    'config.themeDark': '深色',
    'config.kb': '知识库',
    'config.rebuild': '重建知识库',
    'config.rebuildDesc': '重新生成所有向量索引',
    'config.rebuilding': '重建中...',
    'config.addDoc': '添加文档',
    'config.stats': '知识库统计',
    'config.categories': '分类管理',
    'config.categoriesDesc': '显示/隐藏侧边栏分类筛选',
    'config.topK': '默认返回数量',
    'config.outputMode': '输出模式',

    // Stats
    'stats.title': '知识库统计',
    'stats.documents': '文档总数',
    'stats.categories': '分类数',
    'stats.tags': '标签数',
    'stats.avgLength': '平均字数',
    'stats.categoryDist': '分类分布',
    'stats.hotTags': '热门标签',
    'stats.totalLength': '总内容长度: {count} 字',

    // Add Document Dialog
    'addDoc.title': '添加知识文档',
    'addDoc.docTitle': '标题',
    'addDoc.docTitlePlaceholder': '文档标题',
    'addDoc.category': '分类',
    'addDoc.categoryPlaceholder': '如：AI、前端',
    'addDoc.tags': '标签',
    'addDoc.tagsPlaceholder': '逗号分隔',
    'addDoc.content': '内容',
    'addDoc.contentPlaceholder': '文档内容...',
    'addDoc.contentNote': '内容将自动进行语义向量化，用于后续检索。',
    'addDoc.adding': '向量化并添加...',
    'addDoc.add': '添加到知识库',
    'addDoc.cancel': '取消',

    // Export
    'export.filename': 'nano-search-chat',
    'export.header': '# 知识库对话记录\n\n导出时间: {time}\n\n---\n\n',
    'export.userRole': '👤 用户',
    'export.botRole': '🤖 助手',
    'export.sources': '引用来源: {sources}',

    // Time
    'time.justNow': '刚刚',
    'time.minutesAgo': '{n} 分钟前',
    'time.hoursAgo': '{n} 小时前',

    // Quick Questions
    'quick.q1': '什么是 RAG？',
    'quick.q2': '向量数据库有哪些？',
    'quick.q3': '适配器模式怎么用？',
    'quick.q4': 'Tailwind CSS 4 有什么新特性？',

    // Init success
    'init.success': '🎉 知识库初始化成功！已加载 **{docs}** 篇文档，**{vectors}** 条向量索引。\n\n您可以向我提问关于 AI、前端开发、数据库、设计模式等主题的问题。我会基于知识库为您提供精准的答案。\n\n💡 试试问我：\n- "什么是 RAG？"\n- "Next.js App Router 有什么特点？"\n- "语义搜索和关键词搜索有什么区别？"',
  },
  en: {
    // App
    'app.title': 'Knowledge Assistant',
    'app.subtitle': 'Intelligent Q&A powered by vector search',
    'app.powered': 'Local knowledge base semantic search · Data processed locally',
    'app.version': 'v2.0',

    // Header
    'header.config': 'Settings',

    // Sidebar
    'sidebar.title': 'Knowledge Base',
    'sidebar.ready': 'Ready',
    'sidebar.notReady': 'Not initialized',
    'sidebar.documents': 'docs',
    'sidebar.vectors': 'vectors',
    'sidebar.init': 'Initialize KB',
    'sidebar.initializing': 'Initializing...',
    'sidebar.rebuild': 'Rebuild',
    'sidebar.addDoc': 'Add Doc',
    'sidebar.search': 'Search docs...',
    'sidebar.all': 'All',
    'sidebar.docList': 'Documents',
    'sidebar.noDocs': 'No documents',
    'sidebar.noMatch': 'No matching documents',
    'sidebar.deleteDoc': 'Delete document',
    'sidebar.footer': 'Nano Search · BGE Embedding + RAG',

    // Input
    'input.placeholder': 'Ask a question... (Enter to send)',
    'input.placeholderNotReady': 'Please initialize the knowledge base first...',
    'input.voice': 'Voice input',
    'input.voice.listening': 'Listening...',
    'input.voice.notSupported': 'Voice input not supported',
    'input.voice.noPermission': 'Please allow microphone access',
    'input.send': 'Send',

    // Controls
    'controls.stream': 'Stream',
    'controls.json': 'JSON',
    'controls.stats': 'Stats',
    'controls.clearChat': 'Clear',
    'controls.exportChat': 'Export',

    // Search
    'search.searching': 'Searching...',
    'search.searchingStream': 'Searching...',
    'search.found': 'Found {count} results',
    'search.noResults': 'No results found',
    'search.tryAgain': 'Try different keywords or adjust search conditions',
    'search.streamReceiving': 'Streaming ({count})',
    'search.score': 'Relevance',
    'search.received': 'Search request: {query}',
    'search.preparing': 'Preparing search...',
    'search.searchingNow': 'Searching...',
    'search.thinkingStatus': 'Thinking...',
    'search.generating': 'Generating answer...',
    'search.confidence': 'Confidence',

    // RAG
    'rag.thinking': 'Thinking',
    'rag.thinkingProcess': 'Thinking...',
    'rag.retrieving': 'Retrieving',
    'rag.noResults': 'Sorry, I couldn\'t find relevant content in the knowledge base. Please try rephrasing your question or adding more knowledge entries.',
    'rag.sources': 'Sources',
    'rag.answer': 'AI Answer',

    // Empty State
    'empty.title': 'Nano Search',
    'empty.description': 'Welcome to the local knowledge base Q&A system. Initialize the knowledge base to experience semantic search and AI-powered Q&A.',
    'empty.descriptionReady': 'Knowledge base is ready! Enter your question below for precise semantic search and AI-powered answers.',
    'empty.start': 'Initialize Knowledge Base',

    // Tech Stack
    'tech.embedding': 'BGE Embedding',
    'tech.embeddingDesc': 'Chinese semantic vectors',
    'tech.vector': 'Vector Search',
    'tech.vectorDesc': 'Cosine similarity',
    'tech.rag': 'RAG',
    'tech.ragDesc': 'Retrieval-augmented generation',

    // Config
    'config.title': 'Settings',
    'config.language': 'Language',
    'config.languageZh': '中文',
    'config.languageEn': 'English',
    'config.theme': 'Theme',
    'config.themeLight': 'Light',
    'config.themeDark': 'Dark',
    'config.kb': 'Knowledge Base',
    'config.rebuild': 'Rebuild KB',
    'config.rebuildDesc': 'Regenerate all vector indices',
    'config.rebuilding': 'Rebuilding...',
    'config.addDoc': 'Add Document',
    'config.stats': 'Statistics',
    'config.categories': 'Categories',
    'config.categoriesDesc': 'Show/hide sidebar category filters',
    'config.topK': 'Default result count',
    'config.outputMode': 'Output mode',

    // Stats
    'stats.title': 'Knowledge Base Statistics',
    'stats.documents': 'Documents',
    'stats.categories': 'Categories',
    'stats.tags': 'Tags',
    'stats.avgLength': 'Avg. length',
    'stats.categoryDist': 'Category Distribution',
    'stats.hotTags': 'Popular Tags',
    'stats.totalLength': 'Total content length: {count} chars',

    // Add Document Dialog
    'addDoc.title': 'Add Knowledge Document',
    'addDoc.docTitle': 'Title',
    'addDoc.docTitlePlaceholder': 'Document title',
    'addDoc.category': 'Category',
    'addDoc.categoryPlaceholder': 'e.g. AI, Frontend',
    'addDoc.tags': 'Tags',
    'addDoc.tagsPlaceholder': 'Comma-separated',
    'addDoc.content': 'Content',
    'addDoc.contentPlaceholder': 'Document content...',
    'addDoc.contentNote': 'Content will be automatically vectorized for semantic search.',
    'addDoc.adding': 'Vectorizing & adding...',
    'addDoc.add': 'Add to KB',
    'addDoc.cancel': 'Cancel',

    // Export
    'export.filename': 'nano-search-chat',
    'export.header': '# Knowledge Base Chat History\n\nExported: {time}\n\n---\n\n',
    'export.userRole': '👤 User',
    'export.botRole': '🤖 Assistant',
    'export.sources': 'Sources: {sources}',

    // Time
    'time.justNow': 'Just now',
    'time.minutesAgo': '{n} min ago',
    'time.hoursAgo': '{n} hours ago',

    // Quick Questions
    'quick.q1': 'What is RAG?',
    'quick.q2': 'What are vector databases?',
    'quick.q3': 'How to use the Adapter pattern?',
    'quick.q4': 'What\'s new in Tailwind CSS 4?',

    // Init success
    'init.success': '🎉 Knowledge base initialized! Loaded **{docs}** documents, **{vectors}** vector indices.\n\nAsk me about AI, frontend development, databases, design patterns, and more. I\'ll provide precise answers based on the knowledge base.\n\n💡 Try asking:\n- "What is RAG?"\n- "What are the features of Next.js App Router?"\n- "What\'s the difference between semantic and keyword search?"',
  },
};

/**
 * Simple translation function with template interpolation
 * @example t('search.found', 'zh', { count: 3 }) → "找到 3 条结果"
 */
export function t(key: string, locale: Locale, vars?: Record<string, string | number>): string {
  let text = translations[locale]?.[key] ?? translations['zh']?.[key] ?? key;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      text = text.replace(`{${k}}`, String(v));
    }
  }
  return text;
}
