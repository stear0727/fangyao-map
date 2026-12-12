/**
 * 旅行社資訊揭露（旅行業管理規則第 44 條）。值為 null 的欄位會在頁面標示「待提供」。
 * 來源：2026-12-12 由使用者（旅行社方）在開發對話中提供；傳真與聯絡人 2026-12-13 補充（不顯示旅行業種類，依旅行社指示）。
 */
export const COMPANY = {
  name: "方耀旅行社有限公司",
  license: "交觀甲字第8137號",
  qualityAssurance: "中0489",
  taxId: "62237119",
  address: "臺中市西區利民里府後街一號2樓",
  representative: "蔡志昇",
  phone: "049-2915909",
  /** 旅行社提供「2915878」，與電話同為 049 區碼 */
  fax: "049-2915878" as string | null,
  email: "cst1014@gmail.com",
  contact: "蔡志昇" as string | null,
};
