"use client";

import { useEffect, useRef } from "react";
import { connectSocket, reconnectSocket } from "@/lib/socket-client";
import { useAuthStore } from "@/zustand/authStore";

export default function SocketProvider({ children }: { children: React.ReactNode }) {
  const uid = useAuthStore((s) => s.user?.uid ?? null);
  const previousUid = useRef<string | null>(null);

  useEffect(() => {
    if (uid !== previousUid.current) {
      previousUid.current = uid;
      reconnectSocket();
    }
    if (uid) connectSocket();
  }, [uid]);

  return <>{children}</>;
}
