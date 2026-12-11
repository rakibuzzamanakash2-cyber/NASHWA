import StatusPage from "@/components/StatusPage";
import { getT } from "@/i18n/server";

export default async function NotFound() {
  const t = await getT();
  return <StatusPage title={t.status.pageNotFound} text={t.status.pageNotFoundText} />;
}
