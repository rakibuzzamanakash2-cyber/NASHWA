"use client";

import Image from "next/image";
import { Building, Camera, EditOne, Mail, Pin, Telephone } from "@mynaui/icons-react";
import { btnPlain, btnPrimary } from "@/lib/buttons";
import { TabHeader } from "./DashboardMenu";

type PhotoType = "cover" | "profile";

interface SettingsTabProps {
  shop: {
    shop_name: string;
    shop_email: string;
    shop_phone: string;
    shop_location: string;
    cover_photo_url?: string | null;
    profile_photo_url?: string | null;
    instagram_url?: string | null;
    facebook_url?: string | null;
    university_name?: string | null;
    university_status?: string | null;
  };
  uploading: PhotoType | null;
  onChoosePhoto: (type: PhotoType) => void;
  onViewPhoto: (type: PhotoType) => void;
  bio: string;
  isEditingBio: boolean;
  onBioChange: (text: string) => void;
  onEditBio: () => void;
  onCancelBio: () => void;
  onSaveBio: () => void;
  onEditInfo: () => void;
  onJoinUniversity: () => void;
  onSwitch: () => void;
}

const Spinner = () => (
  <span className="absolute inset-0 flex items-center justify-center bg-white/70">
    <span className="h-6 w-6 animate-spin rounded-full border-2 border-brand border-t-transparent" />
  </span>
);

export default function SettingsTab(props: SettingsTabProps) {
  const { shop, uploading, onChoosePhoto, onViewPhoto, bio, isEditingBio } = props;
  const openPhoto = (type: PhotoType, url?: string | null) => (url ? onViewPhoto(type) : onChoosePhoto(type));

  return (
    <>
      <TabHeader title="Shop settings" text="This is what customers see on your shop page." />

      <section className="card overflow-hidden">
        <button
          type="button"
          onClick={() => openPhoto("cover", shop.cover_photo_url)}
          aria-label={shop.cover_photo_url ? "View cover photo" : "Add cover photo"}
          className="gamcha relative block h-36 md:h-48 w-full !rounded-none cursor-pointer"
        >
          {shop.cover_photo_url && <Image src={shop.cover_photo_url} alt="" fill sizes="(max-width: 768px) 100vw, 60vw" className="object-cover" />}
          <span className="absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-2 text-sm font-semibold leading-none">
            <Camera size={16} /> {shop.cover_photo_url ? "Change cover" : "Add cover"}
          </span>
          {uploading === "cover" && <Spinner />}
        </button>
        <div className="flex items-end gap-4 px-4 pb-4 md:px-5">
          <button
            type="button"
            onClick={() => openPhoto("profile", shop.profile_photo_url)}
            aria-label={shop.profile_photo_url ? "View profile photo" : "Add profile photo"}
            className="relative -mt-8 h-24 w-24 shrink-0 overflow-hidden !rounded-full border-4 border-white bg-[#f6e9e8] text-brand cursor-pointer flex items-center justify-center"
          >
            {shop.profile_photo_url ? <Image src={shop.profile_photo_url} alt="" fill sizes="96px" className="object-cover" /> : <Camera size={26} />}
            {uploading === "profile" && <Spinner />}
          </button>
          <div className="min-w-0 pt-3">
            <p className="text-xl font-bold leading-tight wrap-break-word">{shop.shop_name}</p>
            <button type="button" onClick={() => onChoosePhoto("profile")} className="text-sm text-brand hover:underline cursor-pointer">
              {shop.profile_photo_url ? "Change photo" : "Add photo"}
            </button>
          </div>
        </div>
      </section>

      <div className="grid items-start gap-4 lg:grid-cols-2">
        <section className="card flex flex-col gap-3 p-4 md:p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-base font-bold">About your shop</h2>
            {!isEditingBio && bio && (
              <button type="button" onClick={props.onEditBio} className="inline-flex items-center gap-1 text-sm text-brand hover:underline cursor-pointer">
                <EditOne size={16} /> Edit
              </button>
            )}
          </div>
          {isEditingBio ? (
            <>
              <textarea
                value={bio}
                onChange={(e) => props.onBioChange(e.target.value)}
                aria-label="About your shop"
                placeholder="What do you make, and why? How fast do you deliver?"
                rows={5}
                autoFocus
                className="w-full resize-none border border-line p-3 text-sm outline-none focus:border-brand"
              />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={props.onCancelBio} className={btnPlain}>Cancel</button>
                <button type="button" onClick={props.onSaveBio} className={btnPrimary}>Save</button>
              </div>
            </>
          ) : bio ? (
            <p className="whitespace-pre-wrap text-sm wrap-break-word">{bio}</p>
          ) : (
            <>
              <p className="text-sm text-muted">Tell people what you make and how you deliver.</p>
              <button type="button" onClick={props.onEditBio} className={`${btnPlain} w-fit`}>Write about your shop</button>
            </>
          )}
        </section>

        <section className="card flex flex-col gap-3 p-4 md:p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-base font-bold">Contact</h2>
            <button type="button" onClick={props.onEditInfo} className="inline-flex items-center gap-1 text-sm text-brand hover:underline cursor-pointer">
              <EditOne size={16} /> Edit
            </button>
          </div>
          <ul className="flex flex-col gap-2 text-sm">
            <li className="flex items-center gap-2.5"><Mail size={17} className="shrink-0 text-brand" /><span className="truncate">{shop.shop_email}</span></li>
            <li className="flex items-center gap-2.5"><Telephone size={17} className="shrink-0 text-brand" />{shop.shop_phone}</li>
            <li className="flex items-center gap-2.5"><Pin size={17} className="shrink-0 text-brand" />{shop.shop_location}</li>
            {[shop.instagram_url, shop.facebook_url].map((url) => url && (
              <li key={url}><a href={url} target="_blank" rel="noopener noreferrer" className="block truncate text-brand hover:underline">{url.replace(/^https?:\/\/(www\.)?/, "")}</a></li>
            ))}
          </ul>
        </section>

        <section className="card flex flex-col gap-3 p-4 md:p-5">
          <h2 className="text-base font-bold">University</h2>
          {shop.university_name && shop.university_status !== "rejected" ? (
            <div className="flex items-center gap-3 text-sm">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand/10 text-brand"><Building size={20} /></span>
              <div>
                <p className="font-semibold">{shop.university_name}</p>
                <p className={shop.university_status === "approved" ? "text-emerald-700" : "text-amber-800"}>
                  {shop.university_status === "approved" ? "Approved" : "An admin is checking your request"}
                </p>
              </div>
            </div>
          ) : (
            <>
              <p className="text-sm text-muted">
                {shop.university_status === "rejected"
                  ? `Your request to join ${shop.university_name} was not approved. Check your student ID and try again.`
                  : "Join your university so students there can find your shop."}
              </p>
              <button type="button" onClick={props.onJoinUniversity} className={`${btnPlain} w-fit`}>Join a university</button>
            </>
          )}
        </section>

        <section className="card flex flex-col gap-3 p-4 md:hidden">
          <h2 className="text-base font-bold">Buying something?</h2>
          <button type="button" onClick={props.onSwitch} className={`${btnPlain} w-fit`}>Switch to customer</button>
        </section>
      </div>
    </>
  );
}
