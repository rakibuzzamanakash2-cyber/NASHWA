"use client";

import { useToastStore } from "@/zustand/toastStore";
import { useAuthStore } from "@/zustand/authStore";
import { Hash, Refresh } from "@mynaui/icons-react";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useTransition } from "react";
import { useT } from "@/i18n/client";

const OTPForm = () => {
  const t = useT();
  const router = useRouter();
  const addToast = useToastStore((s) => s.addToast);
  const setUser = useAuthStore((s) => s.setUser);

  const handleClientAction = async (_prevState: unknown, formData: FormData) => {
    const otp = formData.get("otp") as string;

    try {
      const response = await fetch("/api/otp-verification", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "XMLHttpRequest",
        },
        body: JSON.stringify({ otp }),
      });

      const result = await response.json();

      if (response.ok) {
        return {
          success: true,
          redirect: result.redirect,
          message: result.message,
          user: result.user,
          activeShopUid: result.activeShopUid,
          purpose: result.purpose,
        };
      }

      return { error: result.message };
    } catch {
      return { error: t.common.networkError };
    }
  };

  const [state, formAction, isPending] = useActionState(
    handleClientAction,
    null,
  );
  const [isResending, startTransition] = useTransition();

  const handleResend = () => {
    startTransition(async () => {
      try {
        const response = await fetch("/api/resend-otp", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "XMLHttpRequest",
          },
        });

        const result = await response.json();

        if (response.ok) {
          addToast(result.message, "success");
        } else {
          addToast(result.message, "error");
        }
      } catch {
        addToast(t.common.networkError, "error");
      }
    });
  };

  useEffect(() => {
    if (state?.success) {
      addToast(state.message, "success");

      if (state.purpose === "password-reset") {
        router.replace(state.redirect);
      } else if (state.user) {
        setUser(state.user, state.activeShopUid);
        router.refresh();
        router.replace(state.redirect);
      }
    } else if (state?.error) {
      addToast(state.error, "error");
    }
  }, [state, addToast, router, setUser]);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <div className="flex items-center gap-2 px-3 py-2 border border-[#787878] focus-within:border-brand rounded-lg">
        <Hash color="#787878" size={20} stroke={1.5} className="min-w-4.5" />
        <input
          type="text"
          name="otp"
          placeholder={t.auth.code}
          maxLength={6}
          pattern="[0-9]{6}"
          onInput={(e) => {
            if (e.currentTarget.value.length > 6)
              e.currentTarget.value = e.currentTarget.value.slice(0, 6);
          }}
          inputMode="numeric"
          required
          className="w-full bg-white text-sm outline-none placeholder:text-[#787878]"
        />
      </div>

      <button
        type="submit"
        disabled={isPending || isResending}
        className="w-full text-sm bg-brand border border-brand hover:bg-white hover:text-brand hover:border transition-colors flex items-center justify-center gap-2 py-2.5 text-white disabled:bg-brand/70 disabled:border-transparent cursor-pointer rounded-lg"
      >
        <p className="leading-none">
          {isPending ? t.auth.checking : t.auth.verify}
        </p>
      </button>

      <button
        type="button"
        disabled={isPending || isResending}
        onClick={handleResend}
        className="w-full text-sm bg-white hover:text-brand border border-[#787878] hover:border-brand transition-colors flex items-center justify-center gap-2 py-2.5 text-[#23262D] disabled:text-muted disabled:border-transparent cursor-pointer rounded-lg"
      >
        <Refresh size={16} stroke={1.5} />
        <p className="leading-none">
          {isResending ? t.auth.sending : t.auth.newCode}
        </p>
      </button>
    </form>
  );
};

export default OTPForm;
