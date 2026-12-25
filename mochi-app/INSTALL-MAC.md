# Mac에서 아이폰에 모찌 설치하기

무료 방식입니다. Apple Developer 가입 없이 본인 아이폰에 설치할 수 있어요.
단, 무료 서명은 **7일마다 만료**되어 다시 설치해야 하고, 본인 기기에서만 됩니다.

## 준비물

1. **Xcode** (App Store에서 설치, 용량 큼 — 먼저 받아두세요)
   - 설치 후 한 번 실행해 약관 동의, 추가 구성 요소 설치
   - Xcode → Settings → Accounts에서 본인 Apple ID 로그인 (무료 계정으로 충분)
2. **Node.js** 20 이상 (nodejs.org 또는 `brew install node`)
3. **CocoaPods** (`brew install cocoapods` 또는 `sudo gem install cocoapods`)
4. 아이폰과 Mac을 케이블로 연결, 아이폰에서 "이 컴퓨터를 신뢰" 허용
5. 아이폰 설정 → 개인정보 보호 및 보안 → **개발자 모드** 켜기 (재시작 필요)

## 설치 순서

터미널에서:

```bash
git clone https://github.com/bitcodream7usa-creator/Rocky.git
cd Rocky/mochi-app
bash setup-mac.sh
```

스크립트가 하는 일: 패키지 설치 → iOS 프로젝트 생성(prebuild) → 아이폰에 빌드/설치.

처음 빌드는 10~20분 걸릴 수 있어요.

## 서명 오류가 나면

`Signing for "mochi" requires a development team` 같은 오류가 나오면:

1. `open ios/mochi.xcworkspace` 로 Xcode 열기
2. 왼쪽에서 mochi 프로젝트 선택 → Signing & Capabilities
3. Team에서 본인 이름(Personal Team) 선택
4. 다시 `npx expo run:ios --device`

번들 ID(`com.jin.mochi`)가 이미 쓰이고 있다는 오류면 `app.json`의
`ios.bundleIdentifier`를 `com.jin.mochi2`처럼 바꿔주세요.

## 설치 후 테스트 순서

1. 아이폰에서 모찌 앱 실행 — 규칙 모드로 먼저 동작하는지 확인
2. **🧠 두뇌 다운로드** 버튼 (Wi-Fi, 약 834MB)
3. "두뇌 준비 완료"가 뜨면 말 걸기: "안녕 모찌", "배고파?", "yummy 가르쳐줄게"
4. 확인할 것: 한국어 답이 자연스러운지, 답까지 몇 초 걸리는지, 발열

결과를 Rocky에게 알려주세요. 특히 답 문장 그대로와 걸린 시간이 중요해요.
한국어 품질이 부족하면 2B 모델로 올리는 결정을 그때 합니다.

## 자주 막히는 곳

- **Expo Go로 열려고 하면 안 됩니다.** llama.rn은 네이티브 모듈이라 개발 빌드 전용이에요.
- `pod install` 오류: `cd ios && pod repo update && pod install`
- 기기가 안 보임: 케이블 재연결, 아이폰 잠금 해제, 개발자 모드 확인
- 7일 뒤 앱이 안 열림: 무료 서명 만료입니다. 케이블 연결 후 `npx expo run:ios --device` 재실행
