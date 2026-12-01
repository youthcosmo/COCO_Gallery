"use client";

import { useState, useEffect } from "react";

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
        aria-label="연락하기"
        className="px-4 sm:px-8 max-w-2xl mx-auto w-full mt-14 flex justify-center"
      >
        <button
          type="button"
          onClick={openModal}
          className="px-7 py-3 rounded-full bg-[#613F75] text-[#E5C3D1] text-sm sm:text-base font-bold hover:opacity-90 shadow-lg hover:shadow-xl transition-all cursor-pointer flex items-center gap-2"
        >
          <EnvelopeIcon className="w-5 h-5 shrink-0" />
          <span>연락하기</span>
        </button>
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
