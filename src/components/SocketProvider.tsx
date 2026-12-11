"use client";

import { useEffect } from "react";
import { setLiveUser } from "@/lib/socket-client";
import { useAuthStore } from "@/zustand/authStore";

// Live updates follow whoever is signed in: on after login, off after logout,
// and started again for the new person after switching account.
export default function SocketProvider({ children }: { children: React.ReactNode }) {
  const uid = useAuthStore((s) => s.user?.uid ?? null);

  useEffect(() => {
    setLiveUser(uid);
  }, [uid]);

  return <>{children}</>;
}
