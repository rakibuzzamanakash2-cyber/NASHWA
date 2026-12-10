"use client";

import { useActionState, useEffect, useState } from "react";
import { Lock, Mail, Key, Eye, EyeOff } from "@mynaui/icons-react";
import { useRouter } from "next/navigation";
import { useToastStore } from "@/zustand/toastStore";

const AdminLoginForm = () => {
  const router = useRouter();
  const addToast = useToastStore((s) => s.addToast);
  const [showPassword, setShowPassword] = useState(false);

  const handleClientAction = async (prevState: any, formData: FormData) => {
    const admin_email = (formData.get("admin_email") as string).trim();
    const password = formData.get("password") as string;

    if (!admin_email || !password) {
      return { error: "All fields are required." };
    }

    try {
      const response = await fetch("/admin/api/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "XMLHttpRequest",
        },
        body: JSON.stringify({ admin_email, password }),
      });
      const result = await response.json();

      if (response.ok) {
        return {
          success: true,
          message: result.message,
          redirect: result.redirect,
        };
      } else {
        return { error: result.message };
      }
    } catch (error) {
      return { error: "Network error! Please try again." };
    }
  };

  const [state, formAction, isPending] = useActionState(
    handleClientAction,
    null,
  );

  useEffect(() => {
    if (state?.success) {
      addToast(state.message, "success");
      router.replace(state.redirect);
    } else if (state?.error) {
      addToast(state.error, "error");
    }
  }, [state, addToast, router]);

  return (
    <form action={formAction} className="flex flex-col gap-4">

      <div className="flex items-center gap-2 px-3 py-2 border border-[#787878] focus-within:border-brand rounded-lg">
        <Mail color="#787878" size={20} stroke={1.5} className="min-w-4.5" />
        <input
          type="email"
          name="admin_email"
          placeholder="Email"
          required
          className="w-full bg-white text-sm outline-none placeholder:text-[#787878]"
        />
      </div>

      <div className="flex items-center gap-2 px-3 py-2 border border-[#787878] focus-within:border-brand rounded-lg">
        <Lock color="#787878" size={20} stroke={1.5} className="min-w-4.5" />
        <input
          type={showPassword ? "text" : "password"}
          name="password"
          placeholder="Password"
          required
          className="w-full bg-white text-sm outline-none placeholder:text-[#787878]"
        />
        <button
          type="button"
          onClick={() => setShowPassword(!showPassword)}
          aria-label={showPassword ? "Hide password" : "Show password"}
          className="outline-none text-[#787878] hover:text-brand cursor-pointer"
        >
          {showPassword ? (
            <EyeOff size={20} stroke={1.5} />
          ) : (
            <Eye size={20} stroke={1.5} />
          )}
        </button>
      </div>

      <button
        type="submit"
        disabled={isPending}
        className="w-full text-sm bg-brand border border-brand hover:bg-white hover:text-brand hover:border transition-colors flex items-center justify-center gap-2 py-2.5 text-white disabled:bg-brand/70 disabled:border-transparent cursor-pointer mt-2 rounded-lg"
      >
        <p className="leading-none">
          {isPending ? "Signing in..." : "Sign in"}
        </p>
      </button>
    </form>
  );
};

export default AdminLoginForm;
