import type { NextConfig } from "next";

// STATIC_EXPORT=1 時輸出純靜態網站到 out/（給 Netlify 等靜態主機，不需要伺服器）。
// 靜態輸出不支援 cacheComponents / partialPrefetching；本站全部在瀏覽器端運作，關掉不影響功能。
const staticExport = !!process.env.STATIC_EXPORT;

const nextConfig: NextConfig = {
  output: staticExport ? "export" : undefined,
  cacheComponents: !staticExport,
  partialPrefetching: !staticExport,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
