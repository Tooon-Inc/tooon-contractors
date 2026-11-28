import "@tooon-inc/ui/styles.css";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Shell } from "@/components/shell";

export const metadata: Metadata = {
  title: "業務委託管理",
  description: "Tooon API で作った、業務委託の依頼から支払いまでを回すアプリ",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ja">
      <body>
        <Shell demo={process.env.TOOON_DEMO === "1"}>{children}</Shell>
      </body>
    </html>
  );
}
