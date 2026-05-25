// Force WASM backend to avoid native ONNX binding issues
process.env.TRANSFORMERS_DISABLE_NATIVE = '1';

import path from 'node:path';
import { env, pipeline, type PipelineType } from '@xenova/transformers';
import { getKbConfig } from '../config/kb';

let embeddingPipeline: Awaited<ReturnType<typeof pipeline>> | null = null;
let loadingPromise: Promise<Awaited<ReturnType<typeof pipeline>>> | null = null;
let envConfigured = false;

let embeddingDim: number | null = null;

function configureEmbeddingEnv(): void {
  if (envConfigured) return;
  const config = getKbConfig();
  const modelPath = path.resolve(config.embeddingModelPath);

  env.localModelPath = modelPath.endsWith(path.sep) ? modelPath : `${modelPath}${path.sep}`;
  env.allowRemoteModels = config.allowRemoteModels;
  env.allowLocalModels = true;

  if (!config.allowRemoteModels) {
    console.log(`[Embedding] Local-only mode: ${modelPath}`);
  }
  envConfigured = true;
}

export async function getEmbeddingPipeline() {
  if (embeddingPipeline) return embeddingPipeline;
  if (loadingPromise) return loadingPromise;

  configureEmbeddingEnv();
  const config = getKbConfig();
  const modelId = config.embeddingModelId;

  loadingPromise = (async () => {
    console.log(`[Embedding] Loading model: ${modelId} from ${config.embeddingModelPath}`);
    const start = Date.now();
    embeddingPipeline = await pipeline('feature-extraction' as PipelineType, modelId, {
      quantized: true,
      progress_callback: (progress: { status: string; progress?: number; name?: string }) => {
        if (progress.status === 'progress' && progress.progress !== undefined) {
          const pct = Math.round(progress.progress);
          if (pct % 20 === 0) {
            console.log(`[Embedding] ${progress.name || 'model'}: ${pct}%`);
          }
        }
      },
    });
    console.log(`[Embedding] Model loaded in ${((Date.now() - start) / 1000).toFixed(1)}s`);
    return embeddingPipeline;
  })();

  return loadingPromise;
}

export async function embedText(text: string): Promise<Float32Array> {
  const pipe = await getEmbeddingPipeline();
  const output = await pipe(text, { pooling: 'mean', normalize: true });
  return output.data as Float32Array;
}

export async function embedTexts(texts: string[]): Promise<Float32Array[]> {
  const pipe = await getEmbeddingPipeline();
  const results: Float32Array[] = [];
  const BATCH_SIZE = 8;
  for (let i = 0; i < texts.length; i += BATCH_SIZE) {
    const batch = texts.slice(i, i + BATCH_SIZE);
    const outputs = await Promise.all(
      batch.map((text) => pipe(text, { pooling: 'mean', normalize: true }))
    );
    results.push(...outputs.map((o) => o.data as Float32Array));
  }
  return results;
}

export function isModelLoaded(): boolean {
  return embeddingPipeline !== null;
}

/** Resolve vector dimension from the loaded model (local bge-small-zh-v1.5 = 512). */
export async function getEmbeddingDim(): Promise<number> {
  if (embeddingDim !== null) return embeddingDim;
  const probe = await embedText('dimension probe');
  embeddingDim = probe.length;
  console.log(`[Embedding] Vector dimension: ${embeddingDim}`);
  return embeddingDim;
}

export function getEmbeddingModelInfo(): { modelId: string; modelPath: string; dim: number | null } {
  const config = getKbConfig();
  return {
    modelId: config.embeddingModelId,
    modelPath: config.embeddingModelPath,
    dim: embeddingDim,
  };
}
