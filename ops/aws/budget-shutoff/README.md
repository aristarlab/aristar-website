# 월 $10 초과 시 관리자 서버 자동 끄기

CEO 지시(2027-01-01)로 만들었다. 대상은 AWS Amplify 앱 `aristarlab-admin`뿐이다. aristar.io와는 관계없다.

## 동작

예산 `aristar-admin-monthly-10usd`의 실제 비용이 $10를 넘음 → SNS `aristar-admin-budget-exceeded` → Lambda `aristar-admin-budget-shutoff`([index.py](index.py)) → 비용을 다시 확인하고 끔

- 푸시 자동 배포를 끄고, 주소를 미리 올려 둔 [안내 페이지](closed/index.html)로 돌리고, 나머지 배포를 지운다. 첫 화면에는 안내가, `/admin`과 API에는 404가 나온다.
- **배포를 하나도 남기지 않으면 안 된다.** 처음 방식은 전부 지웠고, 그 뒤 재배포해도 주소가 살아나지 않았다(아래 기록).
- 안내 페이지의 배포 ID는 함수의 환경변수 `CLOSED_PRODUCTION`, `CLOSED_PREVIEW`에 있다. AWS는 성공한 배포를 환경마다 최근 50개만 남기므로 오래되면 사라질 수 있다. 찾지 못하면 주소를 떼고(404) 가장 최근 배포 하나를 남긴다. 그 배포의 고유 주소는 계속 열린다. 이 예비 동작은 실제 AWS에서 시험하지 않았다.
- 앱, 환경변수(키), 도메인 설정, GitHub 연결은 남는다. 지운 복사본은 Git의 코드로 다시 만든다. 이전 배포로 되돌리는 기록은 사라진다.
- AWS 비용 정보는 보통 8~12시간마다 갱신되므로 늦게 꺼질 수 있다.
- 같은 달에 다시 켜면 예산 알림이 또 오지 않아 **다시 자동으로 꺼지지 않을 수 있다.** 다음 달에는 다시 작동한다.
- Amplify를 Pro(월 $20)로 올리면 요금제 값만으로 한도를 넘는다. 올리기 전에 예산을 먼저 고친다.

## 지금 바로 끄기 (긴급 차단)

```bash
aws lambda invoke --function-name aristar-admin-budget-shutoff --region ap-southeast-2 --cli-binary-format raw-in-base64-out --payload '{"force":"shutoff"}' /dev/stdout
```

## 다시 켜기 (CEO 확인 뒤)

```bash
aws amplifygen3 env edit --app aristarlab-admin --env production --deploy-on-push enable --region ap-southeast-2
```

```bash
aws amplifygen3-api create-deployment --app-name aristarlab-admin --environment-name production --source-config '{"GitSource":{"GitRef":"main"}}' --region ap-southeast-2
```

preview의 자동 배포는 켜지 않는다.

## 시험 기록 (2027-01-02)

- 한도를 넘지 않은 상태의 알림에는 끄지 않았다.
- **첫 방식(모든 배포 삭제)은 실패했다.** 앱 `aristar-admin`은 꺼졌지만, 재배포가 네 번 모두 성공으로 끝났는데도 주소가 계속 404였다(약 6시간 반 뒤에도 같음). AWS DNS가 기본 주소를 없는 앱으로 안내했다. 원인은 확정하지 못했다.
- **지금 방식은 새 앱 `aristarlab-admin`에서 끄기와 켜기를 모두 확인했다.** preview만 먼저, 이어서 시험용 한도로 알림을 보내 두 환경을 함께 껐다. 10초 안팎에 꺼졌고 배포별 고유 주소도 404가 됐다. production은 위 명령으로 약 1분 만에 같은 주소로 돌아왔고 로그인 차단도 그대로였다.
- aristar.io는 시험 내내 그대로였다.
- AWS 예산이 직접 보내는 알림은 실제로 $10를 넘어야 나오므로 시험하지 못했다. 같은 통로로 직접 알림을 보내 시험했다.
