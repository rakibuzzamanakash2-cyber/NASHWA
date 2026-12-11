"use client";

import { useRef, useState, useTransition } from "react";
import { PlainPhoto } from "@/components/Photo";
import { useRouter } from "next/navigation";
import { Building, PlusCircle } from "@mynaui/icons-react";
import { TabHeader } from "@/app/shop/dashboard/DashboardMenu";
import Field, { FIELD } from "@/components/Field";
import ImageCropModal from "@/components/ImageCropModal";
import ImageUpload from "@/components/ImageUpload";
import Modal from "@/components/Modal";
import { EmptyState } from "@/components/PageShell";
import { btnDanger, btnPlain, btnPrimary } from "@/lib/buttons";
import { uploadImageToCloudinary } from "@/lib/cloudinary-upload";
import { useToastStore } from "@/zustand/toastStore";
import AdminTabs, { adminDate, Status } from "../../component/AdminTabs";
import DocumentView from "../../component/DocumentView";
import { useLang, useT } from "@/i18n/client";

interface University {
  university_uid: string;
  university_name: string;
  description: string | null;
  logo_url: string | null;
  shop_count: number;
}

interface JoinRequest {
  id: number;
  student_id: string;
  status: string;
  created_at: string;
  shop_name: string;
  shop_email: string;
  shop_phone: string;
  university_name: string;
}

export default function AdminUniversitiesClient({ universities, requests }: { universities: University[]; requests: JoinRequest[] }) {
  const t = useT();
  const lang = useLang();
  const router = useRouter();
  const addToast = useToastStore((s) => s.addToast);
  const waiting = requests.filter((request) => request.status === "pending");
  const [tab, setTab] = useState<"universities" | "requests">(waiting.length > 0 ? "requests" : "universities");
  const [isPending, startTransition] = useTransition();
  const [isAdding, setIsAdding] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [logoUrl, setLogoUrl] = useState<string | null>(null);

  // Changing the logo of a university that is already in the list
  const logoRef = useRef<HTMLInputElement>(null);
  const [logoFor, setLogoFor] = useState<string | null>(null);
  const [logoSrc, setLogoSrc] = useState<string | null>(null);

  const request = async (url: string, method: string, body: object, done: string) => {
    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json", "X-Requested-With": "XMLHttpRequest" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      addToast(res.ok ? done : data.message || t.admin.somethingWentWrongTry, res.ok ? "success" : "error");
      if (res.ok) router.refresh();
      return res.ok;
    } catch {
      addToast(t.admin.noConnectionTryAgain, "error");
      return false;
    }
  };

  const addUniversity = (e: React.FormEvent) => {
    e.preventDefault();
    if (!logoUrl) return addToast(t.admin.addLogo, "error");
    startTransition(async () => {
      if (!(await request("/admin/api/universities", "POST", { name: name.trim(), description, logo_url: logoUrl }, t.admin.universityAdded))) return;
      setIsAdding(false);
      setName("");
      setDescription("");
      setLogoUrl(null);
    });
  };

  const changeLogo = (photo: Blob) => {
    const universityUid = logoFor;
    if (!universityUid) return;
    startTransition(async () => {
      try {
        const url = await uploadImageToCloudinary(photo, "universities");
        await request("/admin/api/universities", "PATCH", { university_uid: universityUid, logo_url: url }, t.admin.logoChanged);
      } catch (err) {
        addToast(err instanceof Error ? err.message : t.admin.logoWasNotUploaded, "error");
      }
    });
  };

  const answer = (id: number, action: "approve" | "reject") =>
    startTransition(async () => {
      await request("/admin/api/university-requests", "POST", { request_id: id, action }, action === "approve" ? t.admin.requestApproved : t.admin.requestRejected);
    });

  return (
    <>
      <TabHeader title={t.admin.universities} text={t.admin.addUniversitiesAndCheck}>
        <button type="button" onClick={() => setIsAdding(true)} className={btnPrimary}><PlusCircle size={18} /> {t.admin.addUniversity}</button>
      </TabHeader>
      <AdminTabs
        value={tab}
        onChange={setTab}
        tabs={[
          { id: "universities", label: t.admin.universities, count: universities.length },
          { id: "requests", label: t.admin.requestsToCheck, count: waiting.length },
        ]}
      />

      {tab === "universities" &&
        (universities.length === 0 ? (
          <EmptyState title={t.admin.noUniversitiesYet} text={t.admin.addOneSoShops} />
        ) : (
          <ul className="card divide-y divide-line overflow-hidden">
            {universities.map((university) => (
              <li key={university.university_uid} className="flex items-center gap-3 px-4 py-3 text-sm md:px-5">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-brand/10 text-brand">
                  <PlainPhoto src={university.logo_url} alt="" className="h-full w-full object-cover" fallback={<Building size={22} stroke={1.5} />} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-base font-semibold leading-tight">{university.university_name}</p>
                  <p className="text-xs text-muted">{t.admin.shopCount(university.shop_count)}</p>
                </div>
                <button
                  type="button"
                  disabled={isPending}
                  aria-label={t.admin.changeLogoOfX(university.university_name)}
                  onClick={() => {
                    setLogoFor(university.university_uid);
                    logoRef.current?.click();
                  }}
                  className={btnPlain}
                >
                  {university.logo_url ? t.admin.changeLogo : t.admin.addLogo2}
                </button>
              </li>
            ))}
          </ul>
        ))}

      {tab === "requests" &&
        (requests.length === 0 ? (
          <EmptyState title={t.admin.noRequestsYet} text={t.admin.whenShopWantsTo} />
        ) : (
          [...waiting, ...requests.filter((item) => item.status !== "pending")].map((item) => (
            <article key={item.id} className="card overflow-hidden text-sm">
              <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3.5 md:px-5">
                <div className="min-w-0">
                  <h3 className="text-base font-bold leading-tight">{item.shop_name}</h3>
                  <p>
                    {t.admin.joinLine(item.status, item.university_name)}
                  </p>
                </div>
                <Status value={item.status} />
              </header>
              <div className="flex flex-col gap-4 px-4 py-4 md:px-5">
                <p>
                  {t.admin.studentId} <span className="font-semibold">{item.student_id}</span>
                  <span className="block text-muted">{t.admin.askedOn(item.shop_email, item.shop_phone, adminDate(item.created_at, lang))}</span>
                </p>
                <DocumentView url={`/admin/api/documents/sid/${item.id}`} name={t.admin.studentIdCard} />
              </div>
              {item.status === "pending" && (
                <footer className="flex justify-end gap-2 border-t border-line px-4 py-3 md:px-5">
                  <button type="button" disabled={isPending} onClick={() => answer(item.id, "reject")} className={btnDanger}>{t.admin.reject}</button>
                  <button type="button" disabled={isPending} onClick={() => answer(item.id, "approve")} className={btnPrimary}>{t.admin.approve}</button>
                </footer>
              )}
            </article>
          ))
        ))}

      <input
        ref={logoRef}
        type="file"
        accept="image/*"
        aria-label={t.admin.newLogo}
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (!file) return;
          const reader = new FileReader();
          reader.onload = () => setLogoSrc(reader.result as string);
          reader.readAsDataURL(file);
        }}
      />
      {logoSrc && <ImageCropModal src={logoSrc} title={t.admin.cropLogo} onClose={() => setLogoSrc(null)} onCropped={changeLogo} />}

      {isAdding && (
        <Modal
          title={t.admin.addUniversity2}
          onClose={() => setIsAdding(false)}
          footer={
            <>
              <button type="button" onClick={() => setIsAdding(false)} className={btnPlain}>{t.admin.cancel}</button>
              <button type="submit" form="university-form" disabled={isPending} className={btnPrimary}>{isPending ? t.admin.adding : t.admin.addUniversity}</button>
            </>
          }
        >
          <form id="university-form" onSubmit={addUniversity} className="flex flex-col gap-4">
            <ImageUpload label={t.admin.logo} folder="universities" round value={logoUrl} onUploaded={setLogoUrl} />
            <Field label={t.admin.name}><input required maxLength={200} value={name} onChange={(e) => setName(e.target.value)} className={FIELD} /></Field>
            <Field label={t.admin.descriptionOptional}><textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} className={`${FIELD} resize-none`} /></Field>
          </form>
        </Modal>
      )}
    </>
  );
}
