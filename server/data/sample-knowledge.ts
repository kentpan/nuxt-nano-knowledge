import type { KnowledgeDocument } from '~/types/knowledge';

/**
 * Sample knowledge base data for demonstration.
 * Covers topics in AI, programming, and general technology.
 */
export const SAMPLE_KNOWLEDGE: Omit<KnowledgeDocument, 'id' | 'createdAt' | 'updatedAt'>[] = [
  {
    title: '什么是 RAG（检索增强生成）？',
    content: 'RAG（Retrieval-Augmented Generation，检索增强生成）是一种将信息检索与大语言模型（LLM）相结合的技术。它通过从外部知识库中检索相关信息，然后将这些信息作为上下文提供给 LLM，从而生成更准确、更可靠的回答。RAG 的核心优势包括：1）减少幻觉：模型基于真实文档回答，而不是仅凭训练数据生成；2）知识可更新：无需重新训练模型，只需更新知识库；3）可追溯性：可以明确指出信息来源。典型的 RAG 流程包括：用户提问 → 向量化查询 → 检索相似文档 → 构建提示词 → LLM 生成回答。',
    category: 'AI',
    tags: ['RAG', 'LLM', 'AI', '检索', '生成'],
  },
  {
    title: '向量数据库简介',
    content: '向量数据库是专门用于存储和检索高维向量数据的数据库系统。在 AI 和机器学习领域，文本、图像、音频等数据可以被转换为向量表示（embedding），向量数据库通过计算向量之间的相似度（如余弦相似度、欧氏距离）来实现高效的语义搜索。常见的向量数据库包括：Milvus、Pinecone、Weaviate、Qdrant、Chroma 和 LanceDB。LanceDB 是一个轻量级的本地向量数据库，基于 Lance 列式格式，支持 ANN（近似最近邻）搜索，非常适合嵌入到应用程序中进行本地推理，无需外部服务依赖。',
    category: '数据库',
    tags: ['向量数据库', 'embedding', 'LanceDB', '语义搜索'],
  },
  {
    title: 'BGE Embedding 模型',
    content: 'BGE（BAAI General Embedding）是北京智源人工智能研究院（BAAI）开发的一系列高质量文本嵌入模型。其中 bge-small-zh-v1.5 是专门针对中文场景优化的轻量级模型，具有以下特点：1）维度：384维，体积小（约70MB量化后），推理速度快；2）语言支持：中英双语，在中文任务上表现优异；3）使用方式：支持 ONNX 格式，可通过 Transformers.js 在浏览器或 Node.js 环境中运行；4）性能：在多个中文基准测试中达到 SOTA 水平。该模型适合用于文档检索、语义搜索、文本分类、聚类等 NLP 下游任务。',
    category: 'AI',
    tags: ['BGE', 'Embedding', 'BAAI', '模型', '中文'],
  },
  {
    title: 'Next.js App Router 介绍',
    content: 'Next.js 14+ 引入的 App Router 是一种新的路由方式，基于 React Server Components 和文件系统路由。核心概念包括：1）app 目录：取代 pages 目录，使用 app/ 作为路由根目录；2）layout.tsx：定义共享布局，支持嵌套布局；3）page.tsx：定义路由页面；4）loading.tsx：自动处理加载状态；5）error.tsx：错误处理页面；6）Server Components：默认为服务端组件，减少客户端 JS 体积；7）Server Actions：直接从组件调用服务端函数。App Router 还支持流式渲染、并行路由和拦截路由等高级特性。',
    category: '前端',
    tags: ['Next.js', 'React', 'App Router', 'SSR'],
  },
  {
    title: '适配器模式（Adapter Pattern）',
    content: '适配器模式是一种结构型设计模式，它允许不兼容的接口之间进行协作。就像现实生活中的电源适配器一样，软件适配器充当两个不同接口之间的桥梁。在数据库应用中，适配器模式常用于：1）抽象数据访问层，使业务逻辑不依赖特定的数据库实现；2）支持多种数据库后端的切换，如从 MongoDB 切换到 PostgreSQL；3）简化单元测试，可以轻松替换为内存数据库。典型的适配器接口包括：connect()、disconnect()、find()、insert()、update()、delete() 等方法。通过依赖注入，可以在运行时切换不同的数据库适配器实现。',
    category: '设计模式',
    tags: ['设计模式', '适配器模式', '数据库', '架构'],
  },
  {
    title: 'Tailwind CSS 4 新特性',
    content: 'Tailwind CSS 4 是一次重大版本更新，带来了许多改进：1）性能提升：使用 Rust 编写的全新引擎，构建速度提升约 10 倍；2）原生 CSS 变量：所有设计 token 直接映射为 CSS 自定义属性；3）自动内容检测：自动扫描项目文件查找使用的类名；4）新的配置方式：使用 CSS @theme 指令替代 JavaScript 配置文件；5）3D 变换支持：新增 perspective、rotate-3d 等 3D 工具类；6）容器查询：原生支持 @container 查询；7）改进的颜色系统：更好的 oklch 颜色空间支持。升级时需要注意一些破坏性变更，如类名冲突处理方式的改变。',
    category: '前端',
    tags: ['Tailwind CSS', 'CSS', '前端', '样式'],
  },
  {
    title: 'lowdb 轻量级数据库',
    content: 'lowdb 是一个用于 Node.js 的小型本地 JSON 数据库，非常适合原型开发和小型项目。主要特点：1）零依赖：无需安装外部数据库服务；2）JSON 存储：数据以 JSON 文件形式存储在本地文件系统中；3）TypeScript 友好：完整的类型定义支持；4）API 简洁：提供类似 Lodash 的链式 API 进行数据操作；5）同步/异步：v7 版本全面采用异步 API。基本用法：import { JSONFilePreset } from "lowdb/node"；const db = await JSONFilePreset("db.json", { users: [] })；db.data.users.push({ name: "Alice" })；await db.write()。适合用作 MongoDB 的模拟后端进行开发。',
    category: '数据库',
    tags: ['lowdb', 'JSON', 'Node.js', '数据库'],
  },
  {
    title: 'TypeScript 5 新特性概览',
    content: 'TypeScript 5.0+ 带来了多项重要更新：1）装饰器（Decorators）：正式支持 ECMAScript 装饰器标准；2）const 类型参数：允许为泛型类型参数添加 const 修饰符，获得更精确的字面量类型推断；3）枚举改进：支持所有枚举成员作为联合类型成员；4）--moduleResolution bundler：新的模块解析策略，适配现代打包工具；5）@satisfices 操作符：检查类型是否满足某个接口，而不改变推断类型；6）JSDoc 类型支持增强：在 JS 文件中支持更丰富的类型注解。TypeScript 5 持续优化性能，编译速度相比 4.x 有显著提升。',
    category: '编程语言',
    tags: ['TypeScript', 'JavaScript', '类型系统', '编程'],
  },
  {
    title: '微信聊天界面设计原则',
    content: '微信风格的聊天界面（WeChat-style Chat UI）是一种经典的移动端即时通讯界面设计模式。核心设计原则包括：1）消息气泡：用户消息靠右显示（绿色/蓝色），对方消息靠左显示（白色/灰色）；2）时间戳：在消息流中自然显示时间分隔，如"上午 9:30"；3）底部输入框：输入区域固定在页面底部，包含文本输入、表情、附件等功能按钮；4）消息列表：消息按时间顺序排列，从上到下，新消息在底部；5）头像：每条消息旁边显示发送者头像；6）自动滚动：新消息自动滚动到底部，用户手动上翻时暂停自动滚动；7）状态指示：显示发送中、已发送、已读等状态。这种设计模式直观易用，被广泛应用于各种聊天应用中。',
    category: 'UI设计',
    tags: ['微信', '聊天界面', 'UI', '设计模式', '移动端'],
  },
  {
    title: '语义搜索 vs 关键词搜索',
    content: '语义搜索和关键词搜索是两种不同的信息检索方法。关键词搜索（如传统的 SQL LIKE 查询）基于字面匹配，用户输入的关键词必须在文档中存在。优点是精确可控，缺点是无法理解同义词、上下文和用户意图。语义搜索基于向量嵌入（embedding），将文本转换为高维向量，通过计算向量距离来衡量语义相似度。优点包括：1）理解同义词（如"手机"和"电话"被认为是相关的）；2）理解上下文（如"苹果"在不同上下文中含义不同）；3）跨语言搜索（多语言模型的向量空间可以对齐）；4）容错性（拼写错误的影响较小）。缺点是需要额外的嵌入模型和向量数据库。现代搜索系统通常结合两种方法，先用语义搜索召回候选，再用关键词过滤精排。',
    category: '搜索技术',
    tags: ['语义搜索', '向量搜索', 'embedding', 'NLP'],
  },
];
