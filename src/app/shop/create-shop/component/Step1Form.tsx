"use client";

import { useActionState, useEffect } from "react";
import { ArrowRight, Telephone, Store, Mail } from "@mynaui/icons-react";
import { useToastStore } from "@/zustand/toastStore";
import { Step1Action } from "../lib/step1Action";
import { CreateShopPayload } from "../lib/utils";
import { useT } from "@/i18n/client";

interface Step1FormProps {
  defaultValues?: CreateShopPayload | null;
}

const Step1Form = ({ defaultValues }: Step1FormProps) => {
  const t = useT();
  const addToast = useToastStore((s) => s.addToast);
  
  const [state, action, isPending] = useActionState(Step1Action, null);

  useEffect(() => {
    if (state?.error) {
      addToast(state.error, "error");
    }
  }, [state, addToast]);

  const currentValues = state?.values || defaultValues;

  return (
    <form action={action} className="flex flex-col gap-3">
      <div className="flex flex-col gap-3">
        <h2 className="text-lg font-bold leading-tight">{t.cshop.yourShop}</h2>
        <div>
          <div className="h-0.5 bg-gray-100 rounded">
            <div
              className="h-0.5 bg-brand rounded"
              style={{ width: "33%" }}
            />
          </div>
          <p className="text-xs text-muted mt-1">
            {t.cshop.stepOf(1)}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 px-3 py-2 border border-[#787878] focus-within:border-brand mt-2 rounded-lg">
        <Store color="#787878" size={20} stroke={1.5} className="min-w-4.5" />
        <input
          type="text"
          name="shopName"
          defaultValue={currentValues?.shopName || ""}
          placeholder={t.cshop.shopName}
          aria-label={t.cshop.shopName}
          required
          className="w-full bg-white text-sm outline-none placeholder:text-[#787878]"
        />
      </div>
      <div className="flex items-center gap-2 px-3 py-2 border border-[#787878] focus-within:border-brand rounded-lg">
        <Mail color="#787878" size={20} stroke={1.5} className="min-w-4.5" />
        <input
          type="email"
          name="shopEmail"
          defaultValue={currentValues?.shopEmail || ""}
          placeholder={t.cshop.shopEmail}
          aria-label={t.cshop.shopEmail}
          required
          className="w-full bg-white text-sm outline-none placeholder:text-[#787878]"
        />
      </div>
      <div className="flex items-center gap-2 px-3 py-2 border border-[#787878] focus-within:border-brand rounded-lg">
        <Telephone
          color="#787878"
          size={20}
          stroke={1.5}
          className="min-w-4.5"
        />
        <input
          type="tel"
          name="shopPhone"
          defaultValue={currentValues?.shopPhone || ""}
          placeholder={t.cshop.shopPhoneLike01712345678}
          aria-label={t.cshop.shopPhoneLike01712345678}
          required
          minLength={11}
          maxLength={11}
          inputMode="numeric"
          pattern="[0-9]*"
          className="w-full bg-white text-sm outline-none placeholder:text-[#787878]"
        />
      </div>

      <div className="flex gap-2">
        <button
          type="submit"
          disabled={isPending}
          className="w-full flex items-center justify-center gap-2 py-2.5 text-white text-sm bg-brand border border-brand hover:bg-white hover:text-brand transition-colors disabled:bg-brand/70 disabled:border-transparent cursor-pointer rounded-lg"
        >
          <p className="leading-none mb-0.5">
            {isPending ? t.cshop.saving : t.cshop.nextStep}
          </p>
          <ArrowRight size={20} stroke={1.5} />
        </button>
      </div>
    </form>
  );
};

export default Step1Form;
