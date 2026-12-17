# 합 (HAP) · 킬러 스도쿠

케이지 합으로 푸는 킬러 스도쿠. 웹(PWA) + Android/iOS(Capacitor). React + TypeScript + Vite.

## 실행
```
npm install
npm run dev        # 개발 서버
npm run build      # dist/ 생성 (정적 호스팅에 그대로 업로드)
```

## 구조
- `src/engine/core.ts` 좌표·하우스·케이지 조합표·시드 RNG
- `src/engine/solver.ts` 비트마스크 백트래킹 솔버 (유일해 검사, 완성판 생성)
- `src/engine/logic.ts` 사람식 논리 솔버, 19개 기법 (4단계 티어). 각 기법은 힌트로 쓰이는 Step(배치·제거·강조·한국어 설명)을 반환
- `src/engine/generator.ts` 생성기: 작은 케이지로 유일해 분할 → 유일해·논리풀이 가능성을 유지하며 인접 케이지 병합. 등급 산출
- `src/engine/hint.ts` 힌트: 오답 → 메모 오류 → 논리 사슬(첫 확정 숫자까지, 의존 단계만 남김, 길면 3단계씩)
- `src/data/*.json` 퍼즐 뱅크 (레벨별 160개 + 오늘의 퍼즐 365개)
- `scripts/` 뱅크 생성(`bank.ts`, `assemble.ts`), 건전성 테스트(`sound.ts`), 힌트만으로 완주 테스트(`hintloop.ts`)

## 퍼즐 뱅크 다시 만들기
```
for w in 0 1 2 3; do npx tsx scripts/bank.ts $w 4 40,66,66,66,54 gen/w$w.jsonl & done; wait
npx tsx scripts/assemble.ts
npx tsx scripts/hintloop.ts 12   # 모든 레벨 샘플을 힌트만으로 완주하는지 확인
```

## v2 구성
- `src/engine/seed.ts`, `seedCode.ts`, `gen.worker.ts` 무한 모드: 공유 코드(A3-7Q4M-9XTZ-K) → 항상 같은 퍼즐. Web Worker에서 생성
- `src/i18n/` 6개 언어(en, ko, ja, de, fr, es). `ui/*.ts` 화면 문구, `hints/*.ts` 힌트 설명문 렌더러
- `src/ui/Tutorial.tsx` 첫 실행 슬라이드, 스포트라이트 코치마크, 팁 시트, 홈 화면 추가 안내
- `src/ads/` 광고(AdMob · H5 Games Ads · 미리보기)와 광고 제거 구매(RevenueCat)
- `src/cloud/` Supabase 로그인·동기화·오늘의 퍼즐 랭킹, `supabase/migrations/` DB 스키마
- `android/`, `ios/` Capacitor 9 네이티브 프로젝트, `assets/` 아이콘 원본
- `public/privacy.html`, `terms.html` 개인정보 처리방침·약관 (한/영)

출시 절차와 필요한 계정·키는 [LAUNCH.md](LAUNCH.md)에 정리했어요.

## 테스트
```
npm run test:text    # 6개 언어 힌트 렌더링
npm run test:seeds   # 공유 코드 골든 테스트
npm run test:sound   # 논리 기법 건전성
npm run test:hints   # 힌트만으로 완주
```
