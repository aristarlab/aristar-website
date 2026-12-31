import "server-only";
import { apps } from "@/lib/apps";

/** 관리 대상 앱. 이름과 아이콘은 lib/apps.ts, 스토어 식별자는 여기 한 곳에 둔다. */
const storeIds: Record<
  string,
  { note: string; appStoreId: string; ga4Env: string; playPackage: string }
> = {
  "esay-memory-eng": {
    note: "Android, iOS",
    appStoreId: "6786281385",
    ga4Env: "GA4_PROPERTY_ESAY_MEMORY_ENG",
    playPackage: "com.ezmemory.www.esay_memory_eng",
  },
  "starlane-tetherwing": {
    note: "이용자는 통계에 동의한 경우만 집계",
    appStoreId: "6846690867",
    ga4Env: "GA4_PROPERTY_STARLANE_TETHERWING",
    playPackage: "com.godatgames.starlanetetherwing",
  },
};

export const products = apps.flatMap((app) => {
  const ids = storeIds[app.id];
  return ids
    ? [{ id: app.id, name: app.name, icon: app.icon, theme: app.theme, ...ids }]
    : [];
});

export type Product = (typeof products)[number];
export const getProduct = (id: string) => products.find((p) => p.id === id);
