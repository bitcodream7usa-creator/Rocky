#!/bin/bash
# 모찌 앱을 Mac에서 아이폰에 설치하는 스크립트
set -e
cd "$(dirname "$0")"

echo "== 1/4 도구 확인 =="
command -v node >/dev/null || { echo "Node.js가 없습니다. https://nodejs.org 에서 설치해주세요."; exit 1; }
command -v xcodebuild >/dev/null || { echo "Xcode가 없습니다. App Store에서 설치해주세요."; exit 1; }
command -v pod >/dev/null || { echo "CocoaPods가 없습니다. brew install cocoapods 로 설치해주세요."; exit 1; }
node --version

echo "== 2/4 패키지 설치 =="
npm install

echo "== 3/4 iOS 프로젝트 생성 =="
npx expo prebuild --platform ios

echo "== 4/4 아이폰에 빌드/설치 (케이블 연결 + 잠금 해제 필요) =="
echo "서명 오류가 나면 INSTALL-MAC.md의 '서명 오류가 나면' 부분을 보세요."
npx expo run:ios --device

echo "완료! 아이폰에서 모찌를 열고 두뇌 다운로드를 눌러주세요."
