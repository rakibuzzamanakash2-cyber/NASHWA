import Link from "next/link";
import { btnPlain, btnPrimary } from "@/lib/buttons";

const STEPS = [
  { title: "Find something you like", text: "Browse student shops at your campus and beyond." },
  { title: "Order in a few taps", text: "The shop confirms your order and gets it ready." },
  { title: "Pay cash when it arrives", text: "No card or online payment needed." },
];

// Shown at the top of the home page to people who are not signed in:
// what Nashwa is, how buying works, and where to start
export default function WelcomeStrip() {
  return (
    <section className="card overflow-hidden flex">
      <div className="gamcha w-3 sm:w-28 shrink-0" aria-hidden="true" />
      <div className="flex-1 min-w-0 px-4 py-4 sm:px-6 sm:py-5 flex flex-col gap-4">
        <div>
          <h1 className="text-xl sm:text-3xl font-bold leading-tight text-balance">Buy from students on your campus</h1>
          <p className="mt-1 text-sm text-muted max-w-prose">
            Food, crafts, clothes and services from student shops at universities across Bangladesh.
          </p>
        </div>

        <ol className="grid gap-x-5 gap-y-2 sm:grid-cols-3">
          {STEPS.map((step, index) => (
            <li key={step.title} className="flex gap-2.5">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand/10 text-sm font-bold text-brand">
                {index + 1}
              </span>
              <span className="text-sm leading-snug">
                <span className="block font-semibold">{step.title}</span>
                <span className="hidden sm:block text-muted">{step.text}</span>
              </span>
            </li>
          ))}
        </ol>

        <div className="flex flex-wrap gap-2">
          <Link href="/shops" className={btnPrimary}>See shops</Link>
          <Link href="/shop/create-shop" className={btnPlain}>Open a shop</Link>
        </div>
      </div>
    </section>
  );
}
