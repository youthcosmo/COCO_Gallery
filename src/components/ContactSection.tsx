"use client";

import { useState, useEffect } from "react";
import Image from "next/image";

function EnvelopeIcon({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect x="2" y="4" width="20" height="16" rx="3" />
      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
    </svg>
  );
}

interface AdBannerConfig {
  id: string;
  href: string;
  src: string;
  alt: string;
  ariaLabel: string;
  width: number;
  height: number;
}

const LEFT_AD_BANNER: AdBannerConfig = {
  id: "banner-1",
  href: "https://www.instagram.com/p/Dg-_s7KE_kA/?fqnt=Ymp2M284dHB0cDNu",
  src: "/banner/banner-logo-1.png",
  alt: "keytome.things 광고 배너",
  ariaLabel: "광고 배너 1 keytome.things 인스타그램 열기",
  width: 4964,
  height: 1974,
};

const RIGHT_AD_BANNER: AdBannerConfig = {
  id: "banner-2",
  href: "https://product.kyobobook.co.kr/detail/S000221075852",
  src: "/banner/banner-logo-2.png",
  alt: "시간을 줍는 소녀 도서 광고 배너",
  ariaLabel: "광고 배너 2 시간을 줍는 소녀 교보문고 페이지 열기",
  width: 1222,
  height: 486,
};

/** Renders a symmetric footer ad banner card with an unobtrusive AD caption below it. */
function AdBannerCard({
  banner,
  align,
}: {
  banner: AdBannerConfig;
  align: "end" | "start";
}) {
  return (
    <div className={`flex justify-center ${align === "end" ? "sm:justify-end" : "sm:justify-start"}`}>
      <div className="relative flex flex-col items-center">
        <a
          href={banner.href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={banner.ariaLabel}
          className="bg-white rounded-2xl px-4 py-2 sm:px-5 sm:py-2 shadow-md hover:shadow-lg hover:-translate-y-0.5 border border-[#613F75]/15 hover:border-[#613F75]/35 transition-all flex items-center justify-center shrink-0"
        >
          <Image
            src={banner.src}
            alt={banner.alt}
            width={banner.width}
            height={banner.height}
            sizes="160px"
            className="w-[128px] sm:w-[140px] h-auto block object-contain"
          />
        </a>
        <span className="mt-1 sm:mt-0 sm:absolute sm:top-full sm:left-1/2 sm:-translate-x-1/2 sm:pt-1.5 text-[10px] font-bold tracking-[0.2em] uppercase text-[#613F75]/65 select-none">
          AD
        </span>
      </div>
    </div>
  );
}

export default function ContactSection() {
  const [isOpen, setIsOpen] = useState(false);
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [status, setStatus] = useState<{ type: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isSending) {
        setIsOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, isSending]);

  const openModal = () => {
    setStatus(null);
    setIsOpen(true);
  };

  const closeModal = () => {
    if (isSending) return;
    setIsOpen(false);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSending) return;

    setIsSending(true);
    setStatus(null);

    try {
      const response = await fetch("/api/send", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ name, message }),
      });

      let data: { error?: string } = {};
      try {
        data = await response.json();
      } catch {
        // Non-JSON response fallback
      }

      if (!response.ok) {
        setStatus({
          type: "error",
          text: data.error || `요청 처리에 실패했습니다. (상태 코드: ${response.status})`,
        });
        return;
      }

      setStatus({ type: "success", text: "보냈어요!" });
      setName("");
      setMessage("");
    } catch (error) {
      setStatus({
        type: "error",
        text: error instanceof Error ? error.message : "네트워크 오류가 발생했습니다.",
      });
    } finally {
      setIsSending(false);
    }
  };

  return (
    <>
      <section
        id="contact"
        aria-label="광고 배너 및 연락하기"
        className="px-4 sm:px-8 max-w-5xl mx-auto w-full mt-16 sm:mt-20 pb-2 flex flex-col items-center gap-6 sm:grid sm:grid-cols-[1fr_auto_1fr] sm:items-center sm:gap-8 md:gap-14 lg:gap-24"
      >
        {/* 왼쪽 광고 배너 1 (keytome.things) */}
        <AdBannerCard banner={LEFT_AD_BANNER} align="end" />

        {/* 가운데 연락하기 버튼 */}
        <div className="flex justify-center">
          <button
            type="button"
            onClick={openModal}
            className="px-7 py-3 rounded-full bg-[#613F75] text-[#E5C3D1] text-sm sm:text-base font-bold hover:opacity-90 shadow-lg hover:shadow-xl transition-all cursor-pointer flex items-center gap-2 shrink-0"
          >
            <EnvelopeIcon className="w-5 h-5 shrink-0" />
            <span>연락하기</span>
          </button>
        </div>

        {/* 오른쪽 광고 배너 2 (시간을 줍는 소녀) */}
        <AdBannerCard banner={RIGHT_AD_BANNER} align="start" />
      </section>

      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="contact-modal-heading"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
          onClick={closeModal}
        >
          <div
            className="relative max-w-md w-full bg-[#F7E7EE] rounded-3xl p-6 sm:p-8 shadow-2xl border border-[#613F75]/30 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#613F75]/20 pb-3">
              <div>
                <h2
                  id="contact-modal-heading"
                  className="text-xl font-extrabold text-[#613F75] flex items-center gap-2"
                >
                  <EnvelopeIcon className="w-5 h-5 shrink-0" />
                  <span>연락하기</span>
                </h2>
                <p className="text-xs text-[#4E2B5C] mt-0.5">
                  이름과 하고 싶은 말을 남겨주시면 메일로 전달됩니다.
                </p>
              </div>
              <button
                type="button"
                onClick={closeModal}
                disabled={isSending}
                aria-label="닫기"
                className="text-lg text-[#613F75] hover:text-[#3D234A] cursor-pointer disabled:opacity-50 px-1.5"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="contact-name"
                  className="block text-xs font-bold text-[#613F75] mb-1.5"
                >
                  이름
                </label>
                <input
                  id="contact-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="이름을 입력하세요"
                  disabled={isSending}
                  className="w-full px-4 py-2.5 rounded-2xl bg-white/80 border border-[#613F75]/25 text-sm text-[#3D234A] placeholder-[#8C6B9F] focus:outline-none focus:ring-2 focus:ring-[#613F75] disabled:opacity-60"
                />
              </div>

              <div>
                <label
                  htmlFor="contact-message"
                  className="block text-xs font-bold text-[#613F75] mb-1.5"
                >
                  하고 싶은 말
                </label>
                <textarea
                  id="contact-message"
                  required
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="하고 싶은 말을 입력하세요"
                  disabled={isSending}
                  className="w-full px-4 py-2.5 rounded-2xl bg-white/80 border border-[#613F75]/25 text-sm text-[#3D234A] placeholder-[#8C6B9F] focus:outline-none focus:ring-2 focus:ring-[#613F75] resize-y disabled:opacity-60"
                />
              </div>

              <div className="min-h-[20px]" aria-live="polite">
                {status && (
                  <p
                    className={`text-sm font-bold ${
                      status.type === "success" ? "text-emerald-700" : "text-rose-600"
                    }`}
                  >
                    {status.text}
                  </p>
                )}
              </div>

              <div className="pt-1 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={isSending}
                  className="px-4 py-2.5 rounded-full text-xs font-semibold bg-[#E5C3D1] text-[#613F75] hover:bg-[#ebd0dc] cursor-pointer disabled:opacity-60"
                >
                  닫기
                </button>
                <button
                  type="submit"
                  disabled={isSending}
                  className="px-6 py-2.5 rounded-full text-sm font-bold bg-[#613F75] text-[#E5C3D1] hover:opacity-90 shadow-md transition-all cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {isSending ? "보내는 중..." : "보내기"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
