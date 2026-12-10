import Link from "next/link";

interface StatusPageProps {
  title: string;
  text: string;
  children?: React.ReactNode;
}

export default function StatusPage({ title, text, children }: StatusPageProps) {
  return (
    <div className="flex-1 w-full min-h-[60vh] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white border border-[#eaeaea] rounded-2xl p-8 text-center flex flex-col items-center gap-3">
        <h1 className="text-xl font-bold text-[#1a1a1a]">{title}</h1>
        <p className="text-sm text-[#787878]">{text}</p>
        <div className="flex flex-wrap justify-center gap-3 mt-2">
          {children}
          <Link
            href="/"
            className="px-5 py-2.5 bg-[#BA5B55] border border-[#BA5B55] text-white text-xs font-bold hover:bg-white hover:text-[#BA5B55] transition-colors"
          >
            Go to home
          </Link>
        </div>
      </div>
    </div>
  );
}
