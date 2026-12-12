import Navbar from "./navbar/Navbar";
import BottomNav from "./navbar/BottomNav";
import { authMe } from "@/app/(authentication)/lib/authMe";
import { redirect } from "next/navigation";
import { getCampus } from "@/lib/campus";

export default async function NashwaLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [{ user, clearCookies }, campus] = await Promise.all([authMe(), getCampus()]);
  if (clearCookies) redirect("/api/clear-cookie");

  return (
    <div
      className="flex flex-col h-dvh overflow-hidden"
      suppressHydrationWarning
    >
      <Navbar user={user} />
      <main className="flex-1 flex min-h-0 px-2 py-2 md:px-5 md:py-4">{children}</main>
      <BottomNav campusUid={campus?.university_uid ?? null} />
    </div>
  );
}
