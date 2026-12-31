import "server-only";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";
import { z } from "zod";

// 분류 기준의 단일 출처는 ops/voc/taxonomy.yml이다. 여기에 기준을 다시 적지 않는다.
const schema = z.object({
  mailbox: z.string(),
  subject_tag: z.object({ pattern: z.string() }),
  businesses: z.array(
    z.object({
      slug: z.string(),
      name: z.string(),
      keywords: z.array(z.string()).default([]),
    }),
  ),
  routes: z.array(
    z.object({
      match: z.object({
        to: z.string().optional(),
        from: z.string().optional(),
        from_domain: z.string().optional(),
      }),
      business: z.string().optional(),
      types: z.array(z.string()).default([]),
    }),
  ),
  types: z.array(
    z.object({
      label: z.string(),
      keywords: z.array(z.string()),
      in_notices: z.boolean().default(false),
    }),
  ),
  statuses: z.array(z.string()).min(1),
});

export const UNCLASSIFIED = "unclassified";
const TYPE_PREFIX = "유형/";
const NOTICE = "알림";

/** 확인할 일이 없는 자동 메일. 법무나 심사가 함께 붙은 것은 놓치지 않도록 빼지 않는다. */
export const isNotice = ({ types }: { types: string[] }) =>
  types.length === 1 && types[0] === NOTICE;

let cached: z.infer<typeof schema> | undefined;
export function taxonomy() {
  cached ??= schema.parse(
    parse(readFileSync(join(process.cwd(), "ops/voc/taxonomy.yml"), "utf8")),
  );
  return cached;
}

export const businessName = (slug: string) =>
  taxonomy().businesses.find((b) => b.slug === slug)?.name ?? slug;

/** 영문 키워드는 낱말 단위로 찾는다. 'EA'가 'please' 안에서 걸리지 않게 한다. */
function includesWord(text: string, keyword: string): boolean {
  if (!/^[a-z0-9 ]+$/.test(keyword)) return text.includes(keyword);
  return new RegExp(`(?<![a-z0-9])${keyword}(?![a-z0-9])`).test(text);
}

export function classify(mail: {
  subject: string;
  text: string;
  from: string;
  to: string;
}): { business: string; types: string[] } {
  const { businesses, routes, types, subject_tag } = taxonomy();
  const text = `${mail.subject}\n${mail.text}`.toLowerCase();
  const has = (keywords: string[], where = text) =>
    keywords.some((keyword) => includesWord(where, keyword.toLowerCase()));

  const sentBy = routes.filter(({ match }) => match.from?.toLowerCase() === mail.from.toLowerCase());
  const byDomainOrAlias = routes.filter(({ match }) => {
    if (match.to) return mail.to.toLowerCase().includes(match.to.toLowerCase());
    const domain = sentBy.length > 0 ? undefined : match.from_domain?.toLowerCase();
    const sender = mail.from.toLowerCase().split("@").pop() ?? "";
    return domain ? sender === domain || sender.endsWith(`.${domain}`) : false;
  });

  const matchedRoutes = [...sentBy, ...byDomainOrAlias];
  const routeTypes = matchedRoutes.flatMap((r) => r.types);

  const tag = new RegExp(subject_tag.pattern).exec(mail.subject)?.groups?.slug;
  const byKeyword = businesses.filter((b) => has(b.keywords));
  const business =
    businesses.find((b) => b.slug === tag)?.slug ??
    matchedRoutes.find((r) => r.business)?.business ??
    // 여러 사업에 걸치면 추측하지 않고 미분류로 둔다.
    (byKeyword.length === 1 ? byKeyword[0].slug : UNCLASSIFIED);

  // 자동 메일은 안내 문구에 '결제', '지원', '개인정보'가 흔해 제목에서 in_notices 유형만 본다.
  const byType = routeTypes.includes(NOTICE)
    ? types.filter((t) => t.in_notices && has(t.keywords, mail.subject.toLowerCase()))
    : types.filter((t) => has(t.keywords));
  const found = new Set([...routeTypes, ...byType.map((t) => t.label.replace(TYPE_PREFIX, ""))]);
  return { business, types: [...found] };
}
