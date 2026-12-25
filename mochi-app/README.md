# 모찌 앱 (실제 LLM 버전)

아이폰/안드로이드 공용 Expo 앱. 작은 LLM(Qwen3.5-0.8B)을 폰 안에서 돌리는 AI 펫.

설계 문서: `../ai-pet-mochi/DESIGN-LLM.md`

## 구조

- `App.js` — 화면 (돌보기, 단어 가르치기, 말 걸기, 두뇌 다운로드)
- `src/growthEngine.js` — 성장 단계 규칙, 출력 후처리, 규칙 기반 폴백
- `src/promptBuilder.js` — 단계 규칙+단어장+기억+상태 → 시스템 프롬프트
- `src/modelConfig.js` — 모델 매니페스트 (0.8B 시작, 진화 모델 자리)
- `src/modelManager.js` — 모델 다운로드/검증/삭제
- `src/llm.js` — llama.rn 실행, 타임아웃, 폴백 연결

## 실행 (개발 빌드 필요, Expo Go 불가)

```bash
npm install
npx expo prebuild
npx expo run:ios      # Mac + 아이폰 연결 시
npx expo run:android  # 안드로이드 기기/에뮬레이터
```

클라우드 빌드(EAS)로 아이폰에 설치하려면 Apple Developer 계정(연 $99)이 필요합니다.

## 로직 테스트

```bash
npm run test:logic
```

## 상태

- [x] 앱 뼈대 + 성장 엔진 + 프롬프트 + 모델 다운로드/실행 코드
- [ ] 실기기에서 첫 빌드와 모델 로드 확인 (한국어 품질, 속도)
- [ ] SQLite 저장으로 교체 (지금은 JSON 파일)
- [ ] 음성 인식(STT), 진화 모델(2B/4B) 다운로드 연출
