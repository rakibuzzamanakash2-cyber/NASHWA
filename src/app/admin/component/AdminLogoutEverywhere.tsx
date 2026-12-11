"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Logout } from "@mynaui/icons-react";
import Modal from "@/components/Modal";
import { btnDanger, btnPlain } from "@/lib/buttons";
import { useToastStore } from "@/zustand/toastStore";

// Ends the admin login on every phone and computer, including this one
export default function AdminLogoutEverywhere() {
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
          addToast(result.message || "Couldn't log out on all devices", "error");
          return;
        }
        addToast(result.message, "success");
        router.replace(result.redirect);
      } catch {
        addToast("Network error. Please try again.", "error");
      }
    });
  };

  return (
    <section className="card flex flex-col gap-3 p-4 md:flex-row md:items-center md:justify-between md:p-5">
      <div>
        <h2 className="text-base font-bold">Your admin login</h2>
        <p className="text-sm text-muted">
          Lost a phone or used a shared computer? Log out everywhere, then log in again here.
        </p>
      </div>
      <button type="button" onClick={() => setIsAsking(true)} className={`${btnPlain} shrink-0`}>
        <Logout size={18} stroke={1.5} />
        Log out on all devices
      </button>

      {isAsking && (
        <Modal
          title="Log out on all devices?"
          onClose={() => setIsAsking(false)}
          footer={
            <>
              <button type="button" onClick={() => setIsAsking(false)} className={btnPlain}>Cancel</button>
              <button type="button" onClick={logOutEverywhere} disabled={isPending} className={btnDanger}>
                {isPending ? "Logging out..." : "Log out everywhere"}
              </button>
            </>
          }
        >
          <p className="text-sm">
            Every phone and computer logged in to the admin panel is logged out, including this one. You can log in
            again straight away.
          </p>
        </Modal>
      )}
    </section>
  );
}
