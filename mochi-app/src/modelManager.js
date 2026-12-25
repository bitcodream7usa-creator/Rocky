// 모델 매니저: 첫 실행 때 모델을 내려받고, 있으면 경로를 돌려줍니다.
// 실패하면 null을 돌려주고 앱은 규칙 기반 폴백으로 동작합니다 (조용한 실패 금지: 상태로 표시).

import * as FileSystem from 'expo-file-system';

const MODEL_DIR = `${FileSystem.documentDirectory}models/`;

export function modelPath(model) {
  return `${MODEL_DIR}${model.fileName}`;
}

export async function isModelInstalled(model) {
  const info = await FileSystem.getInfoAsync(modelPath(model));
  // 절반만 받은 파일은 설치된 것으로 보지 않습니다.
  return info.exists && info.size > model.sizeBytesApprox * 0.9;
}

export async function downloadModel(model, onProgress) {
  await FileSystem.makeDirectoryAsync(MODEL_DIR, { intermediates: true }).catch(() => {});
  const target = modelPath(model);
  const tmp = `${target}.part`;
  const task = FileSystem.createDownloadResumable(
    model.url,
    tmp,
    {},
    (p) => {
      if (onProgress && p.totalBytesExpectedToWrite > 0) {
        onProgress(p.totalBytesWritten / p.totalBytesExpectedToWrite);
      }
    },
  );
  const result = await task.downloadAsync();
  if (!result || result.status !== 200) {
    await FileSystem.deleteAsync(tmp, { idempotent: true }).catch(() => {});
    throw new Error(`모델 다운로드 실패 (status ${result?.status ?? 'unknown'})`);
  }
  const info = await FileSystem.getInfoAsync(tmp);
  if (!info.exists || info.size < model.sizeBytesApprox * 0.9) {
    await FileSystem.deleteAsync(tmp, { idempotent: true }).catch(() => {});
    throw new Error('모델 파일이 incomplete 합니다. 다시 받아주세요.');
  }
  await FileSystem.moveAsync({ from: tmp, to: target });
  return target;
}

export async function deleteModel(model) {
  await FileSystem.deleteAsync(modelPath(model), { idempotent: true });
}
