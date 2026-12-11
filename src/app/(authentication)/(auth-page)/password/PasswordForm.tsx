"use client";

import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { Lock, Eye, EyeOff } from "@mynaui/icons-react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/zustand/authStore";
import { useToastStore } from "@/zustand/toastStore";
import { passwordCheck } from "@/app/(authentication)/lib/inputValidation";

interface PasswordFormProps {
  email: string;
  uid: string;
}

const PasswordForm = ({ email, uid }: PasswordFormProps) => {
  const router = useRouter();
  const addToast = useToastStore((s) => s.addToast);
  const setUser = useAuthStore((s) => s.setUser);

  const [showPassword, setShowPassword] = useState(false);

  const handleClientAction = async (_prevState: unknown, formData: FormData) => {
    const email = (formData.get("email") as string).trim();
    const password = formData.get("password") as string;

    const validation = passwordCheck.safeParse({
      password,
    });

    if (!validation.success) {
      return {
        error: validation.error.issues[0].message,
      };
    }

    try {
      const response = await fetch("/api/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "XMLHttpRequest",
        },
        body: JSON.stringify({ email: email, uid: uid, password: password }),
      });
      const result = await response.json();

      if (response.ok) {
        return {
          success: true,
          is_verified: result.is_verified,
          message: result.message,
          user: result.user,
          redirect: result.redirect,
        };
      } else {
        return {
          error: result.message,
        };
      }
    } catch {
      return {
        error: "Network error! Please try again",
      };
    }
  };

  const [state, formAction, isPending] = useActionState(
    handleClientAction,
    null,
  );

  useEffect(() => {
    if (state?.success) {
      addToast(state.message, "success");
      if (state.is_verified) {
        setUser(state.user);
        router.refresh();
        router.replace(state.redirect);
      } else {
        router.replace(state.redirect);
      }
    } else if (state?.error) {
      addToast(state.error, "error");
    }
  }, [state, addToast, router, setUser]);

  return (
    <form action={formAction} className="flex flex-col gap-2">
      <input type="hidden" name="email" value={email} />

      <div className="flex items-center gap-2 px-3 py-2 border border-[#787878] focus-within:border-brand rounded-lg">
        <Lock color="#787878" size={20} stroke={1.5} className="min-w-4.5" />
        <input
          type={showPassword ? "text" : "password"}
          name="password"
          placeholder="Enter password"
          minLength={6}
          required
          className="w-full bg-white text-sm outline-none placeholder:text-[#787878]"
        />
        <button
          type="button"
          onClick={() => setShowPassword(!showPassword)}
          className="outline-none text-muted hover:text-brand cursor-pointer"
        >
          {showPassword ? (
            <EyeOff size={20} stroke={1.5} />
          ) : (
            <Eye size={20} stroke={1.5} />
          )}
        </button>
      </div>

      <div className="flex justify-center items-center w-full">
        <Link
          href="/forgot-password"
          className="text-xs text-brand hover:underline"
        >
          Forgot password?
        </Link>
      </div>

      <button
        type="submit"
        disabled={isPending}
        className="w-full text-sm bg-brand border border-brand hover:bg-white hover:text-brand hover:border transition-colors flex items-center justify-center gap-2 py-2.5 text-white disabled:bg-brand/70 disabled:border-transparent cursor-pointer rounded-lg"
      >
        <p className="leading-none">{isPending ? "Logging in..." : "Log in"}</p>
      </button>

      <p className="text-xs text-muted text-center">
        By continuing, you agree to Nashwa&apos;s{" "}
        <Link
          href="/terms-conditions"
          className="text-brand hover:underline"
        >
          Terms & Conditions
        </Link>{" "}
        and{" "}
        <Link href="/privacy-policy" className="text-brand hover:underline">
          Privacy Policy
        </Link>
      </p>
    </form>
  );
};

export default PasswordForm;
