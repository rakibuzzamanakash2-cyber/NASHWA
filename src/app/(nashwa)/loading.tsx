import { getT } from "@/i18n/server";

export default async function Loading() {
  const t = await getT();
  return (
    <div role="status" className="flex-1 flex items-center justify-center">
      <div className="w-8 h-8 border-2 border-brand border-t-transparent rounded-full animate-spin" />
      <span className="sr-only">{t.common.loading}</span>
    </div>
  );
}
