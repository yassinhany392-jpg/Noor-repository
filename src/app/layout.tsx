import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import AppProvider from "@/components/AppProvider";
import Navbar from "@/components/Navbar";

export const metadata: Metadata = {
  title: "نور الحفظ | منصّتك المتكاملة لحفظ القرآن ومراجعته وتعلّم الأحاديث",
  description:
    "أكثر من ١٠ طرق تفاعلية لحفظ القرآن، خطط مراجعة للخاتمين، رفيق حفظ، مسابقات في السور، وتعلّم الأحاديث النبوية حسب الموضوع.",
};

export const viewport: Viewport = { themeColor: "#064e3b" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ar" dir="rtl" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          href="https://fonts.googleapis.com/css2?family=Amiri+Quran&family=Amiri:wght@400;700&family=Cairo:wght@400;600;700;800;900&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="antialiased">
        <AppProvider>
          <Navbar />
          <main className="mx-auto max-w-6xl px-4 py-6 md:py-8">{children}</main>
          <footer className="mt-10 border-t border-[var(--border)] py-8 text-center text-sm muted">
            <div className="quran text-xl text-emerald-800 dark:text-emerald-300">وَلَقَدْ يَسَّرْنَا ٱلْقُرْءَانَ لِلذِّكْرِ فَهَلْ مِن مُّدَّكِرٍ</div>
            <div className="mt-2">نور الحفظ — صدقة جارية، نسأل الله أن ينفع بها · الصوتيات من everyayah.com · التفسير الميسّر</div>
          </footer>
        </AppProvider>
      </body>
    </html>
  );
}
