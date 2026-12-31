# 관리자 페이지 배포 계획

- 일자: 2026-12-31
- 상태: 배포 위치 확정([2027-01-01 결정](../decisions/2027-01-01-admin-deploy-region.md)). 1단계 코드 준비 중. **아무것도 배포하거나 만들지 않았다**
- 검토: 클라우드보안팀, 법무팀 의견 반영
- 주관: IT본부 · 협조: 정보보호본부, 경영지원본부(법무·재무)
- 관련: [연결 안내](2026-12-31-admin-setup.md) · [구현 결과](../reports/2026-12-31-admin-console.md)

## 1. 결론

새 AWS Amplify의 **도쿄 리전**에 `admin.aristar.io`로 올린다. **앱 분석과 리뷰를 먼저 열고, 고객 메일은 처리방침을 고쳐 게시하고 법률 확인을 마친 뒤 켠다.** aristar.io는 지금처럼 GitHub Pages가 응답하고 DNS의 기존 레코드는 바꾸지 않는다.

## 2. 11월 절차서와 달라진 점

AWS가 Amplify를 새 제품으로 바꿨다. 11월 8일 절차서와 비용 추정은 기존 제품 기준이라 이 배포에는 그대로 쓸 수 없다. AWS는 새 앱에 새 Amplify를 권한다.

| | 새 Amplify | 기존 Amplify Hosting |
|---|---|---|
| 서울 리전 | **지원 목록에 없음.** 가장 가까운 곳은 도쿄 | 확인한 문서에 분명한 기재 없음 |
| 시크릿 | 전용 기능. 저장한 뒤 콘솔·CLI로 값을 볼 수 없음 | 기본은 실행 중 전달 안 됨. 문서의 방법은 빌드 결과물에 값을 쓰는 것이고, 결과물을 보는 사람은 읽을 수 있음 |
| Next.js 15 | 15.5.15 이상 지원(현재 15.5.29) | 확인한 문서에 기재 없음 |
| 비용 | 무료 Basic. 한도를 넘으면 **청구 대신 멈춤** | 무료분을 넘으면 사용량만큼 청구. 요금표의 무료 칸 제목은 '12개월 무료' |
| 방화벽 | 기본 포함 | 앱당 월 $15에 WAF 요금 추가 |

`.claude/rules/infra/aws.md`는 리전을 서울로 정해 두었다. 도쿄를 쓰는 것은 2027-01-01에 CEO가 결정했다.

## 3. 선택지

| | 안 | 장점 | 단점 |
|---|---|---|---|
| **1 (추천)** | 새 Amplify, 도쿄 | 시크릿 보호가 낫고 설정이 단순함. 요금이 예고 없이 나오지 않음 | 메일 화면을 켜면 일본에서 처리함(고지와 국외 이전 검토 필요) |
| 2 | 기존 Amplify, 서울 | 서버 연산 위치가 국내. 단 Gmail 등 다른 서비스의 국외 처리 고지는 똑같이 필요함 | 시크릿을 안전하게 넣으려면 코드와 AWS 설정이 더 필요함. AWS가 새 앱에 권하지 않음 |
| 3 | Mac에 두고 Tailscale로 접속 | 인터넷에 공개하지 않음. 키를 옮기지 않음 | Mac이 늘 켜져 있어야 함. 무료 요금제는 비상업용이라 회사는 1명당 월 $8부터 |

## 4. 비용

- Amplify Basic: 월 $0. 한 달에 컴퓨팅 5 vCPU시간(빌드와 화면 처리 합산), 메모리 400 GB시간, CDN 요청 100만 건, 전송 100GB까지다.
- 한도를 넘으면 다음 달까지 멈춘다. 멈춰도 aristar.io는 영향이 없다. 계속 쓰려면 Pro(월 $20)로 올린다.
- 이 Mac에서 새로 설치하고 빌드하는 데 CPU 시간 약 30초가 들었다. AWS가 실제로 얼마로 세는지는 첫 빌드에서 확인한다.
- 로그는 CloudWatch 요금이 따로 붙는다. 금액은 확인하지 못했다. 배포 전에 월 $10 예산 알림을 만든다.

## 5. 구조와 안전장치

- **주소**: `admin.aristar.io`. Cloudflare에 Amplify가 알려 주는 레코드만 **추가**한다. 기존 A, `www`, MX 레코드와 네임서버는 바꾸지 않고 프록시(주황 구름)는 끈다.
- **로그인**: 지금의 Google 로그인과 허용 계정 목록을 그대로 쓴다. 설정이 빠지면 아무도 들어갈 수 없다. 운영용 OAuth 클라이언트는 로컬용과 따로 만든다.
- **운영 환경(production)에만 키를 넣는다.** 새 Amplify는 `main`이 아닌 브랜치를 올릴 때마다 preview에 자동 배포한다. preview에는 키를 넣지 않는다. 외부인의 포크 PR이 빌드되지 않는지도 확인한다.
- **`main` 보호**: `main`에 들어간 코드는 운영 키를 읽을 수 있다. 키를 넣기 전에 PR 필수와 강제 푸시 금지를 켠다.
- **세션 비밀키는 새로 만든다.** 이 Mac에서 쓰는 값과 다르게 한다.
- **AWS 권한**: 앱은 AWS 서비스를 쓰지 않는다. 새 Amplify가 기본으로 주는 실행 역할 권한은 `PowerUserAccess`로 넓다. 키를 넣기 전에 최소 권한으로 바꾼다.
- **배포는 GitHub에서만 한다.** CLI로 폴더를 직접 올리면 로컬 환경변수 파일까지 섞일 수 있다.
- **검색 노출**: 같은 코드에 홈페이지도 들어 있어 Amplify 주소에서도 열린다. 주소가 정확히 `aristar.io`나 `www.aristar.io`가 아니면(`admin.aristar.io` 포함) 검색 금지 헤더를 붙인다.
- **로그**: 디버그·접속 로그는 짧게 보관한다. 고객 메일을 누가 언제 열었는지 남기는 기록은 따로 만들고 법정 기간을 적용한다.

## 6. 진행 순서

### 0단계: 결정과 준비

| 누가 | 할 일 |
|---|---|
| CEO | 7장의 결정 |
| CEO | AWS 로그인(`aws login`), GitHub 계정의 2단계 인증 확인 |
| Claude | 월 $10 예산 알림 생성, `main` 보호 설정(둘 다 CEO 승인 뒤) |

### 1단계: 코드 준비 (PR 1개)

1. 새 Amplify 빌드 설정(`amplify.jsonc`)을 추가하고 `_config.yml`의 제외 목록에 넣는다. 기존 `amplify.yml`은 쓰임이 확인될 때까지 둔다.
2. 검색 금지 헤더를 붙인다. 메일 목록의 1분 만료를 타이머 대신 시각 비교로 바꾼다. 서버가 요청 사이에 멈추면 타이머가 늦게 돌 수 있다.
3. Node.js 24와 Amplify 어댑터로 빌드해 본다. 메일 분류 규칙 파일이 묶음에 들어가는지 확인한다.
4. 결정 문서를 남긴다. 인프라 규칙(`.claude/rules/infra/aws.md`)의 리전과 제품도 고친다.

**결과 (2027-01-01)**

- 1~3을 마쳤다. Node.js 24.24.0과 어댑터 1.1.1로 빌드했고 결과물은 33MB(한도 512MB)다. 메일 분류 규칙 파일이 들어 있고, 내부 문서와 환경변수 파일은 없다.
- 어댑터는 로그인 검사(middleware)와 화면 서버를 다른 함수로 나눈다. 둘을 이 Mac에서 따로 실행했다. 로그인하지 않으면 양쪽 모두 화면은 로그인으로 보내고 메일 API는 401이다.
- 보안 검토의 지적에 따라 빌드 도구와 하위 패키지를 `package-lock.json`으로 고정했다.
- 결정 문서를 남겼다. 인프라 규칙은 CEO 작업 폴더에 커밋하지 않은 수정이 있어 겹치지 않도록 고치지 않았다.

### 2단계: 키 없이 배포

1. 도쿄 리전에 최소 권한 역할로 앱을 만든다. GitHub 연결은 CEO가 이 저장소 하나만 골라 승인한다(하나로 제한할 수 있는지는 화면에서 확인).
2. 키가 없는 상태에서 `/admin`이 로그인으로 가고 메일 API가 401인지 확인한다.
3. 가짜 비밀값을 하나 넣어 로그인 검사(middleware)와 서버 코드 양쪽에서 읽히는지 보고 지운다.
4. 빌드 한 번의 사용량, preview 빌드도 한도를 쓰는지, 로그 보관 기간을 확인하고 정한다.
5. `/privacy.html`과 `/starlane-tetherwing-privacy`의 보안 헤더를 확인한다. 실제 주소에서 검색 금지 헤더가 붙는지도 확인한다. 앱이 받는 주소 헤더는 AWS 문서에 없다. 나중에 aristar.io를 옮길 때는 반대로 이 헤더가 **없는지** 확인한다.
6. 급할 때 전체 접속을 막는 방법을 시험한다. 후보는 Amplify의 접근 제어(AWS IAM Identity Center 필요)다. 무료 Basic에는 직접 만드는 방화벽 규칙이 없다.

### 3단계: 주소와 로그인

1. `admin.aristar.io`를 추가하고, CEO가 Cloudflare에 레코드를 넣는다.
2. CEO가 운영용 Google OAuth 웹 클라이언트를 만들고 돌아올 주소로 `https://admin.aristar.io/api/admin/auth/callback`을 넣는다.
3. CEO가 콘솔에서 production에 로그인용 값을 넣는다. 비밀값은 모두 'Secret'으로 표시한다. 이름은 [연결 안내](2026-12-31-admin-setup.md)에 있다. 단 `ADMIN_BASE_URL`은 안내의 localhost가 아니라 `https://admin.aristar.io`다.
4. 허용 계정으로 로그인되고 다른 계정은 막히는지 확인한다.

### 4단계: 앱 분석과 리뷰

1. CEO가 Google Analytics, Google Play, App Store 값을 넣는다. 환경변수는 이름과 값을 합쳐 4KB까지이므로 넣기 전에 크기를 잰다.
2. 로컬 화면과 숫자를 맞춰 본다. `GMAIL_*`은 넣지 않으며 메일은 '연결 전'으로 나온다.

### 5단계: 고객 메일

아래 1~3을 마친 뒤에 켠다.

1. 법무가 처리위탁과 국외 이전에 대한 의견과 처리방침 문안을 낸다. 이전 근거는 변호사 확인을 거쳐 CEO가 정하고, 고친 방침을 게시한다.
2. 접속 기록을 만든다. 계정, 시각, 한 일, 메일 ID만 남기고 제목·본문·주소는 남기지 않는다.
3. 문의 메일의 파기 절차를 정한다.
4. CEO가 `GMAIL_*` 값을 넣는다.
5. 메일 목록, 본문, 상태 변경을 확인하고 로그에 메일 내용이 없는지 본다.

## 7. CEO 결정

1. **배포 위치**: 새 Amplify 도쿄로 **확정**(2027-01-01). 아래 둘은 아직 정하지 않았다
2. **메일 시점**: 분석·리뷰를 먼저 열고 메일은 나중에(추천), 메일까지 준비된 뒤 한 번에
3. **주소**: `admin.aristar.io`(추천), Amplify 기본 주소

## 8. 검수 기준

- 로그인하지 않은 요청: 로그인용 세 경로(`/admin/login`, `/api/admin/auth/login`, `/api/admin/auth/callback`)를 빼고 `/admin*`은 로그인으로 이동, `/api/admin/*`은 401
- 허용하지 않은 계정과 다른 사이트에서 보낸 요청은 거절. preview에서는 로그인 자체가 되지 않음
- 응답에 보안 헤더, 캐시 금지, 검색 금지가 있음
- 로그에 메일 내용, 토큰, 키가 없음. 접속 로그에는 IP와 주소의 쿼리 문자열이 남을 수 있어 로그인 인증 코드가 남는지 확인함
- aristar.io의 화면과 `/privacy.html`, `/terms.html`, `/app-ads.txt`, support@ 메일 수신이 그대로임

## 9. 되돌리기

- **코드 문제**: 이전 배포를 다시 production으로 올린다. 성공한 배포는 환경마다 최근 50개가 남는다. 되돌린 뒤 허용 계정과 비밀값이 최신인지 확인한다. 예전 값으로 돌아가는지는 문서에서 확인하지 못했다.
- **접속을 바로 막을 때**: 2단계에서 시험한 전체 차단을 켠다. 이어서 세션 비밀키를 바꾸고 허용 목록을 정리해 다시 배포한다. 목록만 고치면 새 배포가 끝날 때까지 막히지 않는다.
- **관리자 계정이나 기기를 잃었을 때**: 위와 같이 막고, 허용 목록에서 그 계정을 뺀다.
- **키 유출이 의심될 때**: 서비스 계정 키, App Store Connect 키, 로그인용과 Gmail용 OAuth 클라이언트의 비밀값을 모두 폐기한다. Google 계정에서 Gmail 연결을 끊는다. 개인정보 유출 통지·신고 대상인지 바로 확인한다.
- **전체 철수**: 운영에 넣은 키를 모두 폐기하고, Cloudflare에서 추가한 레코드를 지운 뒤 CEO 승인을 받아 앱을 지운다. 로그는 보관 의무를 확인하고 지운다. aristar.io는 영향이 없다.

## 10. 확인하지 못한 것

- 새 Amplify의 세부 동작(기본 주소, 자동 배포, 배포 이력). 2단계에서 시험한다
- 로그 요금과 새 Amplify Basic의 상업적 이용 조건
- 11월 비용 추정이 기존 제품의 무료 한도를 매월 상시 적용으로 읽은 것이 맞는지(현재 요금표의 무료 칸 제목은 '12개월 무료')

## 11. 출처 (2026-12-31 확인)

- 새 Amplify: [요금](https://aws.amazon.com/amplify/pricing/) · [지원 기능과 리전](https://docs.aws.amazon.com/amplify/latest/userguide/ssr-supported-features.html) · [시크릿](https://docs.aws.amazon.com/amplify/latest/userguide/environment-secrets.html) · [한도](https://docs.aws.amazon.com/amplify/latest/userguide/quotas-chapter.html) · [도메인](https://docs.aws.amazon.com/amplify/latest/userguide/custom-domains.html) · [실행 역할](https://docs.aws.amazon.com/amplify/latest/userguide/amplify-SSR-compute-role.html)
- 기존 Amplify Hosting: [요금](https://aws.amazon.com/amplify/amplifyhosting/) · [안내](https://docs.aws.amazon.com/amplify/hosting/userguide/welcome.html) · [환경변수](https://docs.aws.amazon.com/amplify/hosting/userguide/ssr-environment-variables.html)
- [Tailscale 요금](https://tailscale.com/pricing) · [개인정보 보호법 제28조의8](https://casenote.kr/법령/개인정보_보호법/제28조의8)(2023년 시행본. 최신 조문은 법무 검토 때 확인)
