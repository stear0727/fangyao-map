import type { Metadata, Viewport } from "next";
import { Barlow_Condensed, Huninn, Noto_Sans_TC } from "next/font/google";
import "./globals.css";

const huninn = Huninn({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-huninn",
  display: "swap",
  preload: false,
});

const notoTC = Noto_Sans_TC({
  weight: ["400", "500", "700", "900"],
  subsets: ["latin"],
  variable: "--font-noto-tc",
  display: "swap",
  preload: false,
});

const barlow = Barlow_Condensed({
  weight: ["500", "700"],
  subsets: ["latin"],
  variable: "--font-barlow",
  display: "swap",
});

export const metadata: Metadata = {
  title: "方耀旅行社｜攤開地圖，先去看看",
  description:
    "從地球飛到京都、大阪、九州，先看看景點街景，再挑適合你的日本團體行程。",
};

export const viewport: Viewport = {
  themeColor: "#1a1a1a",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="zh-Hant-TW"
      className={`${huninn.variable} ${notoTC.variable} ${barlow.variable} h-full antialiased`}
    >
      <body className="h-full">{children}</body>
    </html>
  );
}
