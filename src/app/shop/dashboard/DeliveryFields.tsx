"use client";

export interface DeliveryValues {
  campus: string;
  home: string;
  freeCampus: boolean;
}

// Numbers for the API. An empty field means no charge.
export function toDeliveryNumbers(values: DeliveryValues) {
  return {
    insideDeliveryCharge: values.campus ? parseFloat(values.campus) : 0,
    outsideDeliveryCharge: values.home ? parseFloat(values.home) : 0,
    freeOnCampusDelivery: values.freeCampus,
  };
}

const inputClass =
  "w-full border border-line bg-white px-2.5 py-2 text-xs outline-none focus:border-brand disabled:bg-gray-100 disabled:text-muted";

export default function DeliveryFields({
  values,
  onChange,
}: {
  values: DeliveryValues;
  onChange: (values: DeliveryValues) => void;
}) {
  return (
    <fieldset className="flex flex-col gap-3 border-t border-line pt-5">
      <legend className="sr-only">Delivery charge</legend>
      <p className="text-2xs font-bold text-brand">
        5. Delivery charge (৳)
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <label className="flex flex-col gap-1 text-xs text-muted">
          On campus
          <input
            type="number"
            min="0"
            step="0.01"
            placeholder="0"
            value={values.freeCampus ? "" : values.campus}
            disabled={values.freeCampus}
            onChange={(e) => onChange({ ...values, campus: e.target.value })}
            className={inputClass}
          />
        </label>
        <label className="flex flex-col gap-1 text-xs text-muted">
          Home delivery
          <input
            type="number"
            min="0"
            step="0.01"
            placeholder="0"
            value={values.home}
            onChange={(e) => onChange({ ...values, home: e.target.value })}
            className={inputClass}
          />
        </label>
      </div>
      <label className="flex items-center gap-2 text-xs text-[#1a1a1a] cursor-pointer w-fit">
        <input
          type="checkbox"
          checked={values.freeCampus}
          onChange={(e) => onChange({ ...values, freeCampus: e.target.checked })}
          className="w-4 h-4 accent-brand"
        />
        Free delivery on campus
      </label>
    </fieldset>
  );
}
