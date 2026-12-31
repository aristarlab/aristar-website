import "server-only";
import { SourceError } from "./http";

/** 모든 외부 데이터의 상태. 화면은 이 세 가지를 반드시 구분해서 보여준다. */
export type Source<T> =
  | { state: "disconnected"; missing: string[] }
  | { state: "error"; message: string }
  | { state: "ok"; data: T };

export async function load<T>(
  env: string[],
  run: (values: string[]) => Promise<T>,
): Promise<Source<T>> {
  const values = env.map((name) => process.env[name]?.trim() ?? "");
  const missing = env.filter((_, i) => !values[i]);
  if (missing.length > 0) return { state: "disconnected", missing };
  try {
    return { state: "ok", data: await run(values) };
  } catch (error) {
    if (error instanceof SourceError)
      return { state: "error", message: error.message };
    console.error(
      `[admin] 처리 실패: ${error instanceof Error ? error.name : "알 수 없음"}`,
    );
    return {
      state: "error",
      message: "처리하지 못했습니다. 키 형식이 맞는지 확인하세요.",
    };
  }
}

/** 환경변수 한 줄에 넣은 개인키의 \n 표기를 실제 줄바꿈으로 되돌린다. */
export const pem = (value: string) => value.replace(/\\n/g, "\n");
