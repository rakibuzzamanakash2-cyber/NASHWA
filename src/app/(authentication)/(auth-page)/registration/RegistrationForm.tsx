"use client";

import Link from "next/link";
import Image from "next/image";
import google from "@/image/google.png";
import { useActionState, useEffect, useState } from "react";
import { User, Lock, Eye, EyeOff } from "@mynaui/icons-react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useToastStore } from "@/zustand/toastStore";
import { RegisterInputCheck } from "@/app/(authentication)/lib/inputValidation";

interface RegisterFormProps {
  email: string;
}

const RegistrationForm = ({ email }: RegisterFormProps) => {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const addToast = useToastStore((s) => s.addToast);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    const error = searchParams.get("error");
    if (!error) return;

    const errorMap: Record<string, string> = {
      invalid_session: "Your session expired. Please try again.",
      auth_failed: "Could not verify Google account. Please try again.",
    };

    const message = errorMap[error] || "An unexpected error occurred.";
    addToast(message, "error");

    router.replace(pathname);
  }, [searchParams, addToast, router, pathname]);

  const handleClientAction = async (_prevState: unknown, formData: FormData) => {
    const username = (formData.get("username") as string).trim();
    const email = (formData.get("email") as string).trim();
    const password = formData.get("password") as string;

    const validation = RegisterInputCheck.safeParse({
      username,
      email,
      password,
    });

    if (!validation.success) {
      return {
        error: validation.error.issues[0].message,
        values: { username },
      };
    }

    try {
      const response = await fetch("/api/registration", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "XMLHttpRequest",
        },
        body: JSON.stringify(validation.data),
      });

      const result = await response.json();

      if (response.ok) {
        return {
          success: true,
          message: result.message,
        };
      }
      return { error: result.message, values: { username } };
    } catch {
      return { error: "Network error! Please try again", values: { username } };
    }
  };

  const [state, formAction, isPending] = useActionState(
    handleClientAction,
    null,
  );

  useEffect(() => {
    if (state?.success) {
      addToast(state.message, "success");
      router.replace("/otp-verification");
    } else if (state?.error) {
      addToast(state.error, "error");
    }
  }, [state, addToast, router]);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="email" value={email} />

      <div className="flex items-center gap-2 px-3 py-2 border border-[#787878] focus-within:border-brand rounded-lg">
        <User color="#787878" size={20} stroke={1.5} className="min-w-4.5" />
        <input
          type="text"
          name="username"
          placeholder="Enter username"
          defaultValue={state?.values?.username || ""}
          required
          className="w-full bg-white text-sm outline-none placeholder:text-[#787878]"
        />
      </div>

      <div className="flex items-center gap-2 px-3 py-2 border border-[#787878] focus-within:border-brand rounded-lg">
        <Lock color="#787878" size={20} stroke={1.5} className="min-w-4.5" />
        <input
          type={showPassword ? "text" : "password"}
          name="password"
          placeholder="Password, at least 6 characters"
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

      <button
        type="submit"
        disabled={isPending}
        className="w-full text-sm bg-brand border border-brand hover:bg-white hover:text-brand transition-colors flex items-center justify-center gap-2 py-2.5 text-white disabled:bg-brand/70 cursor-pointer rounded-lg"
      >
        <p className="leading-none">
          {isPending ? "Creating account..." : "Create account"}
        </p>
      </button>

      <div className="text-xs flex justify-center items-center leading-none text-muted">
        OR
      </div>

      <button
        type="button"
        disabled={isPending}
        onClick={() =>
          // Google sign-in starts on the server, so this must be a full page load
          // eslint-disable-next-line @next/next/no-location-assign-relative-destination
          window.location.assign("/api/google-auth?from=" + encodeURIComponent(pathname))
        }
        className="w-full text-sm bg-white hover:text-brand border border-[#23262D] hover:border-brand transition-colors flex items-center justify-center gap-2 py-2.5 text-[#23262D] disabled:text-muted cursor-pointer rounded-lg"
      >
        <Image src={google} alt="google-logo" className="w-5 h-5" />
        <p className="leading-none">Continue with Google</p>
      </button>
    </form>
  );
};

export default RegistrationForm;
