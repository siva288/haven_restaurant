import type { Metadata } from "next";
import {
  Instrument_Serif,
  Instrument_Sans,
  Source_Code_Pro,
} from "next/font/google";
import { ToastProvider } from "@/components/ui/Toaster";
import "./globals.css";

const instrumentSerif = Instrument_Serif({
  weight: "400",
  variable: "--font-instrument-serif",
  subsets: ["latin"],
});

const instrumentSans = Instrument_Sans({
  weight: ["400", "500", "600", "700"],
  variable: "--font-instrument-sans",
  subsets: ["latin"],
});

const sourceCodePro = Source_Code_Pro({
  weight: ["400", "500", "600"],
  variable: "--font-source-code-pro",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Haven Restaurant",
  description: "Dine-in restaurant management platform",
  icons: {
    icon: "/api/favicon",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${instrumentSerif.variable} ${instrumentSans.variable} ${sourceCodePro.variable} h-full antialiased bg-surface`}
    >
      <body className="min-h-full flex flex-col bg-surface text-on-surface font-sans">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
