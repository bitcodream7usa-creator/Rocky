// LLM 실행: llama.rn으로 폰 안에서 GGUF 모델을 돌립니다.
// 타임아웃/실패 시 null을 돌려주고 호출 쪽이 폴백 문장을 씁니다.

import { initLlama } from 'llama.rn';
import { cleanReply } from './growthEngine';

const STOP_WORDS = ['<|im_end|>', '<|endoftext|>', '</s>', '<|end|>', '<|eot_id|>'];
const REPLY_TIMEOUT_MS = 20000;

let context = null;
let loadedModelId = null;

export async function loadModel(model, path) {
  if (context && loadedModelId === model.id) return context;
  await unloadModel();
  context = await initLlama({
    model: path.startsWith('file://') ? path : `file://${path}`,
    use_mlock: true,
    n_ctx: 2048,
    n_gpu_layers: 99, // iOS Metal / Android OpenCL, 안 되면 CPU 폴백
  });
  loadedModelId = model.id;
  return context;
}

export async function unloadModel() {
  if (context) {
    try { await context.release(); } catch { /* 이미 해제됨 */ }
  }
  context = null;
  loadedModelId = null;
}

export function isModelLoaded() {
  return !!context;
}

export async function generateReply({ messages, stage, onToken }) {
  if (!context) return null;
  const completion = context.completion(
    {
      messages,
      n_predict: stage.maxTokens,
      temperature: 0.8,
      top_p: 0.95,
      top_k: 40,
      stop: STOP_WORDS,
      // 아기 고양이는 생각 모드 없이 바로 답합니다.
      chat_template_kwargs: { enable_thinking: false },
    },
    (data) => { if (onToken && data?.token) onToken(data.token); },
  );
  const timeout = new Promise((resolve) => setTimeout(() => resolve(null), REPLY_TIMEOUT_MS));
  const result = await Promise.race([completion, timeout]);
  if (!result) return null;
  return cleanReply(result.text, stage);
}
