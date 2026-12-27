import type { Metadata } from "next";
import { Bricolage_Grotesque, Courier_Prime } from "next/font/google";
import "./globals.css";

const ui = Bricolage_Grotesque({ variable: "--font-ui", subsets: ["latin", "vietnamese"] });
const doc = Courier_Prime({ variable: "--font-doc", subsets: ["latin"], weight: ["400", "700"] });

export const metadata: Metadata = {
  title: "PayTrue: check a job abroad before you sign",
  description: "PayTrue compares the ad, the contract and the fee receipt for a job abroad, and shows what the worker really takes home.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en" className={`${ui.variable} ${doc.variable}`}><body>{children}</body></html>;
}
