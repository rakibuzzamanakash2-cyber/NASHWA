"use client";

import { Check } from "@mynaui/icons-react";
import { useT } from "@/i18n/client";

const STEPS = ["stepInfo", "stepLocation", "stepNid"] as const;

const CreateShopSteps = ({ step = 1 }: { step?: number }) => {
  const t = useT();
  return (
  <ol className="flex items-center gap-4 text-sm leading-none">
    {STEPS.map((label, index) => {
      const number = index + 1;
      const reached = step >= number;
      return (
        <li key={label} aria-current={step === number ? "step" : undefined} className={`flex items-center gap-2 ${reached ? "text-brand" : "text-muted"}`}>
          <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs ${reached ? "border-brand bg-brand text-white" : "border-[#a09b97]"}`}>
            {step > number ? <Check size={14} aria-label={t.cshop.done} /> : number}
          </span>
          {/* Phones have room for the name of the current step only */}
          <span className={step === number ? "font-semibold" : "hidden sm:inline"}>{t.cshop[label]}</span>
        </li>
      );
    })}
  </ol>
  );
};

export default CreateShopSteps;
