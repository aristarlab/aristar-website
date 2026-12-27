/**
 * 메인 페이지에서 화면과 함께 소개하는 앱.
 * 문구를 바꿀 때는 운영 중인 정적 `index.html`도 같이 바꾼다 (Amplify 전환 전까지).
 * `img/`와 `public/img/`는 같은 사본이다.
 */
export type AppShot = { image: string; alt: string };

export type AppFeature = AppShot & { title: string; body: string };

export type AppIntro = {
  id: string;
  theme: "word" | "game";
  name: string;
  tabName: string;
  tagline: string;
  status: string;
  lead: string;
  icon: string;
  hero: AppShot;
  actions: { label: string; href: string }[];
  featuresLabel: string;
  features: AppFeature[];
  facts: string[];
  privacy: { label: string; href: string };
  detailHref?: string;
};

export const wordStoreLinks = [
  {
    label: "Google Play에서 받기",
    href: "https://play.google.com/store/apps/details?id=com.ezmemory.www.esay_memory_eng",
  },
  {
    label: "App Store에서 받기",
    href: "https://apps.apple.com/kr/app/id6786281385",
  },
];

export const wordApp: AppIntro = {
  id: "esay-memory-eng",
  theme: "word",
  name: "쉬운암기",
  tabName: "쉬운암기",
  tagline: "내 교재로 만드는 영어 단어장",
  status: "출시됨 · Android, iOS",
  lead: "내 교재의 단어로 단어장을 만들고, 틀린 단어만 모아 다시 외우는 영어 단어 앱입니다.",
  icon: "/img/word-icon.jpg",
  hero: {
    image: "/img/word-home.jpg",
    alt: "쉬운암기 홈 화면. 오늘 복습할 단어 17개와 단어장 목록",
  },
  actions: wordStoreLinks,
  featuresLabel: "쉬운암기 사용 순서",
  features: [
    {
      title: "교재를 찍어 단어 추가",
      body: "사진에서 단어와 뜻을 읽어 옵니다. 저장하기 전에 고칠 수 있습니다.",
      image: "/img/word-camera.jpg",
      alt: "사진에서 읽은 단어와 뜻 목록을 고치는 화면",
    },
    {
      title: "카드로 훑어보기",
      body: "단어와 뜻을 한 장에 보여주고, 자동으로 넘어갑니다.",
      image: "/img/word-card.jpg",
      alt: "단어 카드 화면. negotiate, 협상하다",
    },
    {
      title: "O/X 퀴즈로 확인",
      body: "알면 O, 모르면 X. 시간이 지나면 오답으로 기록합니다.",
      image: "/img/word-quiz.jpg",
      alt: "negotiate의 뜻을 아는지 O와 X로 답하는 화면",
    },
    {
      title: "학습량과 정답률 보기",
      body: "7일, 30일, 전체 기간으로 나눠 볼 수 있습니다.",
      image: "/img/word-stats.jpg",
      alt: "학습 횟수, 정답률, 일별 학습량을 보여주는 통계 화면",
    },
  ],
  facts: ["가입 없이 시작", "학습 기록은 기기에만 저장"],
  privacy: { label: "개인정보 처리방침", href: "/esay-memory-eng-privacy" },
  detailHref: "/esay-memory-eng",
};

export const gameApp: AppIntro = {
  id: "starlane-tetherwing",
  theme: "game",
  name: "Starlane Tetherwing",
  tabName: "게임",
  tagline: "적을 내 편으로 만드는 슈팅",
  status: "모바일 게임 · Android, iOS",
  lead: "적을 기절시켜 견인하면 내 편대의 윙맨이 되는 슈팅 게임입니다.",
  icon: "/img/game-icon.jpg",
  hero: {
    image: "/img/game-squad.jpg",
    alt: "윙맨 편대가 하늘 레인을 나는 게임 화면",
  },
  actions: [{ label: "게임 지원", href: "/starlane-tetherwing-support" }],
  featuresLabel: "Starlane Tetherwing 게임 방법",
  features: [
    {
      title: "기절한 적 견인하기",
      body: "금색 표식 적을 쏘아 기절시키고, 곁에 머물러 포획합니다.",
      image: "/img/game-tether.jpg",
      alt: "기절한 적을 원 안에 넣고 견인하는 화면",
    },
    {
      title: "윙맨 편대 짜기",
      body: "포획한 적은 쓰던 무기를 이제 내 편에서 쏩니다.",
      image: "/img/game-squad.jpg",
      alt: "윙맨 다섯 기와 함께 나는 화면",
    },
    {
      title: "업그레이드 고르기",
      body: "웨이브 사이마다 세 장 중 한 장을 고릅니다.",
      image: "/img/game-upgrade.jpg",
      alt: "보조 분사기, 확장 격납고, 기체 수리 중 하나를 고르는 화면",
    },
    {
      title: "보스와 싸우기",
      body: "보스 열 종은 싸우는 동안 공격이 바뀝니다.",
      image: "/img/game-boss.jpg",
      alt: "편대가 주황색 보스와 싸우는 화면",
    },
  ],
  facts: [
    "로그인 없이 시작",
    "진행 상황은 기기에만 저장",
    "통계는 동의한 경우에만",
  ],
  privacy: { label: "개인정보처리방침", href: "/starlane-tetherwing-privacy" },
};

export const apps = [wordApp, gameApp];
