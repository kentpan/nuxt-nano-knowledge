export default defineNuxtConfig({
  compatibilityDate: '2025-05-15',
  compatibilityVersion: 4,
  devtools: { enabled: false },
  modules: ['@nuxt/icon'],
  css: ['~/assets/css/main.css'],
  postcss: {
    plugins: {
      '@tailwindcss/postcss': {},
    },
  },
  vite: {
    server: {
      allowedHosts: true,
    },
  },
  nitro: {
    // LanceDB uses native NAPI bindings — keep as Node externals
    externals: {
      inline: ['@xenova/transformers'],
    },
  },
  runtimeConfig: {
    kbDb: process.env.KB_DB || 'lowdb',
    kbVectorStore: process.env.KB_VECTOR_STORE || 'ondemand',
    kbLanceDbPath: process.env.KB_LANCE_DB_PATH || './server/data/lancedb',
    kbLowdbPath: process.env.KB_LOWDB_PATH || './server/data/lowdb-knowledge.json',
    kbEmbeddingModelPath: process.env.KB_EMBEDDING_MODEL_PATH || '../ai-models',
    kbEmbeddingModelId: process.env.KB_EMBEDDING_MODEL_ID || 'bge-small-zh-v1.5',
    kbAllowRemoteModels: process.env.KB_ALLOW_REMOTE_MODELS === 'true',
    public: {
      appName: 'Nano Search',
    },
  },
});
