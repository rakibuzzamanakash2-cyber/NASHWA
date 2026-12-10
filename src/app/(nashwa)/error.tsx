"use client";

import { useEffect } from "react";
import StatusPage from "@/components/StatusPage";

export default function ErrorPage({ error }: { error: Error & { digest?: string } }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <StatusPage title="Something went wrong" text="Please try again. If it keeps happening, come back a little later.">
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="px-5 py-2.5 border border-[#BA5B55] text-[#BA5B55] text-xs font-bold cursor-pointer"
      >
        Try again
      </button>
    </StatusPage>
  );
}
