/** 앱 이름 옆에 놓는 장식용 아이콘. 이름이 바로 옆에 있어 alt는 비운다. */
export default function AppIcon({ src }: { src: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img className="icon" src={src} width={72} height={72} alt="" />
  );
}
