# Next.js 전환판 빈 화면(CSP) 해결

작성일: 2026-12-24 · 주관: IT본부 · 상태: 구현 완료, 미커밋·미배포

## 결론

Next.js 전환판의 네 페이지가 브라우저에서 정상 표시된다. `script-src`에 `'unsafe-inline'`은 넣지 않았다.
운영 중인 aristar.io(정적 `index.html`)는 이 문제와 무관하며 바뀌지 않았다.

## 원인

사이트 공통 CSP가 `script-src 'self'`라서 Next.js가 HTML에 넣는 인라인 스크립트가 막혔다. 화면을 이어받는 데 필요한 데이터가 빠져, 서버가 보낸 본문이 지워졌다.

## 방식 비교

| 방식 | 장점 | 단점 | 판단 |
|---|---|---|---|
| 요청별 nonce (`middleware.ts`) | Next.js 공식 방식. 허용된 스크립트만 실행 | 페이지를 요청마다 서버에서 렌더링, HTML은 CDN 캐시 불가 | **채택** |
| 스크립트 해시 | 정적 페이지 유지 | 빌드 후 산출물을 고치는 자체 스크립트가 필요하고 Next.js·Amplify 변경에 취약 | 제외 |
| 정적 내보내기 | 서버 불필요 | 인라인 스크립트 문제가 남고, 응답 헤더·rewrite를 Next.js가 처리하지 못함. SSR 구성 결정과도 충돌 | 제외 |
| `'unsafe-inline'` | 한 줄 수정 | 스크립트 주입 방어가 사실상 사라짐 | 제외 |

## 변경

- `lib/csp.ts` (신규): 공통 CSP 문자열
- `middleware.ts` (신규): 요청마다 nonce를 만들어 페이지 CSP에 넣음
- `next.config.ts`: 공통 CSP를 정적 파일 경로에만 적용. 약관·개인정보 두 경로에는 전용 CSP. 게임 페이지 CSP와 나머지 보안 헤더 4종의 값은 그대로
- `app/layout.tsx`: 모든 페이지를 요청 시점에 렌더링
- `.claude/rules/security/appsec.md`: CSP 규칙을 nonce 기준으로 구체화

## 확인 (로컬 `next build` + `next start`, 헤드리스 Chrome)

- `/`, `/esay-memory-eng`, `/content-automation`, `/algo-trading`: 본문 표시, 콘솔 오류 없음
- nonce는 요청마다 바뀌고, 외부에서 CSP 요청 헤더를 보내도 무시됨. nonce 없는 `<script>` 0개
- 확인한 모든 경로에서 CSP 헤더 1개, 나머지 보안 헤더 4종 유지. 게임 페이지 4개 주소는 기존 좁은 CSP 그대로
- `lint` 오류 0(기존 글꼴 경고 1), `typecheck`·`build` 통과

## 약관·개인정보 페이지 (CEO 승인 2026-12-24)

- 문제: `privacy.html`·`terms.html`의 인라인 `<style>`이 막혀 전환판에서 서식 없이 나왔다. 2026-12-07 보고서에서 예상한 문제다.
- 결정: 이 두 경로에만 인라인 스타일을 허용한다. 대신 스크립트를 포함한 나머지는 `default-src 'none'`으로 막아 공통 CSP보다 좁혔다.
- 확인: 1200×900 첫 화면이 정적 페이지와 픽셀까지 같고, CSP 오류가 없다. HTML 내용은 바꾸지 않았다.

## 남은 것

- 404 페이지: Next.js 기본 화면이라 서식 일부가 막히고 영어로 나온다. 내용은 보인다.
- Amplify 환경에서는 확인하지 못했다. 스테이징에서 CSP 헤더가 1개인지, HTML이 캐시되지 않는지 확인해야 한다. 렌더링 비용 영향도 추정하지 않았다.
