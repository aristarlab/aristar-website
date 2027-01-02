# 결정: 관리자 페이지의 리전을 도쿄에서 시드니로 변경

- 일자: 2027-01-01
- 결정자: CEO ("시드니로 진행")
- 상태: 확정
- 대체하는 결정: [관리자 페이지를 AWS 도쿄 리전에 배포](2027-01-01-admin-deploy-region.md)의 리전

## 배경

도쿄로 정한 뒤 회사 AWS 계정에 로그인해 보니 시드니(`ap-southeast-2`)로 배정돼 있었다. 새 방식으로 가입한 AWS 계정은 주소지 국가로 리전이 정해지고, AWS 문서는 한국을 시드니로 적는다. 이 상태로는 도쿄를 고를 수 없다.

## 선택지

| 안 | 장점 | 단점 |
|---|---|---|
| **시드니, 지금 계정 (결정)** | 바로 진행. 새 Amplify 지원 리전 | 한국에서 도쿄보다 멀다 |
| 도쿄, 일반 계정을 새로 만듦 | 앞선 결정대로 도쿄 사용 | 이메일·카드·전화 인증으로 새로 가입해야 함 |
| 도쿄, 지금 계정의 고급 기능을 켬 | 계정을 그대로 씀 | 유료 전환이 먼저 필요하고 되돌릴 수 없으며 지출 한도가 사라짐 |

## 결정

관리자 페이지는 **새 AWS Amplify의 시드니 리전(`ap-southeast-2`)**에 배포한다.

## 근거

CEO만 쓰는 화면이라 속도 차이의 영향이 작다. 고객 정보를 따로 저장하지 않아 나중에 다른 리전으로 옮기기도 어렵지 않다.

## 영향

- 고객 메일을 켜면 메일 내용을 **호주**에서 처리한다. 법률 확인과 처리방침 개정은 호주를 기준으로 한다.
- AWS 문서에 따르면 이 방식의 계정은 가입 후 6개월이 지나거나 크레딧을 다 쓰면 유료 요금제로 바꿔야 한다.
- aristar.io 홈페이지의 리전은 이 결정에 넣지 않는다. 옮길 때 따로 정한다.
- `.claude/rules/infra/aws.md`의 리전은 아직 서울이다.
- AWS 리소스 생성, `main` 보호, 주소와 DNS, 고객 메일, 처리방침 개정은 여전히 따로 승인받는다.

## 출처 (2027-01-01 확인)

[리전 배정](https://docs.aws.amazon.com/accounts/latest/reference/project-regions.html) · [고급 기능](https://docs.aws.amazon.com/accounts/latest/reference/activate-advanced-features.html) · [유료 전환](https://docs.aws.amazon.com/accounts/latest/reference/upgrade-account.html)
