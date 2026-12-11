"use client";

import { useRef, useState, useTransition } from "react";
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
      addToast(res.ok ? done : data.message || "Something went wrong. Try again.", res.ok ? "success" : "error");
      if (res.ok) router.refresh();
      return res.ok;
    } catch {
      addToast("No connection. Try again.", "error");
      return false;
    }
  };

  const addUniversity = (e: React.FormEvent) => {
    e.preventDefault();
    if (!logoUrl) return addToast("Add the logo.", "error");
    startTransition(async () => {
      if (!(await request("/admin/api/universities", "POST", { name: name.trim(), description, logo_url: logoUrl }, "University added"))) return;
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
        await request("/admin/api/universities", "PATCH", { university_uid: universityUid, logo_url: url }, "Logo changed");
      } catch (err) {
        addToast(err instanceof Error ? err.message : "The logo was not uploaded. Try again.", "error");
      }
    });
  };

  const answer = (id: number, action: "approve" | "reject") =>
    startTransition(async () => {
      await request("/admin/api/university-requests", "POST", { request_id: id, action }, action === "approve" ? "Request approved" : "Request rejected");
    });

  return (
    <>
      <TabHeader title="Universities" text="Add universities and check the shops that want to join.">
        <button type="button" onClick={() => setIsAdding(true)} className={btnPrimary}><PlusCircle size={18} /> Add university</button>
      </TabHeader>
      <AdminTabs
        value={tab}
        onChange={setTab}
        tabs={[
          { id: "universities", label: "Universities", count: universities.length },
          { id: "requests", label: "Requests to check", count: waiting.length },
        ]}
      />

      {tab === "universities" &&
        (universities.length === 0 ? (
          <EmptyState title="No universities yet" text="Add one so shops can join it." />
        ) : (
          <ul className="card divide-y divide-line overflow-hidden">
            {universities.map((university) => (
              <li key={university.university_uid} className="flex items-center gap-3 px-4 py-3 text-sm md:px-5">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-brand/10 text-brand">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {university.logo_url ? <img src={university.logo_url} alt="" className="h-full w-full object-cover" /> : <Building size={22} stroke={1.5} />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-base font-semibold leading-tight">{university.university_name}</p>
                  <p className="text-xs text-muted">{university.shop_count} {university.shop_count === 1 ? "shop" : "shops"}</p>
                </div>
                <button
                  type="button"
                  disabled={isPending}
                  aria-label={`Change the logo of ${university.university_name}`}
                  onClick={() => {
                    setLogoFor(university.university_uid);
                    logoRef.current?.click();
                  }}
                  className={btnPlain}
                >
                  {university.logo_url ? "Change logo" : "Add logo"}
                </button>
              </li>
            ))}
          </ul>
        ))}

      {tab === "requests" &&
        (requests.length === 0 ? (
          <EmptyState title="No requests yet" text="When a shop wants to join a university, you check it here." />
        ) : (
          [...waiting, ...requests.filter((item) => item.status !== "pending")].map((item) => (
            <article key={item.id} className="card overflow-hidden text-sm">
              <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3.5 md:px-5">
                <div className="min-w-0">
                  <h3 className="text-base font-bold leading-tight">{item.shop_name}</h3>
                  <p>
                    {item.status === "approved" ? "Joined" : item.status === "rejected" ? "Asked to join" : "Wants to join"} {item.university_name}
                  </p>
                </div>
                <Status value={item.status} />
              </header>
              <div className="flex flex-col gap-4 px-4 py-4 md:px-5">
                <p>
                  Student ID <span className="font-semibold">{item.student_id}</span>
                  <span className="block text-muted">{item.shop_email}, {item.shop_phone}, asked {adminDate(item.created_at)}</span>
                </p>
                <DocumentView url={`/admin/api/documents/sid/${item.id}`} name="student ID card" />
              </div>
              {item.status === "pending" && (
                <footer className="flex justify-end gap-2 border-t border-line px-4 py-3 md:px-5">
                  <button type="button" disabled={isPending} onClick={() => answer(item.id, "reject")} className={btnDanger}>Reject</button>
                  <button type="button" disabled={isPending} onClick={() => answer(item.id, "approve")} className={btnPrimary}>Approve</button>
                </footer>
              )}
            </article>
          ))
        ))}

      <input
        ref={logoRef}
        type="file"
        accept="image/*"
        aria-label="New logo"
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
      {logoSrc && <ImageCropModal src={logoSrc} title="Crop the logo" onClose={() => setLogoSrc(null)} onCropped={changeLogo} />}

      {isAdding && (
        <Modal
          title="Add a university"
          onClose={() => setIsAdding(false)}
          footer={
            <>
              <button type="button" onClick={() => setIsAdding(false)} className={btnPlain}>Cancel</button>
              <button type="submit" form="university-form" disabled={isPending} className={btnPrimary}>{isPending ? "Adding..." : "Add university"}</button>
            </>
          }
        >
          <form id="university-form" onSubmit={addUniversity} className="flex flex-col gap-4">
            <ImageUpload label="Logo" folder="universities" round value={logoUrl} onUploaded={setLogoUrl} />
            <Field label="Name"><input required maxLength={200} value={name} onChange={(e) => setName(e.target.value)} className={FIELD} /></Field>
            <Field label="Description (optional)"><textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} className={`${FIELD} resize-none`} /></Field>
          </form>
        </Modal>
      )}
    </>
  );
}
