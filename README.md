# Nano RAG knowledge — 本地化个人知识库

全栈 Nuxt 4 应用：文档库可插拔（**LowDB / SQLite / MongoDB**），向量默认 **按请求从文档库读 embedding 实时检索**（无内存缓存），可选 **LanceDB** 磁盘 ANN；嵌入来自本地 **`ai-models`**。

## 架构

| 层 | 默认 | 可选 |
|----|------|------|
| 文档库 | LowDB JSON | `KB_DB=sqlite` / `mongodb` |
| 向量检索 | `ondemand`（请求时读 DB，不落内存） | `KB_VECTOR_STORE=lancedb` |
| 嵌入 | `bge-small-zh-v1.5` @ `../ai-models` | — |
| LLM | `.env` 或 `.z-ai-config` | OpenAI 兼容网关 |

## 快速开始

### 1. 依赖

```bash
cd nuxt-nano-knowledge
pnpm install
```

需自行下载模型到本地模型目录, 如果需要后续再添加到仓库（`onnx/model_quantized.onnx` 24MB）：

```
../ai-models/bge-small-zh-v1.5/
  ├── config.json
  ├── tokenizer.json
  ├── tokenizer_config.json
  └── onnx/model_quantized.onnx
```

### 2. 配置

```bash
cp .env.example .env
# 使用（自建本地freeapi）：在 .env 中设置
#   LLM_BASE_URL=http://localhost:5173/v1
#   LLM_API_KEY=freellmapi-xxx
```

### 3. 启动

```bash
pnpm dev
# http://localhost:3002
```

默认启动仅连接文档库；**不会**把向量预加载到内存。仅当 `KB_VECTOR_STORE=lancedb` 时才会同步到 LanceDB 目录。

### 4. 初始化知识库

在 UI 中点击「初始化知识库」，或：

```bash
curl -X POST http://localhost:3002/api/kb/init
```

## 环境变量

见 [`.env.example`](.env.example)。

| 变量 | 默认 | 说明 |
|------|------|------|
| `KB_DB` | `lowdb` | `lowdb` / `sqlite` / `mongodb` |
| `KB_VECTOR_STORE` | `ondemand` | `ondemand`（低内存）或 `lancedb` |
| `KB_SQLITE_PATH` | `./server/data/knowledge.db` | SQLite 文件路径 |
| `KB_MONGODB_URI` | `mongodb://127.0.0.1:27017/nano_kb` | MongoDB 5.x 连接串 |
| `KB_EMBEDDING_MODEL_PATH` | `../ai-models` | 本地模型根目录 |

## API 概览

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/kb/init` | 状态（文档数、向量数、模型、存储类型） |
| POST | `/api/kb/init` | 写入示例文档并建索引 |
| POST | `/api/kb/sync` | LowDB → LanceDB 向量同步 |
| GET | `/api/kb/documents` | 文档列表 |
| POST | `/api/kb/documents` | 新增文档 + 向量 |
| POST | `/api/kb/ask/stream` | RAG 流式问答 |

## 生产使用建议

1. **备份**：定期备份 `server/data/lowdb-knowledge.json` 与 `server/data/lancedb/`  
2. **LLM**：使用稳定本地网关（如 FreeLLMAPI），保证 `.z-ai-config` 可访问  
3. **模型**：保持 `KB_ALLOW_REMOTE_MODELS=false`，避免外网依赖  
4. **规模**：文档上千条后 LanceDB 会自动尝试创建向量索引（≥50 条时）  
5. **进程**：单实例运行（LowDB 文件锁不适合多进程写）

## 脚本

```bash
pnpm dev          # 开发 (端口 3002)
pnpm build        # 构建
pnpm start        # 预览生产构建
```
