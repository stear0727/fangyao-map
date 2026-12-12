import { COMPANY } from "@/config/company";

const Pending = () => <mark className="bg-yolk px-1 text-ink">待提供</mark>;

/** 頁尾：旅行社資訊揭露（旅行業管理規則第 44 條）。尚未提供的欄位明確標「待提供」，不編造。 */
export default function Colophon() {
  const rows: [string, string | null][] = [
    ["種類", COMPANY.type],
    ["執照", COMPANY.license],
    ["品保協會", COMPANY.qualityAssurance],
    ["統一編號", COMPANY.taxId],
    ["代表人", COMPANY.representative],
    ["地址", COMPANY.address],
    ["電話", COMPANY.phone],
    ["傳真", COMPANY.fax],
    ["信箱", COMPANY.email],
    ["聯絡人", COMPANY.contact],
  ];
  return (
    <footer className="mt-auto border-t-2 border-ink pt-4 text-[13px] leading-relaxed text-ink-mute">
      <p className="font-bold text-ink">{COMPANY.name}</p>
      <dl className="mt-1 grid grid-cols-[auto_1fr] gap-x-3">
        {rows.map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="text-ink-mute">{k}</dt>
            <dd className="text-ink-soft">
              {v == null ? (
                <Pending />
              ) : k === "電話" ? (
                <a href={`tel:${v.replace(/-/g, "")}`} className="underline">{v}</a>
              ) : k === "信箱" ? (
                <a href={`mailto:${v}`} className="underline">{v}</a>
              ) : (
                v
              )}
            </dd>
          </div>
        ))}
      </dl>
      <p className="mt-3">價格與出團日以原商品頁為準。本站不收款、不收訂單，報名請至原商品頁。</p>
    </footer>
  );
}
