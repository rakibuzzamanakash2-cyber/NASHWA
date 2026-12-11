import SiteFooter from "@/components/SiteFooter";

interface PageShellProps {
  title: React.ReactNode;
  text?: React.ReactNode;
  action?: React.ReactNode;
  narrow?: boolean;
  children: React.ReactNode;
}

// The scrolling area, width and heading shared by the simple pages.
export default function PageShell({ title, text, action, narrow, children }: PageShellProps) {
  return (
    <div className="flex-1 min-w-0 min-h-0 overflow-y-auto custom-scrollbar">
      <div className={`mx-auto w-full px-2 py-3 md:px-4 md:py-5 flex flex-col gap-5 ${narrow ? "max-w-2xl" : "max-w-6xl"}`}>
        <header className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
          <div className="min-w-0">
            <h1 className="text-2xl md:text-3xl font-bold leading-tight">{title}</h1>
            {text && <p className="mt-1 text-sm text-muted max-w-prose">{text}</p>}
          </div>
          {action}
        </header>
        {children}
        <SiteFooter />
      </div>
    </div>
  );
}

export function EmptyState({ title, text, children }: { title: string; text?: string; children?: React.ReactNode }) {
  return (
    <div className="card px-6 py-12 text-center">
      <p className="text-base font-bold">{title}</p>
      {text && <p className="mt-1 text-sm text-muted">{text}</p>}
      {children && <div className="mt-4 flex justify-center gap-2">{children}</div>}
    </div>
  );
}
