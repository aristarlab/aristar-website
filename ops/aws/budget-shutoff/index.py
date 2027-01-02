"""월 예산을 넘으면 관리자 서버(aristarlab-admin)를 끄는 Lambda 함수.

호출 경로
- SNS: AWS 예산의 100% 알림. 실제 비용이 한도를 넘었는지 다시 확인한 뒤 끈다.
- 직접 호출 {"force": "shutoff"}: 비용과 관계없이 바로 끈다(긴급 차단).

끄는 순서
1. main 푸시 자동 배포를 끈다(병합으로 다시 켜지지 않게).
2. 환경 주소를 미리 올려 둔 안내 페이지(closed/)로 돌린다.
3. 안내 페이지를 뺀 나머지 배포를 지운다(배포별 고유 주소도 닫힌다).

배포를 하나도 남기지 않으면 다시 배포해도 주소가 살아나지 않은 적이 있다(2027-01-02).
그래서 안내 페이지를 찾지 못하면 주소를 떼고 가장 최근 배포 하나를 남긴다.

앱, 환경, 환경변수, 도메인, GitHub 연결은 지우지 않는다. 다시 켤 때는 자동 배포를 켜고 main을 배포한다.
"""

import json
import os
import urllib.error
import urllib.parse
import urllib.request

import boto3
from botocore.auth import SigV4Auth
from botocore.awsrequest import AWSRequest

APP = os.environ["APP_NAME"]
BUDGET = os.environ["BUDGET_NAME"]
ACCOUNT = os.environ["ACCOUNT_ID"]
ENDPOINT = os.environ["AMPLIFY_ENDPOINT"]
REGION = os.environ["AWS_REGION"]
ENVIRONMENTS = ("production", "preview")
CLOSED = {env: os.environ.get(f"CLOSED_{env.upper()}") for env in ENVIRONMENTS}

session = boto3.Session()


def call(method, path, body=None):
    """실행 환경의 boto3에 새 Amplify가 없을 수 있어 요청에 직접 서명한다."""
    data = json.dumps(body).encode() if body is not None else None
    headers = {"Content-Type": "application/json"} if data else {}
    request = AWSRequest(method=method, url=ENDPOINT + path, data=data, headers=headers)
    SigV4Auth(session.get_credentials(), "amplifygen3", REGION).add_auth(request)
    try:
        with urllib.request.urlopen(
            urllib.request.Request(
                ENDPOINT + path, data=data, headers=dict(request.headers), method=method
            ),
            timeout=15,
        ) as response:
            raw = response.read()
            return json.loads(raw) if raw else {}
    except urllib.error.HTTPError as error:
        if method == "DELETE" and error.code == 404:
            return {}
        raise RuntimeError(f"{method} {path}: {error.code} {error.read()[:300]!r}") from error


def list_all(path, key):
    items, token = [], None
    while True:
        query = "?" + urllib.parse.urlencode({"nextToken": token}) if token else ""
        page = call("GET", path + query)
        items += page.get(key, [])
        token = page.get("NextToken") or page.get("nextToken")
        if not token:
            return items


def over_budget():
    """확인에 실패하면 끄는 쪽을 택한다. 알림은 이미 한도를 넘었다는 뜻이기 때문이다."""
    try:
        budget = boto3.client("budgets", region_name="us-east-1").describe_budget(
            AccountId=ACCOUNT, BudgetName=BUDGET
        )["Budget"]
        limit = float(os.environ.get("TEST_LIMIT") or budget["BudgetLimit"]["Amount"])
        actual = float(budget["CalculatedSpend"]["ActualSpend"]["Amount"])
        print(json.dumps({"actual": actual, "limit": limit}))
        return actual > limit
    except Exception as error:
        print(json.dumps({"budget_check_failed": str(error)}))
        return True


def shut_off(environments):
    errors, done = [], []

    def attempt(label, action):
        try:
            action()
            done.append(label)
        except Exception as error:
            errors.append(f"{label}: {error}")

    for env in environments:
        base = f"/apps/{APP}/environments/{env}"

        def stop_triggers():
            source = call("GET", base).get("SourceConfig", {}).get("GitSource")
            if source and source.get("DeploymentTriggerEvents"):
                source["DeploymentTriggerEvents"] = []
                call("PATCH", base, {"SourceConfig": {"GitSource": source}})

        def replace_deployments():
            deployments = list_all(f"{base}/deployments", "Deployments")
            ready = [d for d in deployments if d["Status"] == "SUCCEEDED"]
            closed = next((d for d in ready if d["DeploymentId"] == CLOSED[env]), None)
            if closed:
                keep = closed["DeploymentId"]
            else:
                newest = max(ready or deployments, key=lambda d: d["CreatedAt"], default=None)
                keep = newest["DeploymentId"] if newest else None
                print(json.dumps({"closed_page_missing": env, "kept": keep}))

            failed = len(errors)
            for alias in list_all(f"{base}/aliases", "Aliases"):
                name = alias["AliasName"]
                path = f"{base}/aliases/{urllib.parse.quote(name, safe='')}"
                if closed:
                    routing = {"RoutingConfig": [{"DeploymentId": keep, "Weight": 100}]}
                    attempt(f"{env} route {name}", lambda: call("PATCH", path, routing))
                else:
                    attempt(f"{env} unalias {name}", lambda: call("DELETE", path))
            if len(errors) > failed:
                # 주소를 돌리지 못했으면 지우지 않고 재시도에 맡긴다.
                return

            for deployment in deployments:
                value = deployment["DeploymentId"]
                if value != keep:
                    attempt(
                        f"{env} delete {value}",
                        lambda: call("DELETE", f"{base}/deployments/{value}"),
                    )

        attempt(f"{env} triggers", stop_triggers)
        attempt(f"{env} deployments", replace_deployments)

    print(json.dumps({"done": done, "errors": errors}, ensure_ascii=False))
    if errors:
        # 실패로 끝내면 Lambda가 자동으로 두 번 더 시도한다.
        raise RuntimeError("; ".join(errors))
    return {"result": "shut_off", "done": done}


def handler(event, context):
    if event.get("force") == "shutoff":
        environments = event.get("environments") or ENVIRONMENTS
        return shut_off([e for e in environments if e in ENVIRONMENTS])
    if not event.get("Records"):
        return {"result": "ignored"}
    if not over_budget():
        return {"result": "under_budget"}
    return shut_off(ENVIRONMENTS)
