"use client";

import { useEffect, useRef, useState } from "react";
import { Image as ImageIcon, Plus, Trash, X } from "@mynaui/icons-react";
import Field, { FIELD } from "@/components/Field";
import Modal from "@/components/Modal";
import { btnPlain, btnPrimary } from "@/lib/buttons";
import { CATEGORIES } from "@/lib/categories";
import { uploadImageToCloudinary } from "@/lib/cloudinary-upload";
import { taka } from "@/lib/taka";
import { useToastStore } from "@/zustand/toastStore";
import ListingTypeField, { type ListingType } from "./ListingTypeField";
import { useT } from "@/i18n/client";

const MAX_PHOTOS = 4;

interface EditableProduct {
  product_uid: string;
  title: string;
  description: string | null;
  price: string | number;
  original_price?: string | number | null;
  discount_percent?: string | number | null;
  category?: string | null;
  product_type?: string;
  inside_delivery_charge?: string | number | null;
  outside_delivery_charge?: string | number | null;
  free_on_campus_delivery?: boolean;
  variants?: unknown;
  image_urls?: string[];
  product_details?: unknown;
  stock_count?: number | null;
}

interface ProductFormProps {
  shopUid: string;
  // Given when an existing product is edited
  product?: EditableProduct;
  onClose: () => void;
  onSaved: () => void;
}

interface Photo {
  key: string;
  url: string;
  // Only a new photo has a file. It is uploaded when the form is saved.
  file?: File;
}

interface Row {
  name: string;
  value: string;
}

// Details and choices are saved as JSON
function readList(value: unknown): Record<string, unknown>[] {
  try {
    const list = typeof value === "string" ? JSON.parse(value) : value;
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

const numberText = (value: unknown) => (value === null || value === undefined || value === "" ? "" : String(Number(value)));

function Section({ title, text, children }: { title: string; text?: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3 border-t border-line pt-5 first:border-0 first:pt-0">
      <div>
        <h3 className="text-base font-bold leading-tight">{title}</h3>
        {text && <p className="text-sm text-muted">{text}</p>}
      </div>
      {children}
    </section>
  );
}

interface RowsProps {
  rows: Row[];
  onChange: (rows: Row[]) => void;
  addLabel: string;
  nameHint: string;
  valueHint: string;
}

function Rows({ rows, onChange, addLabel, nameHint, valueHint }: RowsProps) {
  const t = useT();
  const update = (index: number, change: Partial<Row>) => onChange(rows.map((row, i) => (i === index ? { ...row, ...change } : row)));
  return (
    <>
      {rows.map((row, index) => (
        <div key={index} className="flex items-center gap-2">
          <input aria-label={t.dash.nameX(nameHint)} placeholder={nameHint} value={row.name} onChange={(e) => update(index, { name: e.target.value })} className={`${FIELD} !w-2/5`} />
          <input aria-label={t.dash.valueX(valueHint)} placeholder={valueHint} value={row.value} onChange={(e) => update(index, { value: e.target.value })} className={`${FIELD} min-w-0 flex-1`} />
          <button type="button" aria-label={t.dash.removeThisLine} onClick={() => onChange(rows.filter((_, i) => i !== index))} className="p-2 text-muted cursor-pointer hover:text-red-700">
            <Trash size={19} />
          </button>
        </div>
      ))}
      <button type="button" onClick={() => onChange([...rows, { name: "", value: "" }])} className="inline-flex w-fit items-center gap-1 text-sm font-semibold text-brand cursor-pointer hover:underline">
        <Plus size={17} /> {addLabel}
      </button>
    </>
  );
}

// The window to add a new product or edit an old one
export default function ProductForm({ shopUid, product, onClose, onSaved }: ProductFormProps) {
  const t = useT();
  const addToast = useToastStore((s) => s.addToast);
  const photoRef = useRef<HTMLInputElement>(null);
  const isEventProduct = product?.product_type === "event";

  const [photos, setPhotos] = useState<Photo[]>(() => (product?.image_urls ?? []).map((url) => ({ key: url, url })));
  const [title, setTitle] = useState(product?.title ?? "");
  const [description, setDescription] = useState(product?.description ?? "");
  const [category, setCategory] = useState(product?.category ?? "");
  const [price, setPrice] = useState(numberText(product?.original_price ?? product?.price));
  const [discount, setDiscount] = useState(Number(product?.discount_percent) ? numberText(product?.discount_percent) : "");
  const [campusCharge, setCampusCharge] = useState(numberText(product?.inside_delivery_charge));
  const [homeCharge, setHomeCharge] = useState(numberText(product?.outside_delivery_charge));
  const [freeCampus, setFreeCampus] = useState(!!product?.free_on_campus_delivery);
  const [stock, setStock] = useState(product?.stock_count == null ? "" : String(product.stock_count));
  const [listing, setListing] = useState<ListingType>({ type: product?.product_type === "preorder" ? "preorder" : "regular", eventUid: "" });
  const [details, setDetails] = useState<Row[]>(() => readList(product?.product_details).map((row) => ({ name: String(row.name ?? ""), value: String(row.value ?? "") })));
  const [choices, setChoices] = useState<Row[]>(() =>
    readList(product?.variants).map((row) => ({ name: String(row.name ?? ""), value: Array.isArray(row.options) ? row.options.join(", ") : "" })),
  );
  const [progress, setProgress] = useState("");
  const [saving, setSaving] = useState(false);

  // Free the memory used by the previews of new photos
  const photosRef = useRef(photos);
  useEffect(() => {
    photosRef.current = photos;
  }, [photos]);
  useEffect(() => () => photosRef.current.forEach((photo) => photo.file && URL.revokeObjectURL(photo.url)), []);

  const addPhotos = (files: FileList | null) => {
    const chosen = Array.from(files ?? []).filter((file) => file.type.startsWith("image/"));
    const room = MAX_PHOTOS - photos.length;
    if (chosen.length > room) addToast(t.dash.productCanHaveX(MAX_PHOTOS), "error");
    setPhotos([...photos, ...chosen.slice(0, room).map((file) => ({ key: crypto.randomUUID(), url: URL.createObjectURL(file), file }))]);
    if (photoRef.current) photoRef.current.value = "";
  };

  const removePhoto = (photo: Photo) => {
    if (photo.file) URL.revokeObjectURL(photo.url);
    setPhotos(photos.filter((item) => item.key !== photo.key));
  };

  const fullPrice = Number(price) || 0;
  const percent = Number(discount) || 0;
  const salePrice = percent > 0 ? Math.round(fullPrice * (100 - percent)) / 100 : fullPrice;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (photos.length === 0) return addToast(t.dash.addAtLeastOne, "error");
    if (listing.type === "event" && !listing.eventUid) return addToast(t.dash.chooseEvent2, "error");

    setSaving(true);
    try {
      const images: string[] = [];
      const newPhotos = photos.filter((photo) => photo.file).length;
      let uploaded = 0;
      for (const photo of photos) {
        if (!photo.file) {
          images.push(photo.url);
          continue;
        }
        uploaded += 1;
        setProgress(t.dash.uploadingPhotoXOf(uploaded, newPhotos));
        const url = await uploadImageToCloudinary(photo.file, "nashwa_products");
        images.push(url);
        // Keep the address, so trying again doesn't upload the photo twice
        setPhotos((prev) => prev.map((item) => (item.key === photo.key ? { key: item.key, url } : item)));
      }
      setProgress(t.dash.saving);

      const body = {
        title: title.trim(),
        description: description.trim(),
        category,
        price: salePrice,
        originalPrice: percent > 0 ? fullPrice : null,
        discountPercent: percent,
        insideDeliveryCharge: Number(campusCharge) || 0,
        outsideDeliveryCharge: Number(homeCharge) || 0,
        freeOnCampusDelivery: freeCampus,
        stockCount: stock.trim() === "" ? null : Number(stock),
        images,
        productDetails: details.map((row) => ({ name: row.name.trim(), value: row.value.trim() })).filter((row) => row.name && row.value),
        variants: choices
          .map((row) => ({ name: row.name.trim(), options: [...new Set(row.value.split(",").map((option) => option.trim()).filter(Boolean))] }))
          .filter((row) => row.name && row.options.length > 0),
        productType: isEventProduct ? undefined : listing.type,
        ...(product ? {} : { shopUid, currency: "BDT", eventUid: listing.type === "event" ? listing.eventUid : undefined }),
      };
      const res = await fetch(product ? `/api/products/${product.product_uid}` : "/api/products", {
        method: product ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json", "X-Requested-With": "XMLHttpRequest" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) return addToast(data.error || t.dash.couldnTSaveProduct, "error");

      addToast(product ? t.dash.changesSaved : listing.type === "event" ? t.dash.sentAdminChecksIt : t.dash.productAdded, "success");
      onSaved();
      onClose();
    } catch (err) {
      addToast(err instanceof Error && err.message ? err.message : t.dash.noConnectionTryAgain, "error");
    } finally {
      setSaving(false);
      setProgress("");
    }
  };

  return (
    <Modal
      title={product ? t.dash.editProduct : t.dash.addProduct2}
      onClose={() => !saving && onClose()}
      size="lg"
      footer={
        <>
          <p className="mr-auto text-sm text-muted" role="status">{progress && `${progress}...`}</p>
          <button type="button" onClick={onClose} disabled={saving} className={btnPlain}>{t.dash.cancel}</button>
          <button type="submit" form="product-form" disabled={saving} className={btnPrimary}>{product ? t.dash.saveChanges : t.dash.addProduct}</button>
        </>
      }
    >
      <form id="product-form" onSubmit={handleSubmit} className="flex flex-col gap-6">
        <Section title={t.dash.photos} text={t.dash.upTo4First}>
          <div className="grid grid-cols-4 gap-2 sm:gap-3">
            {photos.map((photo, index) => (
              <div key={photo.key} className="relative aspect-square overflow-hidden rounded-lg border border-line bg-page">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={photo.url} alt={t.dash.photoX(index + 1)} className="h-full w-full object-cover" />
                <button type="button" onClick={() => removePhoto(photo)} aria-label={t.dash.removePhotoX(index + 1)} className="absolute top-1 right-1 flex h-7 w-7 items-center justify-center !rounded-full bg-black/65 text-white cursor-pointer hover:bg-black">
                  <X size={15} />
                </button>
                {index > 0 && (
                  <button
                    type="button"
                    onClick={() => setPhotos([photo, ...photos.filter((item) => item.key !== photo.key)])}
                    className="absolute inset-x-0 bottom-0 !rounded-none bg-black/65 py-1.5 text-xs font-semibold leading-none text-white cursor-pointer hover:bg-black"
                  >
                    {t.dash.makeFirst}
                  </button>
                )}
              </div>
            ))}
            {photos.length < MAX_PHOTOS && (
              <button
                type="button"
                onClick={() => photoRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  addPhotos(e.dataTransfer.files);
                }}
                className={`flex flex-col items-center justify-center gap-1 border border-dashed border-[#a09b97] text-sm font-semibold text-muted cursor-pointer hover:border-brand hover:text-brand ${photos.length === 0 ? "col-span-4 h-32" : "aspect-square"}`}
              >
                <ImageIcon size={24} stroke={1.5} />
                {photos.length === 0 ? t.dash.addPhotos : t.dash.add}
              </button>
            )}
          </div>
          <input ref={photoRef} type="file" multiple accept="image/*" aria-label={t.dash.choosePhotos} onChange={(e) => addPhotos(e.target.files)} className="hidden" />
        </Section>

        <Section title={t.dash.whatItIs}>
          <Field label={t.dash.name}>
            <input required maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} className={FIELD} />
          </Field>
          <Field label={t.dash.category}>
            <select required value={category} onChange={(e) => setCategory(e.target.value)} className={FIELD}>
              <option value="" disabled>{t.dash.chooseCategory}</option>
              {CATEGORIES.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </Field>
          <Field label={t.dash.description}>
            <textarea rows={4} value={description} onChange={(e) => setDescription(e.target.value)} placeholder={t.dash.whatIsItMade} className={`${FIELD} resize-none`} />
          </Field>
        </Section>

        <Section title={t.dash.price}>
          <div className="grid grid-cols-2 gap-3">
            <Field label={t.dash.price2}>
              <input required type="number" inputMode="decimal" min="1" step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} className={FIELD} />
            </Field>
            <Field label={t.dash.discount}>
              <input type="number" inputMode="numeric" min="0" max="99" step="1" placeholder="0" value={discount} onChange={(e) => setDiscount(e.target.value)} className={FIELD} />
            </Field>
          </div>
          <Field label={t.controls.stockLabel}>
            <input type="number" inputMode="numeric" min="0" max="100000" step="1" placeholder={t.controls.stockPlaceholder} value={stock} onChange={(e) => setStock(e.target.value)} className={FIELD} />
          </Field>
          <p className="-mt-1 text-xs text-muted">{t.controls.stockHint}</p>
          {percent > 0 && percent < 100 && fullPrice > 0 && (
            <p className="text-sm">
              Customers pay <span className="font-bold">{taka(salePrice)}</span> <span className="text-muted line-through">{taka(fullPrice)}</span>
            </p>
          )}
        </Section>

        <Section title={t.dash.deliveryCharge}>
          <div className="grid grid-cols-2 gap-3">
            <Field label={t.dash.onCampus}>
              <input type="number" inputMode="decimal" min="0" step="0.01" placeholder="0" disabled={freeCampus} value={freeCampus ? "" : campusCharge} onChange={(e) => setCampusCharge(e.target.value)} className={FIELD} />
            </Field>
            <Field label={t.dash.homeDelivery}>
              <input type="number" inputMode="decimal" min="0" step="0.01" placeholder="0" value={homeCharge} onChange={(e) => setHomeCharge(e.target.value)} className={FIELD} />
            </Field>
          </div>
          <label className="flex w-fit items-center gap-2 text-sm cursor-pointer">
            <input type="checkbox" checked={freeCampus} onChange={(e) => setFreeCampus(e.target.checked)} className="h-4.5 w-4.5 accent-brand" />
            {t.dash.freeDeliveryOnCampus}
          </label>
        </Section>

        {!isEventProduct && (
          <Section title={t.dash.howYouSellIt}>
            <ListingTypeField value={listing} onChange={setListing} allowEvent={!product} />
          </Section>
        )}

        <Section title={t.dash.choices} text={t.dash.thingsCustomerPicksLike}>
          <Rows rows={choices} onChange={setChoices} addLabel={t.dash.addChoice} nameHint={t.dash.size} valueHint="S, M, L" />
        </Section>

        <Section title={t.dash.details} text={t.dash.factsAboutProductLike}>
          <Rows rows={details} onChange={setDetails} addLabel={t.dash.addDetail} nameHint={t.dash.fabric} valueHint={t.dash.cotton} />
        </Section>
      </form>
    </Modal>
  );
}
