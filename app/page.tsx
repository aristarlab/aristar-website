import { apps } from "@/lib/apps";
import { company } from "@/lib/company";
import AppIcon from "@/components/AppIcon";
import AppScreens from "@/components/AppScreens";
import PhoneShot from "@/components/PhoneShot";
import SiteFooter from "@/components/SiteFooter";
import SiteHeader from "@/components/SiteHeader";
import SiteTabs from "@/components/SiteTabs";

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main>
        <section className="hero wrap" id="top">
          <div className="hero-t">
            <h1>
              해 보고 싶은 것을
              <br />
              만드는 회사
            </h1>
            <p>
              {company.legalName}은 게임, 앱, 다양한 콘텐츠를 만들고 실험하는
              회사입니다.
            </p>
          </div>
          <div className="doors">
            {apps.map((app) => (
              <a className={`door ${app.theme}`} href={`#${app.id}`} key={app.id}>
                <span>
                  <AppIcon src={app.icon} />
                  <b>{app.name}</b>
                  <span>{app.tagline}</span>
                </span>
                <PhoneShot shot={app.hero} lazy={false} />
              </a>
            ))}
          </div>
        </section>

        {apps.map((app) => (
          <section className={`app ${app.theme}`} id={app.id} key={app.id}>
            <div className="wrap">
              <div className="intro">
                <div>
                  <div className="id">
                    <AppIcon src={app.icon} />
                    <div>
                      <h2>{app.name}</h2>
                      <p>{app.status}</p>
                    </div>
                  </div>
                  <p className="lead">{app.lead}</p>
                </div>
                <p className="get">
                  {app.actions.map((action) => (
                    <a className="btn" href={action.href} key={action.href}>
                      {action.label}
                    </a>
                  ))}
                </p>
              </div>
              <AppScreens app={app} />
              <div className="facts">
                <ul>
                  {app.facts.map((fact) => (
                    <li key={fact}>{fact}</li>
                  ))}
                </ul>
                <span className="links">
                  {app.detailHref && (
                    <a className="link" href={app.detailHref}>
                      자세히 보기
                    </a>
                  )}
                  <a className="link" href={app.privacy.href}>
                    {app.privacy.label}
                  </a>
                </span>
              </div>
            </div>
          </section>
        ))}

        <section className="company" id="contact">
          <div className="wrap">
            <div>
              <h2>
                보내주신 메시지는
                <br />
                모두 읽고 있습니다
              </h2>
              <a className="btn" href={`mailto:${company.email}`}>
                {company.email}
              </a>
            </div>
            <dl>
              <div>
                <dt>주소</dt>
                <dd>{company.address}</dd>
              </div>
              <div>
                <dt>운영시간</dt>
                <dd>{company.businessHours}</dd>
              </div>
              <div>
                <dt>설립</dt>
                <dd>{company.foundedAt}</dd>
              </div>
              <div>
                <dt>사업자등록번호</dt>
                <dd>{company.registrationNumber}</dd>
              </div>
            </dl>
          </div>
        </section>
      </main>
      <SiteFooter />
      <SiteTabs />
    </>
  );
}
