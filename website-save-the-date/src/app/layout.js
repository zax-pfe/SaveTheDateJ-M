import { EB_Garamond, Pinyon_Script } from "next/font/google";
import "./globals.scss";

const ebGaramond = EB_Garamond({
  subsets: ["latin"],
  style: ["normal", "italic"],
  display: "swap",
  variable: "--font-eb-garamond",
});

// Script font: the « Ouvrez-moi » hint (Scene/MailboxArrow) and the venue name in the "script"
// layout of the Heading (debug trial).
const pinyonScript = Pinyon_Script({
  subsets: ["latin"],
  weight: "400",
  display: "swap",
  variable: "--font-script",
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
    <html lang="fr" className={`${ebGaramond.variable} ${pinyonScript.variable}`}>
      <body>{children}</body>
    </html>
  );
}
