# Starlane Tetherwing 개인정보처리방침·지원 페이지 공개

- 일자: 2026-12-07
- 지시자: CEO (게임 프로젝트 세션을 거쳐 전달, 게임 프로젝트 결정 D-48·D-49)
- 주관: IT본부 (웹사이트 게시) · 협조: 게임 프로젝트 세션 (문구·값 확정, 3.4절 정정 요청)
- 결론: 두 페이지를 aristar.io에 공개했고 HTTPS 200을 확인했습니다. 3.4절 정정(PR #7)과 그 뒤 정정(PR #8)도 공개됐습니다.

## 확정 주소

게임 앱 링크(`STATS_POLICY`)와 스토어 입력 칸에 넣는 값입니다.

- 개인정보처리방침: https://aristar.io/starlane-tetherwing-privacy
- 지원: https://aristar.io/starlane-tetherwing-support

## 한 것

### 1. 규칙 확인과 현황 파악

- 운영 사이트는 아직 GitHub Pages(`main` 루트, legacy 빌드)로 돌아갑니다. Next.js 코드는 main에 있지만 Amplify 배포 전이라 운영에 쓰이지 않습니다.
- GitHub Pages는 `<이름>.html`을 확장자 없는 주소 `/<이름>`로도 응답합니다. 기존 `/privacy`가 200으로 열리는 것으로 확인했습니다.

### 2. CEO 결정 (`docs/decisions/2026-12-07-starlane-tetherwing-pages.md`)

- 시행일: 2026-12-07 (공개하는 날)
- 주소: `/starlane-tetherwing-privacy` · `/starlane-tetherwing-support`
- 모양: 원본 그대로 (사이트 머리글·바닥글과 외부 폰트를 더하지 않음)
- 커밋·푸시·PR 진행 승인, 그 뒤 PR #6 병합·공개 승인

### 3. PR #6 — 페이지 추가 (aristarlab/aristar-website#6, 병합 커밋 `49c7e96`)

- 게임 프로젝트 `tools/web/fill-pages.mjs --date 2026-12-07`로 빈칸을 채운 사본을 만들었습니다. 종료 코드는 0, 남은 자리표시는 0이었습니다.
- 본문 문장은 그대로 두었습니다. 두 페이지가 서로 가리키는 상대 링크 4곳만 새 주소로 바꿨습니다.
  - 그대로 두면 지원 페이지의 "개인정보처리방침" 링크가 회사의 다른 앱 방침(`/privacy.html`)으로 연결됩니다.
- 레포 루트에 두 파일을 두었습니다. 지금 운영 중인 GitHub Pages가 이 파일로 응답합니다.
- Next.js·Amplify 전환 뒤에도 같은 주소로 열리도록 준비했습니다.
  - 같은 사본을 `public/`에 두었습니다.
  - `next.config.ts`에 확장자 없는 주소용 rewrite를 넣었습니다.
  - 두 경로에만 좁은 CSP(`default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`)를 씌웠습니다. 사이트 공통 CSP는 인라인 스타일을 막기 때문입니다.
- `_config.yml`의 공개 파일 목록 주석을 갱신했습니다.

### 4. PR #7 — 3.4절 문장 정정 (aristarlab/aristar-website#7, 병합 커밋 `1674e388`)

- 게임 프로젝트 세션이 요청했습니다.
- 공개된 3.4절 "When / 시점" 문장은 "Google 광고 동의 양식에서 동의하면 통계를 보낸다"로 읽혔습니다.
- 실제 게임은 게임 프로젝트 결정 D-47에 따라, 그 양식이 뜨는 지역에서는 무엇을 고르든 통계를 보내지 않습니다. 그래서 문장을 실제 동작에 맞췄습니다.
- 두 사본(루트·`public/`)에서 각각 2줄(영어 113행, 한국어 242행)만 바꿨습니다. 문장은 게임 프로젝트가 고친 원본과 글자 단위로 같습니다.
- 병합은 CEO 지시로 게임 프로젝트 세션이 했습니다(2026-12-07 11:25 UTC). 이 세션은 공개된 결과만 다시 확인했습니다.

### 5. 그 뒤 변경 — PR #8 (이 세션 밖, aristarlab/aristar-website#8, 병합 커밋 `a42b300`)

- 3.4절 자동 이벤트 목록에 Firebase 광고 자동 이벤트 4종(`ad_query`·`ad_impression`·`ad_exposure`·`adunit_exposure`)을 더한 정정입니다. 아이폰 기기 시험에서 확인된 SDK 자동 송신에 맞춘 것입니다.
- 다른 세션이 만들고 2026-12-07 13:49 UTC에 병합했습니다. 이 세션은 만들거나 병합하지 않았습니다.
- 2026-12-13에 이 세션이 확인한 결과: Pages 빌드 `built`(`a42b300`), 두 주소 HTTPS 200, 공개된 파일 = 현재 main 파일.

## 안 한 것과 이유

- **DNS·MX·메일 라우팅**: 건드리지 않았습니다. 범위 밖이고 금지 사항입니다.
- **기존 `/privacy`, `/terms`, `app-ads.txt`**: 바꾸지 않았습니다. 다른 앱용 방침이고 외부(Google Play·AdMob)가 참조 중입니다.
- **Amplify 환경에서의 확인**: 하지 못했습니다. Amplify 배포가 아직 없어서, rewrite와 CSP 덮어쓰기는 로컬 `next start`에서만 확인했습니다.
- **방침 내용이 실제 앱 동작과 맞는지 대조**: 하지 않았습니다. 게임 프로젝트(정보보호 R2·R3) 몫이라 이 저장소 범위 밖입니다. 게임 쪽 `web/README.md` §6의 확인 항목도 마찬가지입니다.
- **외부 변호사 검토**: 하지 않았습니다. CEO가 생략하기로 결정했습니다(게임 프로젝트 D-49).

## 검증 결과

### PR #6 (병합 전, 로컬)

| 항목 | 결과 |
|---|---|
| `npm run typecheck` | 통과 |
| `npm run lint` | 통과. 경고 1건은 기존 `app/layout.tsx` 폰트 경고(이번 변경과 무관) |
| `npm run build` | 통과 (7개 페이지 생성, 첫 로드 JS 103 kB) |
| `next start` 새 주소 4개 (확장자 유무) | 모두 200, 새 CSP 적용 |
| `next start` 기존 `/privacy.html` `/terms.html` `/app-ads.txt` `/` | 모두 200 |
| 휴대폰 폭 360 px (두 페이지) | 문서 스크롤 폭 360, 화면 밖으로 나가는 요소 0 |
| 외부 스크립트·폰트·iframe | 0 (`grep`) |

### PR #6 (공개 후, aristar.io)

| 항목 | 결과 |
|---|---|
| GitHub Pages 빌드 | `built`, 커밋 `49c7e96` |
| 새 주소 4개 (확장자 유무) | 모두 HTTPS 200 |
| `http://` 접속 | `https://`로 301 이동 |
| 기존 `/privacy.html` `/terms.html` `/app-ads.txt` `/` | 모두 200 |
| 내부 경로 `/docs/...`, `/public/...` | 404 (공개 안 됨) |
| 공개된 파일과 준비한 사본 | 바이트 단위로 같음 (`cmp`) |
| 시행일 표시 | 영어·한국어 모두 2026-12-07 |

### PR #7

| 항목 | 결과 |
|---|---|
| 바뀐 줄 | 파일당 2줄, 그 밖 0 (`git diff`) |
| 게임 프로젝트 원본과 비교 | 상대 링크 1곳만 다름 (공개 주소를 유지하려고 일부러 둔 차이) |
| 루트 사본과 `public/` 사본 | 같음 (`cmp`) |
| typecheck · lint · build | 모두 종료 코드 0 (lint 경고는 기존 1건) |
| 공개 후 GitHub Pages 빌드 | `built`, 커밋 `1674e388` |
| 공개 후 두 주소 | HTTPS 200 |
| 공개 후 문장 | 새 3.4절 문장 영어·한국어 모두 있음, 옛 문장 0, 공개 파일 = PR 파일 |

## 산출물

- `starlane-tetherwing-privacy.html`, `starlane-tetherwing-support.html` (레포 루트, GitHub Pages 운영본)
- `public/starlane-tetherwing-privacy.html`, `public/starlane-tetherwing-support.html` (Next.js용 같은 사본)
- `next.config.ts` (rewrite, 두 경로 전용 CSP)
- `_config.yml` (공개 목록 주석)
- `docs/decisions/2026-12-07-starlane-tetherwing-pages.md`
- 이 보고서

## 다음 할 일

- **문구나 값을 바꿀 때**: (PR #7·#8이 이 방식) 게임 프로젝트 원본과 `fill-pages.mjs`를 먼저 고치고 사본을 다시 만듭니다. 이 저장소에서는 루트와 `public/` 두 사본을 함께 바꾸고, 상대 링크는 공개 주소로 맞춰 PR로 올립니다.
- **Amplify 스테이징을 만들 때**: 두 주소가 200으로 열리는지, 인라인 스타일이 적용되는지(CSP 덮어쓰기) 확인합니다.
- **이번 작업 중 발견한 기존 문제 (Next.js 전환 때 처리할 것)**:
  - 확장자 없는 `/privacy`·`/terms`: 지금 GitHub Pages에서는 열리지만, 로컬 `next start`에서는 404입니다(확인함, `.html` 주소는 200). 전환 전에 rewrite가 필요합니다.
  - 기존 `public/privacy.html`·`public/terms.html`은 인라인 `<style>`을 쓰는데, 사이트 공통 CSP의 `style-src`에는 `'unsafe-inline'`이 없어 이 스타일이 막힙니다. 설정을 읽고 판단한 것이고 브라우저 화면으로는 확인하지 않았습니다.
