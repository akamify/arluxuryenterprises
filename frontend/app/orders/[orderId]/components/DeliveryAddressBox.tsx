"use client";

type Props = {
  name?: string;
  phone1?: string;
  phone2?: string;
  addressLine1?: string;
  city?: string;
  state?: string;
  country?: string;
  pinCode?: string;
  addressType?: string;
};

export default function DeliveryAddressBox({
  name,
  phone1,
  phone2,
  addressLine1,
  city,
  state,
  country,
  pinCode,
  addressType,
}: Props) {
  return (
    <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="text-lg font-bold text-[#24322b]">Delivery address</div>
      <div className="text-sm">
        {name || ""}
        {phone1 ? `, ${phone1}` : ""}
        {phone2 ? `, ${phone2}` : ""}
      </div>
      <div className="text-sm text-[var(--muted)]">
        {addressLine1}
        {city ? `, ${city}` : ""}
        {state ? `, ${state}` : ""}
        {country ? `, ${country}` : ""}
        {pinCode ? ` - ${pinCode}` : ""}
      </div>
      {addressType && <div className="text-xs text-[var(--muted)]">{addressType}</div>}
    </div>
  );
}
