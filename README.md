# 합 (HAP) · 킬러 스도쿠

케이지 합으로 푸는 킬러 스도쿠 PWA. React + TypeScript + Vite, 외부 런타임 의존성 없음.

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

## 앱스토어 배포
PWA로 바로 설치 가능(manifest + service worker). 스토어용으로는 Capacitor로 감싸면 됨:
```
npm i @capacitor/core @capacitor/cli @capacitor/android @capacitor/ios
npx cap init "합" com.example.hap --web-dir dist
npm run build && npx cap add android && npx cap add ios && npx cap sync
```
