import type { Metadata } from "next";
import "@/app/globals.css";
import { AppProviders } from "@/components/providers";
import { ConditionalShell } from "@/components/conditional-shell";

export const metadata: Metadata = {
  title: { default: "PCStore | Máy tính & linh kiện chính hãng", template: "%s | PCStore" },
  description: "PCStore – cửa hàng máy tính, laptop và linh kiện máy tính.",
  applicationName: "PCStore"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="vi">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
      </head>
      <body>
        <AppProviders>
          <ConditionalShell>{children}</ConditionalShell>
        </AppProviders>
      </body>
    </html>
  );
}