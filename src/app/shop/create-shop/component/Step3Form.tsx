"use client";

import { ArrowLeft, FileText, Store } from "@mynaui/icons-react";
import { useActionState, useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useToastStore } from "@/zustand/toastStore";
import { uploadPrivateDocument } from "@/lib/cloudinary-upload";
import { prevStepAction } from "../lib/utils";
import { useT } from "@/i18n/client";

const Step3Form = () => {
  const t = useT();
  const router = useRouter();
  const [nidFile, setNidFile] = useState<File | null>(null);
  const addToast = useToastStore((s) => s.addToast);

  const handleClientAction = async (_prevState: unknown, _formData: FormData) => {
    if (!nidFile) {
      return { error: t.cshop.pleaseSelectPdfFile };
    }

    try {
      const nidDocument = await uploadPrivateDocument(nidFile, "nid");

      const response = await fetch("/shop/api/create-shop", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "XMLHttpRequest",
        },
        body: JSON.stringify({ nidDocument }),
      });

      const result = await response.json();

      if (response.ok) {
        return {
          success: true,
          message: result.message,
        };
      } else {
        return {
          error: result.message,
          redirect: result.redirect ? result.redirect : undefined,
        };
      }
    } catch (error) {
      console.error(error);
      return {
        error: (error instanceof Error && error.message) || t.cshop.networkErrorPleaseTry,
      };
    }
  };

  const [state, action, isPending] = useActionState(handleClientAction, null);

  useEffect(() => {
    if (state?.success) {
      addToast(state.message, "success");
      router.replace("/profile");
      router.refresh();
    } else if (state?.error) {
      addToast(state.error, "error");
      if (state.redirect) {
        router.replace(state.redirect);
      }
    }
  }, [state, addToast, router]);

  return (
    <form action={action} className="flex flex-col gap-4">
      <div className="flex flex-col gap-3">
        <h2 className="text-lg font-bold leading-tight">{t.cshop.showUsWhoYou}</h2>
        <div>
          <div className="h-0.5 bg-gray-100 rounded">
            <div className="h-0.5 bg-brand rounded w-full" />
          </div>
          <p className="text-xs text-muted mt-1">
            {t.cshop.stepOf(3)}
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <p className="text-sm">
          {t.cshop.uploadOnePdfWith}
        </p>
        <label
          htmlFor="nid"
          className="w-full flex items-center justify-between border border-line px-4 py-2.5 cursor-pointer hover:border-brand/30 transition-colors rounded-lg"
        >
          <div className="flex items-center gap-2 text-sm text-muted">
            <FileText size={16} stroke={1.5} className="shrink-0" />
            <span className="truncate max-w-50">
              {nidFile ? nidFile.name : t.cshop.choosePdf}
            </span>
          </div>
          <span className="text-xs text-brand font-medium">{t.cshop.browse}</span>
        </label>
        <input
          type="file"
          id="nid"
          name="nid"
          accept=".pdf"
          className="hidden"
          onChange={(e) => setNidFile(e.target.files?.[0] || null)}
          required
        />
      </div>

      <div className="flex gap-2">
        <button
          type="button" 
          onClick={async () => {
            await prevStepAction();
          }}
          disabled={isPending}
          className="flex items-center justify-center gap-2 leading-none text-sm border border-line text-muted hover:bg-white hover:text-brand hover:border-brand hover:border transition-colors py-2.5 cursor-pointer disabled:opacity-50 rounded-lg"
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
          <Store size={20} stroke={1.5} />
          <p className="leading-none mb-0.5">
            {isPending ? t.cshop.processing : t.cshop.sendRequest}
          </p>
        </button>
      </div>
    </form>
  );
};

export default Step3Form;
