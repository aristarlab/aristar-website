import { company } from "@/lib/company";
import { apps } from "@/lib/apps";

/**
 * 메인 페이지와 서비스 소개 페이지가 공유하는 머리글.
 *
 * - `basePath`: 로고와 앱 링크에 적용된다. 서비스 페이지는 `basePath="/"`를 넘겨
 *   메인 페이지 앵커로 보낸다. 메인 페이지는 기본값(빈 문자열)으로 같은 페이지 안에서 스크롤한다.
 * - "회사·문의"는 항상 현재 페이지의 `#contact`로 간다. 서비스 페이지의 `#contact`에는
 *   사업 태그가 붙은 mailto가 있어, 다른 곳으로 보내면 VOC 자동 분류 전제가 깨진다.
 */
export default function SiteHeader({ basePath = "" }: { basePath?: string }) {
  return (
    <header className="head">
      <div className="wrap">
        <a className="name" href={`${basePath}#top`}>
          {company.legalName}
        </a>
        <nav aria-label="주 메뉴">
          {apps.map((app) => (
            <a key={app.id} href={`${basePath}#${app.id}`}>
              {app.name}
            </a>
          ))}
          <a href="#contact">회사·문의</a>
        </nav>
      </div>
    </header>
  );
}
