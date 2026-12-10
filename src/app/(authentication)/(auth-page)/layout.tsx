import Link from "next/link";

// The frame around the sign-in and sign-up pages
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh flex flex-col lg:flex-row">
      <div className="gamcha h-16 lg:h-auto lg:w-64 xl:w-80 shrink-0" aria-hidden="true" />
      <div className="flex-1 flex flex-col px-3 pb-6">
        <div className="flex-1 lg:flex lg:items-center">{children}</div>
        <p className="text-center text-sm">
          <Link href="/" className="text-muted hover:text-brand hover:underline">Look around without an account</Link>
        </p>
      </div>
    </div>
  );
}
