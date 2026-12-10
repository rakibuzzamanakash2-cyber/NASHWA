"use client";

import { useState } from "react";
import { useToastStore } from "@/zustand/toastStore";
import { PlusCircle, Trash, Plus } from "@mynaui/icons-react";
import { uploadImageToCloudinary } from "@/lib/cloudinary-upload";
import { CATEGORIES } from "@/lib/categories";
import DeliveryFields, { toDeliveryNumbers, type DeliveryValues } from "./DeliveryFields";
import ListingTypeField, { type ListingType } from "./ListingTypeField";

interface OptionField {
  name: string;
  value: string;
}

interface VariantField {
  name: string;
  rawValue: string;
}

export default function AddProductModal({
  shopUid,
  onClose,
  onCreated,
}: {
  shopUid: string;
  onClose: () => void;
  onCreated?: () => void;
}) {
  const addToast = useToastStore((s) => s.addToast);
  const [isSubmitting, setSubmitting] = useState(false);
  const [uploadProgressText, setUploadProgressText] = useState("");

  // Form states:
  // 1. Images
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  
  // 2. Caption
  const [description, setDescription] = useState("");
  
  // 3. Product Name
  const [title, setTitle] = useState("");
  
  // 4. Price
  const [price, setPrice] = useState("");
  const [currency, setCurrency] = useState("BDT");
  
  // 5. Delivery Charge
  const [delivery, setDelivery] = useState<DeliveryValues>({ campus: "", home: "", freeCampus: false });

  // Regular, pre-order or event product
  const [listing, setListing] = useState<ListingType>({ type: "regular", eventUid: "" });
  
  // 6. Category
  const [category, setCategory] = useState("");
  
  // 7. Discount
  const [discountPercent, setDiscountPercent] = useState("");
  
  // 8. Product Options (Specifications)
  const [options, setOptions] = useState<OptionField[]>([]);

  // 9. Product Variants (Selectable Purchase Choices)
  const [variants, setVariants] = useState<VariantField[]>([]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const filesArray = Array.from(e.target.files);
      setSelectedFiles((prev) => {
        const combined = [...prev, ...filesArray];
        if (combined.length > 4) {
          addToast("You can select up to 4 images maximum", "error");
        }
        return combined.slice(0, 4);
      });
    }
  };

  const removeSelectedFile = (index: number) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const addOptionField = () => {
    setOptions([...options, { name: "", value: "" }]);
  };

  const removeOptionField = (index: number) => {
    setOptions(options.filter((_, i) => i !== index));
  };

  const updateOptionField = (index: number, key: keyof OptionField, value: string) => {
    const updated = [...options];
    updated[index][key] = value;
    setOptions(updated);
  };

  const addVariantField = () => {
    setVariants([...variants, { name: "", rawValue: "" }]);
  };

  const removeVariantField = (index: number) => {
    setVariants(variants.filter((_, i) => i !== index));
  };

  const updateVariantField = (index: number, key: keyof VariantField, value: string) => {
    const updated = [...variants];
    updated[index][key] = value;
    setVariants(updated);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedFiles.length === 0) {
      return addToast("Please select at least 1 image", "error");
    }
    if (!title || !price || !category) {
      return addToast("Please fill all required fields (*)", "error");
    }
    if (listing.type === "event" && !listing.eventUid) {
      return addToast("Please choose an event", "error");
    }

    const basePrice = parseFloat(price);
    const discount = discountPercent ? parseFloat(discountPercent) : 0;
    const finalPrice = discount > 0 ? basePrice * (1 - discount / 100) : basePrice;
    const origPrice = discount > 0 ? basePrice : null;

    const processedOptions = options
      .map(o => ({ name: o.name.trim(), value: o.value.trim() }))
      .filter(o => o.name && o.value);

    const processedVariants = variants
      .map((v) => {
        const name = v.name.trim();
        const options = v.rawValue
          .split(",")
          .map((o) => o.trim())
          .filter(Boolean);
        return { name, options };
      })
      .filter((v) => v.name && v.options.length > 0);

    setSubmitting(true);
    try {
      // 1. Upload files to Cloudinary one by one
      const uploadedUrls: string[] = [];
      for (let i = 0; i < selectedFiles.length; i++) {
        setUploadProgressText(`Uploading image ${i + 1} of ${selectedFiles.length}...`);
        const url = await uploadImageToCloudinary(selectedFiles[i], "nashwa_products");
        uploadedUrls.push(url);
      }

      setUploadProgressText("Creating product listing...");

      // 2. Post data to DB
      const res = await fetch("/api/products", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "XMLHttpRequest",
        },
        body: JSON.stringify({
          shopUid,
          title,
          description,
          price: finalPrice,
          originalPrice: origPrice,
          discountPercent: discount,
          currency,
          ...toDeliveryNumbers(delivery),
          category,
          productType: listing.type,
          eventUid: listing.type === "event" ? listing.eventUid : undefined,
          images: uploadedUrls,
          productDetails: processedOptions,
          variants: processedVariants,
        }),
      });

      const j = await res.json();
      if (res.ok) {
        addToast(
          listing.type === "event"
            ? "Sent for checking. It goes live after an admin approves it."
            : "Product created successfully!",
          "success",
        );
        onCreated?.();
        onClose();
      } else {
        addToast(j.error || "Failed to create product", "error");
      }
    } catch (err) {
      console.error(err);
      addToast("Failed to upload images or save product due to network error", "error");
    } finally {
      setSubmitting(false);
      setUploadProgressText("");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <form
        onSubmit={handleCreate}
        className="relative z-10 w-full max-w-4xl overflow-hidden border border-line bg-white shadow-2xl rounded-lg flex flex-col max-h-[90vh]"
      >
        {/* Header */}
        <div className="border-b border-line bg-[#fcfcfd] px-6 py-5">
          <div className="mt-1 flex items-start justify-between gap-4">
            <div>
              <h3 className="text-xl font-bold text-[#1a1a1a]">Add a product</h3>
              <p className="mt-1 text-xs text-muted">
                Good photos and a clear price help people decide.
              </p>
            </div>
            <div className="hidden rounded-lg border border-line bg-white px-4 py-2 text-right md:block">
              <p className="text-2xs text-muted">Selected Images</p>
              <p className="text-sm font-semibold text-[#1a1a1a]">{selectedFiles.length} of 4</p>
            </div>
          </div>
        </div>

        {/* Scrollable Form Body */}
        <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-6 custom-scrollbar">
          
          <ListingTypeField value={listing} onChange={setListing} />

          {/* STEP 1: Product Images selection */}
          <div className="flex flex-col gap-3">
            <div className="flex justify-between items-center">
              <label className="text-2xs font-bold text-brand flex items-center gap-1.5">
                <span>1. Photos</span>
                <span className="text-brand">*</span>
              </label>
              <span className="text-2xs text-muted font-normal">Up to 4</span>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-4 items-start">
              {/* Selector Box */}
              <div className="sm:col-span-1">
                <input
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                  id="image-picker"
                  disabled={selectedFiles.length >= 4}
                />
                <label
                  htmlFor="image-picker"
                  className={`w-full h-28 sm:h-auto sm:aspect-square border border-dashed flex flex-col justify-center items-center gap-1 text-xs font-semibold cursor-pointer transition-colors ${
                    selectedFiles.length >= 4
                      ? "bg-gray-50 border-line text-muted cursor-not-allowed"
                      : "border-line text-muted hover:border-brand hover:text-brand bg-[#fbf9f8]"
                  }`}
                >
                  <Plus size={20} />
                  <span>Choose</span>
                </label>
              </div>

              {/* Previews List */}
              <div className="sm:col-span-4 grid grid-cols-4 gap-3">
                {selectedFiles.map((file, i) => (
                  <div key={i} className="relative aspect-square border border-line bg-gray-50 group overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={URL.createObjectURL(file)}
                      alt="Selected preview"
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => removeSelectedFile(i)}
                      className="absolute top-1.5 right-1.5 bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center text-2xs shadow-sm hover:bg-red-600 transition-colors cursor-pointer"
                      title="Remove image"
                    >
                      ✕
                    </button>
                    <span className="absolute bottom-0 left-0 right-0 bg-black/60 text-white text-2xs text-center py-0.5 truncate">
                      {file.name}
                    </span>
                  </div>
                ))}
                {selectedFiles.length === 0 && (
                  <div className="col-span-4 aspect-video sm:aspect-auto sm:h-20 border border-dashed border-line rounded-lg flex items-center justify-center text-xs text-muted">
                    No images selected yet. Choose up to 4 photos.
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* STEP 2: Caption (Description) */}
          <div className="flex flex-col gap-1 border-t border-line pt-5">
            <label className="text-2xs font-bold text-brand">
              2. Caption / Description
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What is it made of? What sizes or colors are there?"
              className="min-h-20 w-full resize-none border border-line bg-white px-3 py-2 text-xs outline-none transition-colors focus:border-brand rounded-lg"
              rows={3}
            />
          </div>

          {/* STEP 3: Product Name (Title) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-line pt-5">
            <div className="flex flex-col gap-1">
              <label className="text-2xs font-bold text-brand">
                3. Product Name <span className="text-brand">*</span>
              </label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                placeholder="Product title"
                className="w-full border border-line bg-white px-3 py-2 text-xs outline-none transition-colors focus:border-brand rounded-lg"
              />
            </div>

            {/* STEP 4: Price */}
            <div className="flex flex-col gap-1">
              <label className="text-2xs font-bold text-brand">
                4. Price <span className="text-brand">*</span>
              </label>
              <div className="flex items-center border border-line bg-white px-3 py-1.5 transition-colors focus-within:border-brand rounded-lg">
                <span className="text-xs text-muted font-bold">৳</span>
                <input
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  required
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="0.00"
                  className="ml-2 w-full border-0 bg-transparent text-xs outline-none text-[#1a1a1a]"
                />
              </div>
            </div>
          </div>

          {/* STEP 5: Delivery Charge */}
          <DeliveryFields values={delivery} onChange={setDelivery} />


          {/* STEP 6: Category selection */}
          <div className="grid grid-cols-1 gap-4 border-t border-line pt-5">
            <div className="flex flex-col gap-1">
              <label className="text-2xs font-bold text-brand">
                6. Category <span className="text-brand">*</span>
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                required
                className="w-full border border-line bg-white px-3 py-2 text-xs outline-none transition-colors focus:border-brand text-[#1a1a1a] rounded-lg"
              >
                <option value="" disabled>Select category</option>
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* STEP 7: Discount (Optional / N/A) */}
          <div className="flex flex-col gap-1 border-t border-line pt-5">
            <label className="text-2xs font-bold text-brand">
              7. Discount Percent (%) (Optional / N/A)
            </label>
            <input
              type="number"
              placeholder="e.g. 10 (blank for N/A)"
              value={discountPercent}
              onChange={(e) => setDiscountPercent(e.target.value)}
              className="w-full border border-line bg-white px-2.5 py-1.5 text-xs outline-none focus:border-brand rounded-lg"
            />
          </div>

          {/* STEP 8: Product Options (Specifications) */}
          <div className="flex flex-col gap-3.5 border-t border-line pt-5">
            <div className="flex justify-between items-center">
              <label className="text-2xs font-bold text-brand">
                8. Product Options / Specifications (e.g. Fabric: Cotton)
              </label>
              <button
                type="button"
                onClick={addOptionField}
                className="flex items-center gap-1 text-2xs font-bold text-brand hover:underline cursor-pointer"
              >
                <PlusCircle size={14} /> Add Option
              </button>
            </div>
            
            <div className="flex flex-col gap-3.5">
              {options.map((o, index) => (
                <div key={index} className="flex gap-2 items-start border border-line p-3 bg-gray-50 rounded-lg">
                  <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="Specification Name (e.g. Fabric)"
                      value={o.name}
                      onChange={(e) => updateOptionField(index, "name", e.target.value)}
                      className="w-full border border-line bg-white px-2.5 py-1.5 text-xs outline-none focus:border-brand rounded-lg"
                    />
                    <input
                      type="text"
                      placeholder="Specification Value (e.g. Cotton)"
                      value={o.value}
                      onChange={(e) => updateOptionField(index, "value", e.target.value)}
                      className="w-full border border-line bg-white px-2.5 py-1.5 text-xs outline-none focus:border-brand rounded-lg"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => removeOptionField(index)}
                    className="p-1.5 text-muted hover:text-red-500 border border-line hover:border-red-500 bg-white transition-colors cursor-pointer rounded-lg"
                  >
                    <Trash size={16} />
                  </button>
                </div>
              ))}
              {options.length === 0 && (
                <p className="text-2xs text-muted font-normal">
                  No static specifications configured yet.
                </p>
              )}
            </div>
          </div>

          {/* STEP 9: Selectable Product Variants */}
          <div className="flex flex-col gap-3.5 border-t border-line pt-5">
            <div className="flex justify-between items-center">
              <label className="text-2xs font-bold text-brand">
                9. Selectable Product Variants (e.g. Size: S, M, L)
              </label>
              <button
                type="button"
                onClick={addVariantField}
                className="flex items-center gap-1 text-2xs font-bold text-brand hover:underline cursor-pointer"
              >
                <PlusCircle size={14} /> Add Variant Option
              </button>
            </div>
            
            <div className="flex flex-col gap-3.5">
              {variants.map((v, index) => (
                <div key={index} className="flex gap-2 items-start border border-line p-3 bg-gray-50 rounded-lg">
                  <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="Variant Name (e.g. Size)"
                      value={v.name}
                      onChange={(e) => updateVariantField(index, "name", e.target.value)}
                      className="w-full border border-line bg-white px-2.5 py-1.5 text-xs outline-none focus:border-brand rounded-lg"
                    />
                    <input
                      type="text"
                      placeholder="Variant Options (comma separated: e.g. S, M, L)"
                      value={v.rawValue}
                      onChange={(e) => updateVariantField(index, "rawValue", e.target.value)}
                      className="w-full border border-line bg-white px-2.5 py-1.5 text-xs outline-none focus:border-brand rounded-lg"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => removeVariantField(index)}
                    className="p-1.5 text-muted hover:text-red-500 border border-line hover:border-red-500 bg-white transition-colors cursor-pointer rounded-lg"
                  >
                    <Trash size={16} />
                  </button>
                </div>
              ))}
              {variants.length === 0 && (
                <p className="text-2xs text-muted font-normal">
                  No selectable variants configured yet.
                </p>
              )}
            </div>
          </div>

        </div>

        {/* Footer */}
        <div className="border-t border-line bg-[#fcfcfd] px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="text-xs text-muted font-medium truncate flex-1">
            {uploadProgressText && (
              <span className="text-brand font-semibold animate-pulse">{uploadProgressText}</span>
            )}
          </div>
          <div className="flex gap-2 shrink-0">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 border border-line text-xs font-semibold text-muted hover:border-brand hover:text-brand rounded-lg bg-white cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 bg-brand text-white text-xs font-semibold border border-brand transition-colors hover:bg-white hover:text-brand disabled:opacity-50 disabled:cursor-not-allowed rounded-lg cursor-pointer"
            >
              {isSubmitting ? "Processing..." : "Create Product"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
