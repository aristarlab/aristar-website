# 관리자 페이지 연결 안내 (CEO용)

- 일자: 2026-12-31
- 계획서: [관리자 페이지 계획](2026-12-31-admin-console.md)

키 값은 CEO가 직접 저장소 폴더의 `.env.local`에 넣는다. 이 파일은 git에서 제외돼 있다. 채팅이나 문서에 값을 적지 않는다. 내려받은 키 파일(`.json`, `.p8`)은 저장소 폴더 밖에 두고, 값을 옮긴 뒤 지운다. 바꾼 뒤에는 개발 서버를 다시 시작한다.

**1번만 하면 관리자 페이지에 들어갈 수 있다. 1번은 2026-12-31에 끝냈다(Google Cloud 프로젝트 `aristarlab-admin`).** 나머지는 준비되는 순서대로 하면 되고, 결과는 `/admin/connections`에서 확인한다.

## 1. 로그인 (필수)

1. Google Cloud Console에서 프로젝트를 만들고 OAuth 동의 화면을 '외부'로 설정한다. 브랜딩에 홈페이지 `https://aristar.io`, 개인정보처리방침 `https://aristar.io/privacy.html`, 승인된 도메인 `aristar.io`를 넣어야 게시 버튼이 켜진다. 게시 상태를 '프로덕션'으로 바꾼다. '테스트'로 두면 2단계 이후의 메일 승인이 7일마다 끊긴다.
2. OAuth 클라이언트를 '웹 애플리케이션'으로 만들고 리디렉션 URI에 `http://localhost:3000/api/admin/auth/callback`을 넣는다.

| 변수 | 값 |
|---|---|
| `ADMIN_BASE_URL` | `http://localhost:3000` |
| `ADMIN_SESSION_SECRET` | 32자 이상 무작위 문자열. 터미널의 `openssl rand -base64 48` 결과 |
| `ADMIN_ALLOWED_EMAILS` | 들어올 수 있는 Google 계정. 여러 개면 쉼표로 구분 |
| `GOOGLE_OAUTH_CLIENT_ID` | 클라이언트 ID |
| `GOOGLE_OAUTH_CLIENT_SECRET` | 클라이언트 보안 비밀번호 |

허용한 Google 계정에는 2단계 인증을 켜 둔다.

## 2. 앱 분석 (Google Analytics)

2026-12-31에 끝냈다. 서비스 계정은 `admin-reader`다.

1. 같은 프로젝트에서 Google Analytics Data API를 켠다.
2. 서비스 계정을 만들고 JSON 키를 받는다. 프로젝트 권한은 주지 않는다.
3. 앱마다 Google Analytics 관리 화면의 속성 액세스 관리에서 서비스 계정 이메일을 '뷰어'로 추가한다. 새 계정을 '일치하지 않습니다'라며 거절하면 [Admin API의 accessBindings.create](https://developers.google.com/analytics/devguides/config/admin/v1/rest/v1alpha/properties.accessBindings/create) 실행 창에서 `predefinedRoles/viewer`로 추가한다.

| 변수 | 값 |
|---|---|
| `GOOGLE_SA_CLIENT_EMAIL` | JSON의 `client_email` |
| `GOOGLE_SA_PRIVATE_KEY` | JSON의 `private_key`. `\n`을 그대로 두고 큰따옴표로 감싼다 |
| `GA4_PROPERTY_ESAY_MEMORY_ENG` | 쉬운암기 속성 ID. 숫자이며 `G-`로 시작하지 않는다 |
| `GA4_PROPERTY_STARLANE_TETHERWING` | 게임 속성 ID |

## 3. Google Play 리뷰

2026-12-31에 API를 켜고 `admin-reader`를 초대하고 버킷 이름까지 넣었다. 설치 수가 계속 '권한 없음'이면 계정 전체의 '앱 정보 보기 및 보고서 일괄 다운로드' 권한부터 확인한다.

1. 같은 프로젝트에서 Google Play Android Developer API를 켠다.
2. Play Console의 사용자 및 권한에서 위 서비스 계정을 초대하고, 두 앱에 리뷰 답글 권한을 준다. Google 문서상 리뷰를 읽는 데 이 권한이 필요하다. 다른 권한은 주지 않는다.

설치 수까지 보려면 아래를 더 한다.

3. 같은 화면에서 서비스 계정에 '앱 정보 보기' 권한을 전체(Global)로 준다. Google 문서상 보고서 파일을 읽는 데 필요하다.
4. Play Console의 보고서 다운로드 화면에서 Cloud Storage 주소를 복사해 `pubsite_prod_`로 시작하는 부분만 넣는다.

| 변수 | 값 |
|---|---|
| `PLAY_REPORTS_BUCKET` | 보고서 버킷 이름. `gs://`와 뒤쪽 경로는 뺀다 |

설치 보고서는 3~7일 늦게 올라온다.

2026-12-31 확인: 버킷과 파일 이름, 서비스 계정 권한은 맞지만 403이 나온다. 같은 증상에서 24시간쯤 뒤 풀렸다는 사례가 있고, 72시간 뒤에도 풀리지 않았다는 사례도 있다(googleapis/google-cloud-python 이슈 17521). 게임의 설치 보고서는 버킷에 아직 없다.

## 4. App Store 리뷰·분석

2026-12-31에 마쳤다. 읽기용 키 `admin-web-read`(판매 및 보고, 사용자 지원)를 쓰고, 두 앱의 분석 보고서를 요청했다. 요청에 쓴 임시 관리자 키는 폐기했다. 아래는 키를 다시 만들 때의 절차다.

App Store Connect의 사용자 및 액세스 → 통합에서 팀 키를 만든다. 보고서 내려받기에는 '영업 및 보고서(Sales and Reports)' 역할이 필요하다. 리뷰를 위해 '사용자 지원' 역할도 함께 준다. 이 두 역할로 리뷰와 분석 조회가 되는 것을 확인했다. 키 파일은 한 번만 내려받을 수 있다.

| 변수 | 값 |
|---|---|
| `ASC_ISSUER_ID` | 발급자 ID |
| `ASC_KEY_ID` | 키 ID |
| `ASC_PRIVATE_KEY` | `.p8` 내용. 줄바꿈을 `\n`으로 바꿔 한 줄로 넣고 큰따옴표로 감싼다 |

분석 보고서는 처음 한 번 Admin 키로 생성을 요청해야 한다. Admin 키를 따로 만들어 아래를 실행하고, 끝나면 그 키를 폐기한다. 첫 보고서는 1~2일 뒤 나온다.

```bash
node scripts/appstore-request-reports.mjs <발급자ID> <Admin키ID> <.p8 파일 경로>
```

## 5. 메일·고객 (Gmail)

2026-12-31에 마쳤다. 데스크톱 클라이언트 `admin-gmail-support`를 쓴다. 아래는 다시 연결할 때의 절차다.

1. 같은 프로젝트에서 Gmail API를 켠다.
2. OAuth 클라이언트를 '데스크톱 앱'으로 하나 더 만들어 아래 두 값을 넣는다.

| 변수 | 값 |
|---|---|
| `GMAIL_CLIENT_ID` | 데스크톱 클라이언트 ID |
| `GMAIL_CLIENT_SECRET` | 데스크톱 클라이언트 보안 비밀번호 |

3. 아래를 실행해 나온 주소를 열고, support@ 메일을 받는 계정으로 승인한다. 미인증 앱 경고가 나오면 고급 → 계속을 고른다. `GMAIL_REFRESH_TOKEN`은 자동으로 `.env.local`에 저장된다.

```bash
node --env-file=.env.local scripts/gmail-authorize.mjs
```

이 승인은 메일함 전체를 읽고 메일을 보낼 수 있는 권한이다. 유출이 의심되면 Google 계정의 '서드 파티 앱 및 서비스'에서 바로 끊는다.

## 실행

```bash
npm run dev
```

브라우저에서 `http://localhost:3000/admin`을 연다.
