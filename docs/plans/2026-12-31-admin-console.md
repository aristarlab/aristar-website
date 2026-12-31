# 관리자 페이지 계획

- 일자: 2026-12-31
- 상태: **CEO 승인 (2026-12-31). 1~3단계 구현, 실제 연결 전**
- 수행: 비서실장 직접 구현 · 검수: 정보보호본부, 경영지원본부(법무)
- 근거 결정: [수행 방식·메일함·저장 범위](../decisions/2026-12-31-admin-console-direction.md)
- 브랜치: `feat/web-admin-console` (`origin/main`에서 시작)

## 1. 결론

기존 Next.js 코드에 `/admin`을 만든다. Google 로그인과 허용 계정 목록으로 막고, 먼저 로컬에서 완성한다. 지금 운영 중인 GitHub Pages에서는 돌릴 수 없으므로 인터넷에서 쓰려면 AWS Amplify 배포가 따로 필요하다.

구현은 키 없이도 할 수 있다. 실제 데이터는 6절의 권한을 CEO가 준비한 것부터 하나씩 연결된다. 그전까지 해당 칸은 '연결 전'으로 나온다.

## 2. 조사로 확인한 현재 상태 (2026-12-31)

| 항목 | 확인된 것 | 확인하지 못한 것 |
|---|---|---|
| 호스팅 | aristar.io는 GitHub Pages가 응답. 이 Mac에 AWS 로그인 없음 | — |
| 쉬운암기 분석 | 소스에 Firebase Analytics 있음(2026-11-01 커밋, 1.4.0부터). 한국 App Store 공개 버전은 1.4.1 | Google Play 공개 버전, 분석 속성에 데이터가 실제로 쌓이는지 |
| 게임 분석 | 소스와 처리방침에 Firebase Analytics 있음. **동의한 이용자만** 집계 | 공개 버전에서 데이터가 실제로 쌓이는지 |
| 게임 출시 | App Store 캐나다·필리핀에도 공개(id 6846690867, 1.0.1) | Google Play 패키지 이름 |
| 스토어 평점 | App Store 공개 조회 기준 평점 수 0 (쉬운암기 한국, 게임 캐나다·필리핀) | Google Play |
| 메일 | support@ 앞으로 온 메일이 Claude에 연결된 Gmail에 있음 | Cloudflare에 등록된 전달 주소 자체(설정 화면은 보지 않음) |

분석 도구가 들어간 버전으로 업데이트하지 않은 이용자는 집계되지 않는다. 출시 직후에는 숫자가 작거나 비어 있을 수 있다.

## 3. 화면

| 주소 | 내용 |
|---|---|
| `/admin` | 한눈에 보기: 앱별 이용자·다운로드, 대응 제안, 답할 메일, 최근 리뷰 |
| `/admin/analytics` | 앱별 분석(최근 7·28일), 스토어 지표, 대응 제안 (목업 확인 뒤 앱별 화면을 하나로 합침) |
| `/admin/reviews` | 두 스토어 리뷰 모아 보기. 앱·스토어로 골라 보기 |
| `/admin/mail` | support@ 메일 목록. 상태로 골라 보기, 목록에서 바로 본문 보기와 상태 변경(신규·대응중·대기·완료), Gmail에서 열기 |
| `/admin/customers` | 메일을 발신자별로 묶어 문의 횟수와 처리 상태 표시 |
| `/admin/connections` | 데이터 출처별 연결됨·연결 전·오류와 필요한 준비물 |

- 앱 목록은 `lib/apps.ts`에서 가져온다. 게임도 여기 이미 있다.
- 메일의 사업·유형은 `ops/voc/taxonomy.yml` 규칙으로 계산해 보여주기만 한다. 게임도 이 규칙에 추가했다.
- 스토어 리뷰 작성자와 메일 발신자는 연결할 수 없다. 스토어가 이메일을 주지 않는다. 고객 화면은 메일 기준이다.
- 기존 색 토큰과 Gothic A1을 쓴다. 새 UI 라이브러리는 쓰지 않는다.

## 4. 데이터 출처별 가능한 것과 불가능한 것

| 출처 | 가능 | 불가능·제한 |
|---|---|---|
| Google Analytics Data API | 활성·신규 이용자, 세션, 화면, 이벤트 | 앱별 속성 ID 필요. 표준 속성은 하루 20만 토큰 한도 |
| Google Play 리뷰 API | 리뷰 본문, 별점, 언어, 답글 여부 | **최근 1주일 안에 쓰거나 고친, 글이 있는 리뷰만.** 별점만 준 평가는 안 나옴. 앱당 시간당 200회 |
| Google Play 월별 보고서(CSV) | 설치, 평점, 지난 리뷰 | API가 아니라 Google 저장소의 파일. 실시간 아님 |
| App Store Connect 리뷰 API | 전체 리뷰, 별점, 국가, 답글 여부 | 별점만 준 평가는 목록에 없음(연결할 때 확인) |
| App Store Connect 분석 보고서 | 노출, 다운로드, 사용 | 첫 요청은 **Admin 키**가 필요하고 1~2일 걸림. 오래 조회하지 않으면 중단됨. 이용자가 적으면 빌 수 있음 |
| Gmail API | support@ 메일 목록·본문, 상태 라벨 | 권한은 메일함 전체에 걸림. 화면은 support@ 앞 메일만 조회 |

이번 범위에서 뺀 것: 리뷰 답글, 메일 답장·삭제, 자동 알림, 고객 메모.

## 5. 보안과 개인정보

**로그인**
- Google 로그인을 쓴다. 비밀번호를 직접 저장하지 않는다. 허용 계정은 환경변수에만 두고, 비어 있으면 아무도 들어갈 수 없다.
- 세션은 서명한 쿠키(HttpOnly, SameSite, 운영에서 Secure)로 8시간 유지한다.
- `middleware.ts`에서 먼저 막고, 데이터를 읽는 서버 코드에서 다시 확인한다. 비로그인 화면 요청은 로그인으로 보내고 API는 401로 답한다.
- 상태 변경은 같은 사이트에서 온 요청만 받는다.
- 관리자 응답은 캐시하지 않고 검색엔진 색인을 막는다.

**개인정보**
- 메일 본문·발신자 주소는 열 때마다 Gmail에서 읽고 DB·파일·로그에 남기지 않는다. DB를 두지 않는다. Gmail 호출 한도 때문에 목록(보낸 사람·제목·미리보기)만 서버 메모리에 1분 둔다.
- 저장하는 것은 Gmail의 `상태/*` 라벨뿐이다.
- 본문은 글자로만 표시한다. 메일 안의 HTML, 원격 이미지, 첨부는 불러오지 않는다.
- Gmail 라벨 권한(`gmail.modify`)은 메일 작성·발송까지 허용하는 넓은 권한이다. 코드에는 조회와 상태 라벨 기능만 만든다. 키가 유출되면 메일함 전체가 위험하므로 다른 키와 분리한다.

법무 검수(2026-12-31)에서 로컬 사용을 막을 문제는 찾지 못했다. 배포 전에 법무 검토를 다시 받는다.

## 6. CEO가 직접 준비할 것

키 값은 채팅에 보내지 말고 CEO가 직접 환경변수 파일에 넣는다. 하나씩 해도 된다.

| 순서 | 준비물 | 쓰이는 곳 |
|---|---|---|
| 1 | Google Cloud 프로젝트와 OAuth 클라이언트, 허용할 Google 계정 | 로그인 (**필수**) |
| 2 | 서비스 계정 + 앱별 Google Analytics 속성에 '뷰어' 권한, 속성 ID | 앱 분석 |
| 3 | 같은 서비스 계정을 Play Console에 초대. 리뷰 권한, 게임 패키지 이름 | Google Play 리뷰 |
| 4 | App Store Connect 팀 키(리뷰·보고서용) | App Store 리뷰·분석 |
| 5 | App Store Connect Admin 키. 분석 보고서 첫 요청에만 쓰고 폐기 | Apple 분석 개시 |
| 6 | 메일함 계정으로 Gmail 권한 승인 | 메일·고객 |

- Google OAuth 앱을 '테스트' 상태로 두면 Gmail 권한이 7일마다 끊긴다. '프로덕션'으로 바꾸고 미인증 앱 경고를 넘어가는 방식을 쓴다. Google은 이용자 100명 미만의 제한된 용도에 이를 허용한다.
- `.env.example`은 현재 권한 설정(`.env.*` 쓰기 금지)에 걸려 만들지 못한다. 필요한 변수 이름은 [연결 안내](2026-12-31-admin-setup.md)에 적었다.

## 7. 호스팅과 비용

| 단계 | 어디서 | 월 비용 |
|---|---|---|
| 이번 작업 | CEO Mac의 로컬 | $0 |
| 이후 | AWS Amplify 스테이징 → 운영 | 11월 추정 기준 $0 (무료 한도 안). 관리자 페이지를 넣은 재추정은 하지 않음 |

- 위 API들에는 별도 요금을 잡지 않았다. 유료 리소스는 만들지 않는다.
- Amplify 공식 문서가 11월 절차서 작성 뒤 새 방식으로 바뀐 것으로 보인다. 배포 전에 절차서를 다시 확인해야 한다.
- 저장소가 공개이므로 `/admin`의 코드와 주소는 누구나 볼 수 있다. 보호는 주소를 숨기는 것이 아니라 로그인으로 한다.

## 8. 순서와 완료 기준

1. **틀과 로그인**: 로그인, 접근 차단, 화면 7개, '연결 전' 표시
2. **연동 코드**: Google Analytics, 두 스토어 리뷰, Apple 분석, Gmail. 가짜 응답을 쓰는 자동 테스트로 확인
3. **검수**: 비로그인 차단 확인, 정보보호 코드 검수, 법무 검수, `lint`·`typecheck`·`build`
4. **실제 연결**: CEO가 6절을 준비하는 대로 하나씩 확인
5. **배포**: 별도 승인 후 `/ship`

이번 완료 기준은 1~3이다. 4는 준비된 것까지 하고, 연결하지 못한 것은 그대로 보고한다. Google Play 월별 보고서(CSV)는 4가 안정된 뒤 추가한다.

추가할 패키지: `jose`(로그인·토큰 서명), `zod`(입력 검증, 저장소 규칙), `yaml`(분류 규칙 읽기). 화면용 패키지는 없다.

## 9. 승인 결과

2026-12-31 CEO 결정: 이 범위로 구현을 시작한다. 게임을 `starlane-tetherwing`으로 사업 표와 메일 분류에 추가한다.

## 출처

- Google Play 리뷰: https://developers.google.com/android-publisher/reply-to-reviews
- Google Play 보고서: https://support.google.com/googleplay/android-developer/answer/6135870
- Google Analytics 한도: https://developers.google.com/analytics/devguides/reporting/data/v1/quotas
- Gmail 권한: https://developers.google.com/workspace/gmail/api/auth/scopes
- Google 토큰 만료: https://developers.google.com/identity/protocols/oauth2
- Google 미인증 앱: https://support.google.com/cloud/answer/13464323
- App Store 리뷰: https://developer.apple.com/documentation/appstoreconnectapi/customer-reviews
- App Store 분석 보고서: https://developer.apple.com/documentation/appstoreconnectapi/downloading-analytics-reports
- Amplify Next.js: https://docs.aws.amazon.com/amplify/latest/userguide/ssr-amplify-support.html
