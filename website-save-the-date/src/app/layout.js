import { EB_Garamond } from "next/font/google";
import "./globals.scss";

const ebGaramond = EB_Garamond({
  subsets: ["latin"],
  style: ["normal", "italic"],
  display: "swap",
  variable: "--font-eb-garamond",
});

export const metadata = {
  title: "Save the Date",
  icons: { icon: "/icon/icon.png" },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }) {
  return (
    <html lang="fr" className={ebGaramond.variable}>
      <body>{children}</body>
    </html>
  );
}
