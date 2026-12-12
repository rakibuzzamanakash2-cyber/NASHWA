import type { Metadata } from "next";
import Link from "next/link";
import PageShell from "@/components/PageShell";
import { REPORTS_TO_HIDE } from "@/lib/communityModeration";
import { getT } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: `${t.community.rules} - Nashwa` };
}

// What's expected on the community boards, and how they're looked after
export default async function RulesPage() {
  const t = await getT();
  const rules = [
    [t.community.rule1Title, t.community.rule1],
    [t.community.rule2Title, t.community.rule2],
    [t.community.rule3Title, t.community.rule3],
    [t.community.rule4Title, t.community.rule4],
    [t.community.rule5Title, t.community.rule5(REPORTS_TO_HIDE)],
  ];
  return (
    <PageShell title={t.community.rules} text={t.community.rulesIntro} narrow>
      <div className="card divide-y divide-line">
        {rules.map(([title, text]) => (
          <section key={title} className="px-4 py-4 md:px-5">
            <h2 className="text-base font-bold">{title}</h2>
            <p className="mt-1 text-sm max-w-prose">{text}</p>
          </section>
        ))}
      </div>
      <Link href="/community" className="w-fit text-sm text-brand hover:underline">{t.community.backToBoard}</Link>
    </PageShell>
  );
}
