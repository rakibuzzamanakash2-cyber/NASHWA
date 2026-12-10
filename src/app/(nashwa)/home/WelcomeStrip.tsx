import Link from "next/link";

// Shown at the top of the home page to people who are not signed in.
export default function WelcomeStrip() {
  return (
    <section className="card overflow-hidden flex shrink-0">
      <div className="gamcha w-5 sm:w-24 shrink-0" aria-hidden="true" />
      <div className="flex-1 px-4 py-3.5 sm:px-5 sm:py-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <div>
          <h1 className="text-lg sm:text-xl font-bold leading-tight text-balance">Buy from students on your campus</h1>
          <p className="text-sm text-muted">Food, crafts, clothes and services. Pay cash when you get them.</p>
        </div>
        <div className="flex gap-2 text-sm font-semibold">
          <Link href="/shops" className="px-3.5 py-2 rounded-lg border border-line hover:border-brand hover:text-brand transition-colors">
            See shops
          </Link>
          <Link href="/shop/create-shop" className="px-3.5 py-2 rounded-lg border border-line hover:border-brand hover:text-brand transition-colors">
            Open a shop
          </Link>
        </div>
      </div>
    </section>
  );
}
