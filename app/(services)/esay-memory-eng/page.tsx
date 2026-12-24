import type { Metadata } from "next";
import { company } from "@/lib/company";
import { wordApp } from "@/lib/apps";
import AppIcon from "@/components/AppIcon";
import AppScreens from "@/components/AppScreens";
import SiteFooter from "@/components/SiteFooter";
import SiteHeader from "@/components/SiteHeader";
import SiteTabs from "@/components/SiteTabs";

const SLUG = "esay-memory-eng";

export async function generateMetadata(): Promise<Metadata> {
  const title = `${wordApp.name} — ${company.legalName}`;
  const description =
    "쉬운암기는 내 교재의 단어로 단어장을 만들고 외우는 영어 단어 앱입니다. 사진으로 단어를 추가하고, 카드로 훑어본 뒤 O/X 퀴즈로 확인하고, 틀린 단어만 모아 다시 복습합니다.";
  const url = `https://${company.domain}/${SLUG}`;

  return {
    title,
    description,
    openGraph: { title, description, url },
    alternates: { canonical: url },
  };
}

export default function EsayMemoryEngPage() {
  return (
    <>
      <SiteHeader basePath="/" />
      <main>
        <section className="app word" id="top">
          <div className="wrap">
            <div className="intro">
              <div>
                <div className="id">
                  <AppIcon src={wordApp.icon} />
                  <div>
                    <h1 className="app-name">{wordApp.name}</h1>
                    <p>{wordApp.status}</p>
                  </div>
                </div>
                <p className="lead">{wordApp.lead}</p>
              </div>
              <p className="get">
                {wordApp.actions.map((action) => (
                  <a className="btn" href={action.href} key={action.href}>
                    {action.label}
                  </a>
                ))}
              </p>
            </div>
          </div>
        </section>

        <div className="wrap">
          <section className="problem">
            <h2 className="section-title">문제와 해법</h2>
            <p>
              시험을 준비할 때 외워야 할 단어는 이미 내 교재에 있습니다. 그
              단어를 앱에 하나씩 옮겨 적는 일이 번거로울 뿐입니다.
            </p>
            <p>
              쉬운암기는 교재 사진에서 단어와 뜻을 읽어 단어장을 만들고, 퀴즈에서
              틀린 단어만 모아 다시 보여줍니다. 어제 틀린 단어, 최근 7일과 30일
              동안 틀린 단어를 골라 복습할 수 있습니다.
            </p>
          </section>

          <section className="features">
            <h2 className="section-title">핵심 기능</h2>
            <AppScreens app={wordApp} />
          </section>

          <section className="contact" id="contact">
            <h2>쓰다가 불편한 점이 있으신가요?</h2>
            <a
              className="btn"
              href={`mailto:${company.email}?subject=%5Besay-memory-eng%5D%20%EB%AC%B8%EC%9D%98`}
            >
              {company.email}
            </a>
            <p className="hours">
              {company.address}
              <br />
              {company.businessHours}
            </p>
          </section>
        </div>
      </main>
      <SiteFooter />
      <SiteTabs basePath="/" />
    </>
  );
}
