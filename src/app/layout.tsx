import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Aon GPT - Health Solutions",
  description: "AI-powered consulting assistant for Aon Health Solutions",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-[#F4F4F4]">
        {children}
      </body>
    </html>
  );
}
