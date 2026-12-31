import type { Source } from "./source";

const TTL_MS = 60 * 60 * 1000;
const entries = new Map<string, { until: number; value: Promise<Source<unknown>> }>();

/**
 * 하루 한 번 바뀌는 스토어 집계 숫자만 서버 메모리에 한 시간 둔다.
 * 성공한 결과만 남긴다. 리뷰와 메일처럼 사람이 쓴 내용에는 쓰지 않는다.
 */
export function cachedHour<T>(key: string, run: () => Promise<Source<T>>): Promise<Source<T>> {
  const hit = entries.get(key);
  if (hit && hit.until > Date.now()) return hit.value as Promise<Source<T>>;
  const value = run();
  entries.set(key, { until: Date.now() + TTL_MS, value });
  const drop = () => {
    if (entries.get(key)?.value === value) entries.delete(key);
  };
  value.then((source) => source.state !== "ok" && drop(), drop);
  return value;
}
