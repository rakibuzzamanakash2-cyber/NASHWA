"use client";

import { useRef, useState, useTransition } from "react";
import { PlainPhoto } from "@/components/Photo";
import { useRouter } from "next/navigation";
import { Building, PlusCircle, Search } from "@mynaui/icons-react";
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
import { INSTITUTION_TYPES, type InstitutionType } from "@/lib/institutionTypes";
import { matchesInstitution } from "@/components/institutions/useInstitutions";

interface University {
  university_uid: string;
  university_name: string;
  description: string | null;
  logo_url: string | null;
  short_name: string | null;
  institution_type: InstitutionType;
  city: string | null;
  status: "approved" | "pending";
  requested_by_name: string | null;
  created_at: string;
  shop_count: number;
}

type FormState = { uid: string | null; name: string; type: string; city: string; shortName: string; description: string; logoUrl: string | null };
const EMPTY: FormState = { uid: null, name: "", type: "", city: "", shortName: "", description: "", logoUrl: null };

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
  const listed = universities.filter((u) => u.status === "approved");
  const additions = universities.filter((u) => u.status === "pending");
  const [tab, setTab] = useState<"universities" | "additions" | "requests">(
    additions.length > 0 ? "additions" : waiting.length > 0 ? "requests" : "universities",
  );
  const [isPending, startTransition] = useTransition();
  // The add / edit form: uid is null when adding
  const [form, setForm] = useState<FormState | null>(null);
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<InstitutionType | "all">("all");
  const [shown, setShown] = useState(50);
  const shownList = listed.filter((u) => (typeFilter === "all" || u.institution_type === typeFilter) && matchesInstitution(u, query));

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

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    const fields = { name: form.name, type: form.type, city: form.city, shortName: form.shortName, description: form.description, logo_url: form.logoUrl };
    startTransition(async () => {
      const ok = form.uid
        ? await request("/admin/api/universities", "PATCH", { university_uid: form.uid, university_name: form.name, type: form.type, city: form.city, shortName: form.shortName, description: form.description, logo_url: form.logoUrl ?? "" }, t.inst.saved)
        : await request("/admin/api/universities", "POST", fields, t.admin.universityAdded);
      if (ok) setForm(null);
    });
  };

  const edit = (u: University) =>
    setForm({ uid: u.university_uid, name: u.university_name, type: u.institution_type, city: u.city ?? "", shortName: u.short_name ?? "", description: u.description ?? "", logoUrl: u.logo_url });

  const remove = (u: University) => {
    if (!confirm(t.inst.removeQ(u.university_name))) return;
    startTransition(async () => {
      await request("/admin/api/universities", "DELETE", { university_uid: u.university_uid }, t.inst.removed);
    });
  };

  const decide = (u: University, decision: "approve" | "reject") =>
    startTransition(async () => {
      await request("/admin/api/universities", "PATCH", { university_uid: u.university_uid, decision }, decision === "approve" ? t.inst.approved : t.inst.rejected);
    });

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
      <TabHeader title={t.inst.adminTitle} text={t.inst.adminIntro}>
        <button type="button" onClick={() => setForm(EMPTY)} className={btnPrimary}><PlusCircle size={18} /> {t.inst.addTitle}</button>
      </TabHeader>
      <AdminTabs
        value={tab}
        onChange={setTab}
        tabs={[
          { id: "universities", label: t.inst.tabList, count: listed.length },
          { id: "additions", label: t.inst.tabAdditions, count: additions.length },
          { id: "requests", label: t.inst.tabJoins, count: waiting.length },
        ]}
      />

      {tab === "universities" && (
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <label className="flex items-center gap-2 rounded-lg border border-line bg-white px-3 py-2.5 focus-within:border-brand md:w-80">
            <Search size={18} className="shrink-0 text-muted" />
            <input value={query} onChange={(e) => { setQuery(e.target.value); setShown(50); }} placeholder={t.inst.search} aria-label={t.inst.searchLabel} className="w-full bg-transparent text-sm leading-tight outline-none" />
          </label>
          <select value={typeFilter} onChange={(e) => { setTypeFilter(e.target.value as InstitutionType | "all"); setShown(50); }} aria-label={t.inst.kind} className={`${FIELD} rounded-lg md:w-64`}>
            <option value="all">{t.inst.all}</option>
            {INSTITUTION_TYPES.map((type) => <option key={type} value={type}>{t.inst[type]}</option>)}
          </select>
        </div>
      )}

      {tab === "universities" &&
        (shownList.length === 0 ? (
          <EmptyState title={t.inst.nothingFound} text={t.admin.addOneSoShops} />
        ) : (
          <>
          <ul className="card divide-y divide-line overflow-hidden">
            {shownList.slice(0, shown).map((university) => (
              <li key={university.university_uid} className="flex flex-wrap items-center gap-3 px-4 py-3 text-sm md:flex-nowrap md:px-5">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-brand/10 text-brand">
                  <PlainPhoto src={university.logo_url} alt="" className="h-full w-full object-cover" fallback={<Building size={22} stroke={1.5} />} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-base font-semibold leading-tight">{university.university_name}</p>
                  <p className="text-xs text-muted">
                    {[university.short_name, t.inst[university.institution_type], university.city, t.admin.shopCount(university.shop_count)].filter(Boolean).join(", ")}
                  </p>
                </div>
                <div className="flex w-full flex-wrap justify-end gap-2 md:w-auto md:shrink-0">
                <button type="button" disabled={isPending} onClick={() => edit(university)} className={btnPlain}>{t.inst.edit}</button>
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
                {university.shop_count === 0 && (
                  <button type="button" disabled={isPending} onClick={() => remove(university)} className={btnDanger}>{t.inst.remove}</button>
                )}
                </div>
              </li>
            ))}
          </ul>
          {shownList.length > shown && (
            <button type="button" onClick={() => setShown((n) => n + 50)} className={`${btnPlain} self-center`}>{t.inst.showMore(shownList.length - shown)}</button>
          )}
          </>
        ))}

      {tab === "additions" &&
        (additions.length === 0 ? (
          <EmptyState title={t.inst.noAdditions} />
        ) : (
          <ul className="card divide-y divide-line overflow-hidden">
            {additions.map((u) => (
              <li key={u.university_uid} className="flex flex-wrap items-center gap-3 px-4 py-3.5 text-sm md:px-5">
                <div className="min-w-0 flex-1">
                  <p className="text-base font-semibold leading-tight">{u.university_name}</p>
                  <p className="text-xs text-muted">{[u.short_name, t.inst[u.institution_type], u.city].filter(Boolean).join(", ")}</p>
                  <p className="text-xs text-muted">{t.inst.askedBy(u.requested_by_name ?? "—", adminDate(u.created_at, lang))}</p>
                </div>
                <div className="flex w-full flex-wrap justify-end gap-2 md:w-auto">
                  <button type="button" disabled={isPending} onClick={() => edit(u)} className={btnPlain}>{t.inst.edit}</button>
                  <button type="button" disabled={isPending} onClick={() => decide(u, "reject")} className={btnDanger}>{t.admin.reject}</button>
                  <button type="button" disabled={isPending} onClick={() => decide(u, "approve")} className={btnPrimary}>{t.admin.approve}</button>
                </div>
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

      {form && (
        <Modal
          title={form.uid ? t.inst.editTitle : t.inst.addTitle}
          onClose={() => setForm(null)}
          footer={
            <>
              <button type="button" onClick={() => setForm(null)} className={btnPlain}>{t.admin.cancel}</button>
              <button type="submit" form="university-form" disabled={isPending} className={btnPrimary}>{isPending ? t.admin.adding : form.uid ? t.inst.save : t.admin.addUniversity}</button>
            </>
          }
        >
          <form id="university-form" onSubmit={save} className="flex flex-col gap-4">
            <ImageUpload label={t.admin.logo} folder="universities" round value={form.logoUrl} onUploaded={(url) => setForm((f) => f && { ...f, logoUrl: url })} />
            <Field label={t.inst.name}><input required minLength={3} maxLength={150} value={form.name} onChange={(e) => setForm((f) => f && { ...f, name: e.target.value })} className={FIELD} /></Field>
            <Field label={t.inst.kind}>
              <select required value={form.type} onChange={(e) => setForm((f) => f && { ...f, type: e.target.value })} className={FIELD}>
                <option value="" disabled>{t.inst.chooseKind}</option>
                {INSTITUTION_TYPES.map((type) => <option key={type} value={type}>{t.inst[type]}</option>)}
              </select>
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label={t.inst.city}><input required minLength={2} maxLength={60} value={form.city} onChange={(e) => setForm((f) => f && { ...f, city: e.target.value })} className={FIELD} /></Field>
              <Field label={t.inst.shortName}><input maxLength={20} value={form.shortName} onChange={(e) => setForm((f) => f && { ...f, shortName: e.target.value })} className={FIELD} /></Field>
            </div>
            <Field label={t.admin.descriptionOptional}><textarea rows={3} value={form.description} onChange={(e) => setForm((f) => f && { ...f, description: e.target.value })} className={`${FIELD} resize-none`} /></Field>
          </form>
        </Modal>
      )}
    </>
  );
}
