"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import Image from "next/image";
import type { PhotoArchiveCategory } from "@/lib/photos";

interface PhotoArchiveItem {
  id: string;
  filename: string;
  relativePath: string;
  folderLabel: string;
  category: PhotoArchiveCategory;
  categoryLabel: string;
  title: string;
  author: string;
  sizeBytes: number;
  width?: number;
  height?: number;
  modifiedAt: string;
  url: string;
}

interface PhotoArchiveResponse {
  folderName?: string;
  counts?: Record<PhotoArchiveCategory, number>;
  photos?: PhotoArchiveItem[];
}

const ARCHIVE_TABS: Array<{
  key: PhotoArchiveCategory;
  label: string;
  icon: string;
  folderHint: string;
}> = [
  { key: "All", label: "전체", icon: "📷", folderHint: "루트 및 전체 하위 폴더" },
  { key: "Mirrorless", label: "미러리스 앨범", icon: "📸", folderHint: "미러리스 앨범" },
  { key: "Pocket", label: "포켓 갤러리", icon: "📱", folderHint: "포켓 갤러리" },
];

const EMPTY_COUNTS: Record<PhotoArchiveCategory, number> = {
  All: 0,
  Mirrorless: 0,
  Pocket: 0,
};

function formatFileSize(bytes?: number): string {
  if (!bytes || bytes <= 0) return "";
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))}KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)}MB`;
}

export default function PhotoArchive() {
  const [photos, setPhotos] = useState<PhotoArchiveItem[]>([]);
  const [counts, setCounts] = useState<Record<PhotoArchiveCategory, number>>(EMPTY_COUNTS);
  const [selectedCategory, setSelectedCategory] = useState<PhotoArchiveCategory>("All");
  const [archiveQuery, setArchiveQuery] = useState<string>("");
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [activePhotoId, setActivePhotoId] = useState<string | null>(null);

  const fetchPhotosPayload = useCallback(async (): Promise<PhotoArchiveResponse | null> => {
    try {
      const res = await fetch("/api/photos", { cache: "no-store" });
      if (!res.ok) return null;
      return (await res.json()) as PhotoArchiveResponse;
    } catch {
      return null;
    }
  }, []);

  const applyPayload = useCallback((data: PhotoArchiveResponse | null) => {
    if (!data) return;
    if (Array.isArray(data.photos)) {
      setPhotos(data.photos);
    }
    if (data.counts) {
      setCounts({ ...EMPTY_COUNTS, ...data.counts });
    }
  }, []);

  const loadPhotos = useCallback(async () => {
    setIsLoading(true);
    const data = await fetchPhotosPayload();
    applyPayload(data);
    setIsLoading(false);
  }, [fetchPhotosPayload, applyPayload]);

  useEffect(() => {
    let cancelled = false;
    fetchPhotosPayload().then((data) => {
      if (cancelled) return;
      applyPayload(data);
      setIsLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [fetchPhotosPayload, applyPayload]);

  const filteredPhotos = useMemo(() => {
    const query = archiveQuery.trim().toLowerCase();
    const compactQuery = query.replace(/\s+/g, "");

    return photos.filter((photo) => {
      if (selectedCategory !== "All" && photo.category !== selectedCategory) {
        return false;
      }
      if (!query) return true;

      const haystack = [
        photo.title,
        photo.author,
        photo.filename,
        photo.categoryLabel,
        photo.folderLabel,
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(query) || haystack.replace(/\s+/g, "").includes(compactQuery);
    });
  }, [photos, selectedCategory, archiveQuery]);

  const activeIndex = useMemo(() => {
    if (!activePhotoId) return -1;
    return filteredPhotos.findIndex((item) => item.id === activePhotoId);
  }, [filteredPhotos, activePhotoId]);

  const activePhoto = activeIndex >= 0 ? filteredPhotos[activeIndex] : null;

  const showPrevPhoto = useCallback(() => {
    if (filteredPhotos.length < 2 || activeIndex < 0) return;
    const prevIdx = (activeIndex - 1 + filteredPhotos.length) % filteredPhotos.length;
    setActivePhotoId(filteredPhotos[prevIdx].id);
  }, [filteredPhotos, activeIndex]);

  const showNextPhoto = useCallback(() => {
    if (filteredPhotos.length < 2 || activeIndex < 0) return;
    const nextIdx = (activeIndex + 1) % filteredPhotos.length;
    setActivePhotoId(filteredPhotos[nextIdx].id);
  }, [filteredPhotos, activeIndex]);

  useEffect(() => {
    if (!activePhoto) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setActivePhotoId(null);
      } else if (e.key === "ArrowLeft") {
        showPrevPhoto();
      } else if (e.key === "ArrowRight") {
        showNextPhoto();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activePhoto, showPrevPhoto, showNextPhoto]);

  const currentTabInfo =
    ARCHIVE_TABS.find((tab) => tab.key === selectedCategory) ?? ARCHIVE_TABS[0];

  return (
    <section className="max-w-6xl mx-auto space-y-6 animate-in fade-in duration-300">
      {/* 상단 사진 보관소 헤더 & 카테고리 필터 */}
      <div className="bg-[#F7E7EE] rounded-3xl border border-[#613F75]/20 p-5 sm:p-7 shadow-lg space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-[#613F75] text-[#E5C3D1] flex items-center justify-center text-2xl shadow-md shrink-0">
              📷
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-[#613F75] tracking-tight">
                COCO 사진 보관소
              </h2>
              <p className="text-xs sm:text-sm text-[#4E2B5C]">
                <code className="bg-white/75 px-1.5 py-0.5 rounded font-semibold">
                  COCO Gallery - 사진 보관소
                </code>{" "}
                폴더의 사진이 카테고리별로 자동 정리되어 표시됩니다.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="px-3 py-1.5 rounded-full bg-white/85 text-[#613F75] text-xs font-extrabold border border-[#613F75]/15">
              총 {photos.length}장
            </span>
            <button
              type="button"
              onClick={loadPhotos}
              disabled={isLoading}
              className="px-3.5 py-1.5 rounded-full bg-[#E5C3D1] hover:bg-[#613F75] text-[#613F75] hover:text-[#E5C3D1] text-xs font-bold transition-colors cursor-pointer disabled:opacity-60"
            >
              {isLoading ? "불러오는 중..." : "🔄 새로고침"}
            </button>
          </div>
        </div>

        {/* 보관소 내 카테고리 필터 & 검색 */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-2">
            {ARCHIVE_TABS.map((tab) => {
              const isActive = selectedCategory === tab.key;
              const tabCount = counts[tab.key] ?? 0;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setSelectedCategory(tab.key)}
                  className={`px-3.5 py-2 rounded-full text-xs sm:text-sm font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                    isActive
                      ? "bg-[#613F75] text-[#E5C3D1] shadow-md"
                      : "bg-white/85 text-[#613F75] hover:bg-white border border-[#613F75]/15"
                  }`}
                >
                  <span>{tab.icon}</span>
                  <span>{tab.label}</span>
                  <span
                    className={`text-[11px] px-1.5 py-0.2 rounded-full ${
                      isActive ? "bg-white/20 text-[#E5C3D1]" : "bg-[#F3DEE7] text-[#613F75]"
                    }`}
                  >
                    {tabCount}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full md:w-64 shrink-0">
            <input
              type="text"
              value={archiveQuery}
              onChange={(e) => setArchiveQuery(e.target.value)}
              placeholder="보관소 사진 제목·파일명 검색..."
              aria-label="사진 보관소 검색"
              className="w-full pl-4 pr-8 py-2 rounded-full bg-white/90 text-[#3D234A] placeholder-[#8C6B9F] text-xs sm:text-sm border border-[#613F75]/15 focus:outline-none focus:ring-2 focus:ring-[#613F75]"
            />
            {archiveQuery && (
              <button
                type="button"
                onClick={() => setArchiveQuery("")}
                aria-label="검색어 지우기"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[11px] px-1.5 py-0.5 rounded-full bg-[#E5C3D1] text-[#613F75] hover:text-[#3D234A] cursor-pointer"
              >
                ✕
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 본문 사진 목록 */}
      {isLoading ? (
        <div className="py-16 text-center bg-[#F7E7EE]/60 rounded-3xl border border-[#613F75]/15">
          <p className="text-sm font-bold text-[#613F75]">사진 보관소 목록을 불러오는 중입니다...</p>
        </div>
      ) : filteredPhotos.length > 0 ? (
        <div className="columns-1 sm:columns-2 lg:columns-3 gap-6 space-y-6">
          {filteredPhotos.map((photo) => (
            <article
              key={photo.id}
              onClick={() => setActivePhotoId(photo.id)}
              className="break-inside-avoid group cursor-pointer flex flex-col mb-6 transition-all duration-300"
            >
              <div className="overflow-hidden rounded-2xl shadow-sm group-hover:shadow-xl transition-all duration-500 bg-black/5">
                <Image
                  src={photo.url}
                  alt={photo.title}
                  width={photo.width || 1200}
                  height={photo.height || 900}
                  unoptimized
                  className="w-full h-auto block object-cover transition-transform duration-700 ease-out group-hover:scale-[1.02]"
                />
              </div>

              <div className="pt-2.5 pb-1 px-1 flex flex-col gap-1">
                <h3 className="text-sm sm:text-base font-bold text-[#3D234A] group-hover:text-[#613F75] transition-colors leading-snug break-words">
                  {photo.title}
                </h3>

                <div className="flex items-center justify-between text-xs text-[#5D3A6C] pt-0.5 gap-2">
                  <span className="font-medium text-[#4E2B5C] truncate">
                    작가 {photo.author}
                  </span>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#F3DEE7] text-[#613F75]">
                      {photo.category === "All" ? "📷 전체" : photo.categoryLabel}
                    </span>
                    <span className="text-[10px] font-semibold text-[#613F75]/75">
                      {formatFileSize(photo.sizeBytes)}
                    </span>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : photos.length === 0 ? (
        <div className="bg-[#F7E7EE]/75 rounded-3xl border-2 border-dashed border-[#613F75]/25 py-12 px-5 sm:px-8 text-center space-y-5">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-[#E5C3D1] text-2xl shadow-inner">
            🗂️
          </div>
          <div className="space-y-2">
            <h3 className="text-lg font-extrabold text-[#613F75]">
              아직 사진 보관소 폴더에 사진 파일이 없습니다
            </h3>
            <p className="text-xs sm:text-sm text-[#4E2B5C] max-w-xl mx-auto leading-relaxed">
              <code className="bg-white/80 px-2 py-0.5 rounded font-semibold">
                COCO_Gallery/COCO Gallery - 사진 보관소
              </code>{" "}
              폴더나 아래 하위 폴더에{" "}
              <strong>.jpg, .jpeg, .png, .webp, .gif</strong> 사진을 넣으시면 이곳에서 바로 감상할 수 있습니다.
            </p>
          </div>

          <div className="max-w-md mx-auto bg-white/80 rounded-2xl p-4 text-left text-xs text-[#3D234A] border border-[#613F75]/15 space-y-1.5 font-mono">
            <p className="font-bold text-[#613F75]">📁 COCO Gallery - 사진 보관소/</p>
            <p className="pl-4 text-[#5D3A6C]">├── 미러리스 앨범/ <span className="font-sans text-[11px] opacity-80">→ 📸 미러리스 앨범 탭</span></p>
            <p className="pl-4 text-[#5D3A6C]">├── 포켓 갤러리/ <span className="font-sans text-[11px] opacity-80">→ 📱 포켓 갤러리 탭</span></p>
            <p className="pl-4 text-[#5D3A6C]">└── (폴더 루트) <span className="font-sans text-[11px] opacity-80">→ 📷 전체 탭에 표시</span></p>
          </div>
        </div>
      ) : (
        <div className="text-center py-16 px-4 bg-[#F7E7EE]/65 rounded-3xl border border-[#613F75]/15 space-y-3">
          <p className="text-base font-bold text-[#613F75]">
            {archiveQuery.trim()
              ? `'${archiveQuery.trim()}'에 일치하는 보관소 사진이 없습니다`
              : `'${currentTabInfo.label}' 카테고리에 등록된 사진이 아직 없습니다`}
          </p>
          <p className="text-xs sm:text-sm text-[#4E2B5C]">
            {archiveQuery.trim()
              ? "검색어를 지우거나 다른 카테고리를 선택해 보세요."
              : `COCO Gallery - 사진 보관소/${currentTabInfo.folderHint} 폴더에 사진을 넣으면 이곳에 표시됩니다.`}
          </p>
          <div className="pt-1 flex justify-center gap-2">
            {archiveQuery.trim() && (
              <button
                type="button"
                onClick={() => setArchiveQuery("")}
                className="px-4 py-2 rounded-full text-xs font-bold bg-[#E5C3D1] text-[#613F75] hover:opacity-90 cursor-pointer"
              >
                검색 초기화
              </button>
            )}
            {selectedCategory !== "All" && (
              <button
                type="button"
                onClick={() => setSelectedCategory("All")}
                className="px-4 py-2 rounded-full text-xs font-bold bg-[#613F75] text-[#E5C3D1] hover:opacity-90 cursor-pointer"
              >
                전체 보관소 보기 ({counts.All})
              </button>
            )}
          </div>
        </div>
      )}

      {/* 보관소 사진 상세 보기 모달 */}
      {activePhoto && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200"
          onClick={() => setActivePhotoId(null)}
        >
          <div
            className="relative max-w-5xl w-full bg-[#F7E7EE] rounded-3xl overflow-hidden shadow-2xl max-h-[94vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative flex-1 min-h-[340px] sm:min-h-[540px] w-full bg-black/25 p-4 sm:p-6 flex items-center justify-center">
              <Image
                src={activePhoto.url}
                alt={activePhoto.title}
                fill
                unoptimized
                priority
                className="object-contain drop-shadow-2xl"
              />

              {filteredPhotos.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={showPrevPhoto}
                    aria-label="이전 사진"
                    className="absolute left-3 sm:left-5 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/45 hover:bg-[#613F75] text-white flex items-center justify-center text-lg font-bold transition-colors cursor-pointer"
                  >
                    ‹
                  </button>
                  <button
                    type="button"
                    onClick={showNextPhoto}
                    aria-label="다음 사진"
                    className="absolute right-3 sm:right-5 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/45 hover:bg-[#613F75] text-white flex items-center justify-center text-lg font-bold transition-colors cursor-pointer"
                  >
                    ›
                  </button>
                </>
              )}
            </div>

            <div className="p-5 sm:p-6 bg-[#F7E7EE] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#613F75] text-[#E5C3D1]">
                    📷 {activePhoto.category === "All" ? "전체 보관소" : activePhoto.categoryLabel}
                  </span>
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-white/80 text-[#613F75]">
                    {activeIndex + 1} / {filteredPhotos.length}
                  </span>
                  {activePhoto.width && activePhoto.height && (
                    <span className="text-[11px] font-medium text-[#5D3A6C]">
                      {activePhoto.width} × {activePhoto.height}
                    </span>
                  )}
                </div>
                <h2 className="text-xl sm:text-2xl font-extrabold text-[#613F75] break-words">
                  {activePhoto.title}
                </h2>
                <p className="text-sm text-[#4E2B5C]">
                  작가: {activePhoto.author} · 파일: {activePhoto.relativePath}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setActivePhotoId(null)}
                className="px-6 py-2.5 rounded-full text-sm font-bold bg-[#613F75] text-[#E5C3D1] hover:opacity-95 transition-opacity cursor-pointer shadow-md shrink-0"
              >
                닫기
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
