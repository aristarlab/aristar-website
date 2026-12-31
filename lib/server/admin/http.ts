import "server-only";
import { z } from "zod";

const TIMEOUT_MS = 10_000;

/** 화면에 보여도 되는 문장만 담는다. 응답 본문이나 주소는 넣지 않는다. */
export class SourceError extends Error {
  status?: number;
  constructor(message: string, status?: number) {
    super(message);
    this.status = status;
  }
}

function messageFor(status: number): string {
  if (status === 400) return "요청이 거부됐습니다. 연결 값(ID·키)을 확인하세요.";
  if (status === 401) return "인증에 실패했습니다. 키나 승인이 만료됐을 수 있습니다.";
  if (status === 403) return "권한이 없습니다. 계정에 준 권한을 확인하세요.";
  if (status === 404) return "대상을 찾지 못했습니다. 앱이나 속성 ID를 확인하세요.";
  if (status === 429) return "호출 한도를 넘었습니다. 잠시 뒤 다시 여세요.";
  return `외부 서비스가 오류로 답했습니다(${status}).`;
}

/** Google은 호출 한도를 넘겨도 403으로 답할 때가 있다. 정해진 사유 코드만 꺼낸다. */
const errorSchema = z.object({
  error: z.object({ errors: z.array(z.object({ reason: z.string() })).min(1) }),
});
async function reasonOf(response: Response): Promise<string> {
  const parsed = errorSchema.safeParse(await response.json().catch(() => null));
  const reason = parsed.data?.error.errors[0].reason ?? "";
  return /^[A-Za-z]{1,40}$/.test(reason) ? reason : "";
}

/** 시간 제한이 있고, 읽기 요청만 한 번 더 시도한다. 응답은 캐시하지 않는다. */
export async function request(
  source: string,
  url: string,
  init: RequestInit = {},
): Promise<Response> {
  const attempts = !init.method || init.method === "GET" ? 2 : 1;
  for (let attempt = 1; ; attempt++) {
    let response: Response | null = null;
    try {
      response = await fetch(url, {
        ...init,
        cache: "no-store",
        redirect: "error",
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch {
      // 아래에서 재시도하거나 오류로 바꾼다.
    }
    if (response?.ok) return response;
    if (attempt < attempts && (!response || response.status >= 500)) continue;
    const reason = response?.status === 403 ? await reasonOf(response) : "";
    console.error(`[admin] ${source} 실패: ${response?.status ?? "응답 없음"} ${reason}`.trim());
    const status = /ratelimitexceeded/i.test(reason) ? 429 : response?.status;
    throw new SourceError(
      status ? messageFor(status) : "외부 서비스에 연결하지 못했습니다.",
      status,
    );
  }
}

export async function fetchJson<T extends z.ZodType>(
  source: string,
  url: string,
  schema: T,
  init?: RequestInit,
): Promise<z.infer<T>> {
  const response = await request(source, url, init);
  const parsed = schema.safeParse(await response.json().catch(() => null));
  if (!parsed.success) {
    console.error(`[admin] ${source} 실패: 예상과 다른 응답 형식`);
    throw new SourceError("외부 서비스의 응답 형식이 예상과 다릅니다.");
  }
  return parsed.data;
}
