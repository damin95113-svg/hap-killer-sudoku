# 출시 체크리스트 (합 · HAP Killer Sudoku)

코드는 키가 없으면 해당 기능만 꺼진 채로 동작합니다. 아래 순서대로 계정을 만들고 키를 `.env.production`(웹)과 `.env.app`(스토어 앱)에 넣으면 됩니다. 키 목록은 `.env.example`에 있어요.

비용 요약: 웹 호스팅 0원(무료 주소 `*.pages.dev`), Supabase 무료(월 5만 MAU까지), 도메인은 광고를 붙일 때 연 1~2만 원, Google Play 개발자 25달러(1회), Apple 개발자 연 99달러.

## 0. 이름과 시장

- 스토어 제목: 해외 `HAP: Killer Sudoku`, 한국 `합: 킬러 스도쿠`
- 언어: 영어(기본), 한국어, 일본어, 독일어, 프랑스어, 스페인어. 기기 언어를 따라가고 설정에서 바꿀 수 있어요.
- 1차 마케팅: 무료 주소로 한국 커뮤니티(GeekNews, 디스콰이엇) → Reddit r/sudoku·r/WebGames → 일본 X(キラーナンプレ) → Show HN
- 링크 미리보기 이미지: `public/og/og-<언어>.png` (다시 만들기: `npm run build && npx vite preview --port 4173` 후 `node scripts/og.cjs`)

## 1. 웹 배포 (무료 주소 먼저, 도메인은 나중에)

1. PR을 main에 병합 (Cloudflare는 main을 실제 사이트로 배포해요).
2. Cloudflare → Workers & Pages → Create → Pages → Import an existing Git repository → 이 저장소 선택
   - Project name: `hap-sudoku` → 주소 `https://hap-sudoku.pages.dev/`
   - Framework preset: None · Build command: `npm run build` · Output: `dist`
   - 환경 변수: `NODE_VERSION=22`, `VITE_SITE_URL=https://hap-sudoku.pages.dev/` (+ 나중에 `.env.example`의 다른 `VITE_*` 값)
   - `VITE_SITE_URL`이 있으면 링크 미리보기 이미지 주소, `sitemap.xml`, 언어별 소개 페이지(`/ko/`, `/ja/` …)의 대표 주소가 채워져요.
3. 같은 프로젝트에서 Web Analytics 켜기 (쿠키 없는 무료 방문자 통계).
4. 나중에 도메인을 사면(AdSense와 `ads.txt`에 필요) Custom domain에 연결하고 `VITE_SITE_URL`만 새 주소로 바꿔 다시 배포.
5. `https://주소/privacy.html`, `https://주소/terms.html`의 노란색 `[ ]` 칸(운영자 이름, 이메일, 시행일, Supabase 리전)을 채워서 커밋.

## 2. Supabase (로그인·동기화·랭킹, 무료)

1. supabase.com에서 프로젝트 생성 (리전: 아시아는 Tokyo, 미국 중심이면 us-east)
2. SQL Editor에 `supabase/migrations/`의 `0001_init.sql` → `0002_rankings.sql` → `0003_known_solutions.sql` → `0004_analytics.sql`을 순서대로 붙여 넣고 각각 Run (랭킹: 퍼즐별 타임어택, 주간·전체 점수 / 0004: 방문 통계)
   - 선택: Database → Extensions에서 `pg_cron`을 켜고 `select cron.schedule('hap-prune', '0 4 * * *', 'select public.prune_runs()');` 실행 (혼자만 푼 오래된 무한 퍼즐 기록 정리)
   - 퍼즐 은행을 바꾸면 `npx tsx scripts/known-solutions.ts`로 `0003`을 다시 만들고 실행
3. Authentication → URL Configuration
   - Site URL: `https://hap-sudoku.pages.dev/` (도메인을 사면 그 주소)
   - Redirect URLs: `https://hap-sudoku.pages.dev/`, `app.hapsudoku://auth`
4. Authentication → Providers
   - Google: Google Cloud Console에서 OAuth 클라이언트(웹) 생성, 승인된 리디렉션 URI에 Supabase가 보여주는 callback URL 입력
   - Apple(앱 출시 시 필수: 구글 로그인을 넣으면 iOS 심사에서 Apple 로그인도 요구해요): Apple Developer에서 Services ID + Key 생성 후 입력. 웹 전용으로 먼저 낼 때는 `VITE_AUTH_APPLE=0`
   - 이메일 링크 로그인은 기본 메일 발송이 시간당 몇 통으로 제한돼요. 쓰려면 SMTP(Resend 무료 등)를 연결하고 `VITE_AUTH_EMAIL=1`
5. Project Settings → API에서 URL과 anon key를 Cloudflare Pages 환경 변수 `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`에 넣고 다시 배포. 랭킹에 이름을 올리려면 로그인이 필요해서, Google 로그인(4번)까지 켜야 랭킹이 실제로 채워져요.
6. GitHub 저장소 Settings → Secrets → Actions에 `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_DB_URL` 등록
   - `supabase-keepalive` 워크플로가 3일마다 접속해서 무료 프로젝트가 7일 휴면으로 멈추지 않게 해요.
   - `supabase-backup` 워크플로가 매주 DB를 덤프해 90일 보관해요 (무료 플랜엔 백업이 없어요).
7. 방문 통계 페이지: `https://hap-sudoku.pages.dev/stats/`
   - 처음 열면 이 페이지 전용 비밀번호를 정해요. 그 뒤로는 그 비밀번호로만 열려요 (검색엔진에는 안 나와요).
   - 오늘/7일/30일 방문자, 지금 접속 중, 유입 경로, 많이 본 페이지, 지역(시간대), 언어, 기기, 게임 시작·완료, 회원 수.
   - 들어갈 때 "이 기기의 내 방문은 빼기"를 켜 두면 내 접속은 안 세요.
   - 비밀번호를 잊으면 SQL Editor에서 `delete from public.stats_key;` 실행 후 다시 정하면 돼요.
   - 선택: pg_cron에 `select cron.schedule('hap-prune-events', '0 4 * * *', 'select public.prune_events()');` (400일 지난 기록 정리)

## 3. 광고 수익

설계 (기본값, 코드에 반영됨)
- 힌트: "어디를 볼지" 안내는 항상 무료. 단계별 설명·적용은 하루 3회 무료, 다 쓰면 보상형 광고 1회에 +3. 광고를 못 불러오면 그냥 지급해서 막히지 않게 했어요. 입문 난이도는 무제한 무료.
- 전면 광고: 퍼즐을 푼 뒤 다음/홈으로 갈 때만. 첫 2판은 없음, 8분 간격, 보상형 광고 본 뒤 5분 동안 없음.
- 배너: 앱에서만, 게임 화면 상단(숫자 패드에서 멀리). 웹엔 배너 없음.
- 오늘의 퍼즐, 되돌리기, 메모, 오답 체크, 조합 도우미, 무한 모드, 기록, 다크 모드는 절대 유료화하지 않음.

웹: Google H5 Games Ads (AdSense)
1. AdSense 가입 → 사이트(도메인) 추가 → 승인 대기 (보통 며칠~몇 주)
2. H5 Games Ads 베타 신청 (AdSense 도움말의 "H5 games ads" 양식)
3. 승인되면 `public/ads.txt` 파일 생성: `google.com, pub-XXXXXXXXXXXXXXXX, DIRECT, f08c47fec0942fa0`
4. `VITE_ADSENSE_CLIENT=ca-pub-XXXXXXXXXXXXXXXX`, 실서비스에선 `VITE_ADS_TEST=0`
5. AdSense → 개인정보 보호 및 메시지 → 유럽 규정 메시지(GDPR) 만들기

앱: AdMob
1. AdMob에서 앱 2개(Android, iOS) 등록 → 앱 ID를 아래 파일의 테스트 ID 자리에 교체
   - `android/app/src/main/AndroidManifest.xml` 의 `com.google.android.gms.ads.APPLICATION_ID`
   - `ios/App/App/Info.plist` 의 `GADApplicationIdentifier`
2. 광고 단위 6개(보상형·전면·배너 × 2개 플랫폼) 만들고 `VITE_ADMOB_*`에 입력
3. AdMob → 개인정보 보호 및 메시지에서 GDPR 메시지와 iOS ATT 안내 메시지 게시 (앱이 처음 실행 때 자동으로 띄워요)
4. 스토어 등록 후 도메인 루트에 `app-ads.txt` 추가 (내용은 ads.txt와 같음)

광고 제거 (앱 전용, 1회 구매 권장가 US$3.99 / ₩5,500)
1. Play Console·App Store Connect에서 비소모성 상품 `remove_ads` 생성
2. RevenueCat 무료 플랜에서 프로젝트 생성 → 두 스토어 연결 → Entitlement `no_ads`에 상품 연결 → Offering(current)에 패키지 1개
3. 공개 SDK 키를 `VITE_REVENUECAT_ANDROID`, `VITE_REVENUECAT_IOS`에 입력

## 4. 스토어 앱 빌드 (Capacitor 9, Node 24 필요)

```
cp .env.example .env.app   # 값 채우기
npm run android            # 빌드 → 동기화 → Android Studio 열기
npm run ios                # 빌드 → 동기화 → Xcode 열기 (macOS)
```
- 앱 ID: `app.hapsudoku` (바꾸려면 `capacitor.config.ts`, 딥링크 스킴 `app.hapsudoku://auth`도 함께)
- 아이콘·스플래시 원본은 `assets/`. 바꾼 뒤 `npx @capacitor/assets generate` 실행
- Android: Android Studio → Build → Generate Signed Bundle(AAB). 업로드 키는 Play App Signing 사용
- iOS: Xcode에서 Team 지정 → Signing → Archive → App Store Connect 업로드

Google Play
- 2023년 11월 이후 만든 개인 개발자 계정은 테스터 12명이 14일 연속 비공개 테스트를 해야 프로덕션 출시가 열려요. 지금 바로 테스터 모집부터 시작하는 게 좋아요.
- 데이터 보안 양식: 광고 ID, 앱 활동(게임 기록), 이메일(로그인 시) 수집 / 계정 삭제 URL: `https://도메인/` (앱 계정 화면에서 바로 삭제 가능)
- 콘텐츠 등급: IARC 설문 (폭력 없음, 광고 있음) → 전체 이용가 수준. 타깃 연령 13세 이상으로 설정(아동용 아님)

App Store
- 개인정보 라벨: 식별자(광고), 사용 데이터, 연락처 정보(이메일, 로그인 시)
- 앱 내 계정 삭제 기능 있음 (가이드라인 5.1.1(v) 충족)
- 연령 등급 4+, 카테고리 Games › Puzzle

## 5. 한국에서 수익을 받을 때

- 광고 수익만 받는다면: AdSense/AdMob에 세금 정보(W-8BEN) 등록, 외화 수취 계좌. 수익이 꾸준해지면 사업자등록(간이과세) 검토
- 앱 내 구매(광고 제거)를 팔면: 사업자등록 + 통신판매업 신고가 필요하고, 앱 상세 화면에 사업자 정보를 표시해야 해요.
- 개인정보: 만 14세 미만 가입을 막아 두었어요(로그인 시 안내). 처리방침의 보호책임자 칸을 꼭 채우세요.
- 웹 게임은 게임물관리위원회 등급분류 대상인지 확인하세요 (스토어 앱은 IARC로 대체).

## 6. 출시 전 확인

```
npm run build
npm run test:text    # 6개 언어 힌트 문장 렌더링
npm run test:seeds   # 공유 코드 → 같은 퍼즐 (엔진 바꾸면 GEN_VERSION 올리기)
npm run test:sound   # 논리 기법 건전성
npm run test:hints   # 힌트만으로 완주
```
