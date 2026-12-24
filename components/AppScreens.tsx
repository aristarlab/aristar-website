import type { AppIntro } from "@/lib/apps";
import PhoneShot from "@/components/PhoneShot";

/** 기능 하나에 실제 화면 하나. 좁은 화면에서는 옆으로 넘겨 본다. */
export default function AppScreens({ app }: { app: AppIntro }) {
  return (
    <ol className="screens" tabIndex={0} aria-label={app.featuresLabel}>
      {app.features.map((feature) => (
        <li key={feature.title}>
          <div>
            <h3>{feature.title}</h3>
            <p>{feature.body}</p>
          </div>
          <PhoneShot shot={feature} />
        </li>
      ))}
    </ol>
  );
}
