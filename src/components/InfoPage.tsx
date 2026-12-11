import SiteFooter from "@/components/SiteFooter";

interface InfoPageProps {
  title: string;
  updated: string;
  sections: { heading: string; text: string }[];
}

export default function InfoPage({ title, updated, sections }: InfoPageProps) {
  return (
    <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar">
      <article className="mx-auto max-w-3xl bg-white border border-line rounded-2xl p-8 flex flex-col gap-6">
        <header>
          <h1 className="text-2xl font-bold text-[#1a1a1a]">{title}</h1>
          <p className="mt-1 text-xs text-muted">Last updated: {updated}</p>
        </header>
        {sections.map((section) => (
          <section key={section.heading}>
            <h2 className="text-sm font-bold text-[#1a1a1a]">{section.heading}</h2>
            <p className="mt-1 text-sm leading-relaxed text-[#555]">{section.text}</p>
          </section>
        ))}
      </article>
      <div className="mx-auto max-w-3xl px-2">
        <SiteFooter />
      </div>
    </div>
  );
}
