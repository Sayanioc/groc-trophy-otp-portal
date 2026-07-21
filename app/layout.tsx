import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "GROC Trophy Photo Portal",
  description: "SMS OTP verified trophy photo collection",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <html lang="en"><body>{children}</body></html>;
}
