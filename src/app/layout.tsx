import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://gallery.luckycoco.xyz"),
  title: "COCO Gallery",
  description: "빛과 고요함, 그리고 찰나의 순간들을 포착하는 갤러리 - COCO Gallery",
  openGraph: {
    title: "COCO Gallery",
    description: "빛과 고요함, 그리고 찰나의 순간들을 포착하는 갤러리 - COCO Gallery",
    url: "https://gallery.luckycoco.xyz",
    siteName: "COCO Gallery",
    images: [
      {
        url: "/og-preview.jpg",
        width: 1200,
        height: 630,
        alt: "COCO Gallery 미리보기 - 햇살 드는 아틀리에와 미러리스 카메라",
      },
    ],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "COCO Gallery",
    description: "빛과 고요함, 그리고 찰나의 순간들을 포착하는 갤러리 - COCO Gallery",
    images: ["/og-preview.jpg"],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
