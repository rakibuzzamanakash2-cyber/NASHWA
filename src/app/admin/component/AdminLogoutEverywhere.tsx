"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Logout } from "@mynaui/icons-react";
import Modal from "@/components/Modal";
import { btnDanger, btnPlain } from "@/lib/buttons";
import { useToastStore } from "@/zustand/toastStore";
import { useT } from "@/i18n/client";

// Ends the admin login on every phone and computer, including this one
export default function AdminLogoutEverywhere() {
  const t = useT();
  const router = useRouter();
  const addToast = useToastStore((s) => s.addToast);
  const [isAsking, setIsAsking] = useState(false);
  const [isPending, startTransition] = useTransition();

  const logOutEverywhere = () => {
    startTransition(async () => {
      try {
        const response = await fetch("/admin/api/logout-all", {
          method: "POST",
          headers: { "X-Requested-With": "XMLHttpRequest" },
        });
        const result = await response.json();
        if (!response.ok) {
          addToast(result.message || t.admin.couldnTLogOut, "error");
          return;
        }
        addToast(result.message, "success");
        router.replace(result.redirect);
      } catch {
        addToast(t.admin.networkErrorPleaseTry, "error");
      }
    });
  };

  return (
    <section className="card flex flex-col gap-3 p-4 md:flex-row md:items-center md:justify-between md:p-5">
      <div>
        <h2 className="text-base font-bold">{t.admin.yourAdminLogin}</h2>
        <p className="text-sm text-muted">
          {t.admin.lostPhoneOrUsed}
        </p>
      </div>
      <button type="button" onClick={() => setIsAsking(true)} className={`${btnPlain} shrink-0`}>
        <Logout size={18} stroke={1.5} />
        {t.admin.logOutOnAll}
      </button>

      {isAsking && (
        <Modal
          title={t.admin.logOutOnAll2}
          onClose={() => setIsAsking(false)}
          footer={
            <>
              <button type="button" onClick={() => setIsAsking(false)} className={btnPlain}>{t.admin.cancel}</button>
              <button type="button" onClick={logOutEverywhere} disabled={isPending} className={btnDanger}>
                {isPending ? t.admin.loggingOut : t.admin.logOutEverywhere}
              </button>
            </>
          }
        >
          <p className="text-sm">
            {t.admin.everyDeviceLoggedOut}
          </p>
        </Modal>
      )}
    </section>
  );
}
