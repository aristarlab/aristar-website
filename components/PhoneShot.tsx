import type { AppShot } from "@/lib/apps";

/**
 * 휴대폰 틀 안의 실제 앱 화면.
 * next/image는 인라인 style을 넣어 사이트 CSP(style-src)에 막히므로 <img>를 쓴다.
 */
export default function PhoneShot({
  shot,
  lazy = true,
}: {
  shot: AppShot;
  lazy?: boolean;
}) {
  return (
    <span className="phone">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        loading={lazy ? "lazy" : undefined}
        src={shot.image}
        width={640}
        height={1391}
        alt={shot.alt}
      />
    </span>
  );
}
