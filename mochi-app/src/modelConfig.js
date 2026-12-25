// 모델 매니페스트: 단계가 오르면 더 큰 모델로 진화합니다.
// 시작 모델은 Jin 결정(2026-12-25)으로 Qwen3.5-0.8B Q8_0 (한국어 품질 우선, 약 0.8GB).

export const MODELS = [
  {
    id: 'qwen3.5-0.8b-q8',
    stage: 1,
    label: '아기 두뇌 (Qwen3.5-0.8B)',
    fileName: 'Qwen3.5-0.8B-Q8_0.gguf',
    url: 'https://huggingface.co/axteam/Qwen3.5-0.8B-GGUF/resolve/main/Qwen3.5-0.8B-Q8_0.gguf',
    sizeBytesApprox: 833_591_808,
    // 다운로드 후 실제 파일 해시를 확인해 여기에 고정합니다 (첫 실기기 테스트 때 기록).
    sha256: null,
    license: 'Apache-2.0 (Qwen)',
  },
  // 진화 모델은 실기기 품질 확인 후 URL/해시를 확정합니다.
  // { id: 'qwen3.5-2b-q4', stage: 4, label: '어린이 두뇌 (Qwen3.5-2B)', ... },
  // { id: 'qwen3.5-4b-q4', stage: 5, label: '어른 두뇌 (Qwen3.5-4B)', ... },
];

export const START_MODEL = MODELS[0];
