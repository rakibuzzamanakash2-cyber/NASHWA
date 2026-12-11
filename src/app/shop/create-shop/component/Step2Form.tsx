"use client";

import { useState, useActionState, useEffect } from "react";
import { ArrowLeft, ArrowRight, EditOne, MapPin } from "@mynaui/icons-react";
import { useToastStore } from "@/zustand/toastStore";
import { Step2Action } from "../lib/step2Action";
import { prevStepAction, CreateShopPayload } from "../lib/utils";
import { useRouter } from "next/navigation";
import { useT } from "@/i18n/client";


interface Step2FormProps {
  defaultValues?: CreateShopPayload | null;
}

const Step2Form = ({ defaultValues }: Step2FormProps) => {
  const t = useT();
  const addToast = useToastStore((s) => s.addToast);
  const [state, action, isPending] = useActionState(Step2Action, null);
  const router = useRouter(); 
  const currentValues = state?.values || defaultValues;
  const [descLength, setDescLength] = useState(
    currentValues?.description?.length || 0,
  );

  useEffect(() => {
    if (state?.error) {
      addToast(state.error, "error");
      if (state.redirect) router.replace(state.redirect);
    }
  }, [state, addToast, router]);


  return (
    <form action={action} className="flex flex-col gap-3">
      <div className="flex flex-col gap-3">
        <h2 className="text-lg font-bold leading-tight">{t.cshop.whereYouAreAnd}</h2>
        <div>
          <div className="h-0.5 bg-gray-100 rounded">
            <div
              className="h-0.5 bg-brand rounded"
              style={{ width: "66%" }}
            />
          </div>
          <p className="text-xs text-muted mt-1">
            {t.cshop.stepOf(2)}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 px-3 py-2 border border-[#787878] focus-within:border-brand mt-2 rounded-lg">
        <MapPin color="#787878" size={20} stroke={1.5} className="min-w-4.5" />
        <input
          type="text"
          name="location"
          defaultValue={currentValues?.location || ""}
          placeholder={t.cshop.whereIsYourShop}
          aria-label={t.cshop.whereIsYourShop}
          required
          className="w-full bg-white text-sm outline-none placeholder:text-[#787878]"
        />
      </div>
      <div>
        <span className="text-xs text-muted leading-none">
          ({descLength}/300)
        </span>

        <div className="flex items-start gap-2 px-3 py-2 border border-[#787878] focus-within:border-brand rounded-lg">
          <EditOne
            color="#787878"
            size={20}
            stroke={1.5}
            className="min-w-4.5 mt-px"
          />
          <textarea
            name="description"
            defaultValue={currentValues?.description || ""}
            placeholder={t.cshop.whatDoYouSell}
            aria-label={t.cshop.whatDoYouSell}
            maxLength={300}
            required
            onChange={(e) => setDescLength(e.target.value.length)}
            className="w-full min-h-15 max-h-15 bg-white text-sm outline-none placeholder:text-[#787878] resize-none custom-scrollbar"
          />
        </div>
      </div>

      <div className="flex gap-2">
        <button
          onClick={async () => {
            await prevStepAction();
          }}
          disabled={isPending}
          className="flex items-center justify-center gap-2 leading-none text-sm border border-line text-muted hover:bg-white hover:text-brand hover:border-brand hover:border transition-colors py-2.5 cursor-pointer rounded-lg"
          style={{ width: "40%" }}
        >
          <ArrowLeft size={20} stroke={1.5} />
          <p className="leading-none">{t.cshop.back}</p>
        </button>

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

export default Step2Form;
