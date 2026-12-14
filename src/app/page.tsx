"use client";

import { useState, useEffect, useRef } from "react";
import Image from "next/image";
import { COCO_ALBUM_ITEMS } from "@/data/album-data";
import { GalleryItem } from "@/types/gallery";
import ColoringBook from "@/components/ColoringBook";
import PuzzleGame from "@/components/PuzzleGame";
import MiniGames from "@/components/MiniGames";
import ContactSection from "@/components/ContactSection";
import FreeBoard from "@/components/FreeBoard";
import MusicCafe from "@/components/MusicCafe";
import PhotoArchive from "@/components/PhotoArchive";

type SubExhibitionType = "All" | "무한상상 AI아트전" | "AI로 그리는 우리 동네 이야기";

interface ExhibitionDetail {
  badge: string;
  icon: string;
  title: string;
  englishTitle: string;
  subtitle: string;
  period: string;
  venue: string;
  host: string;
  note: string;
  description: string;
  artistNote: string;
  artworks: string[];
}

const EXHIBITION_DETAILS: Record<
  Exclude<SubExhibitionType, "All">,
  ExhibitionDetail
> = {
  "무한상상 AI아트전": {
    badge: "🎨 2025 회원전",
    icon: "🎨",
    title: "무한상상: AI 아트전",
    englishTitle: "Infinite Imagination: AI Art Exhibition",
    subtitle: "광명시 & 경기 남부 AI 아트 창작 동아리 회원전 2025 (총 9명 작가 · 24작품)",
    period: "2025년 8월 1일 – 8월 30일",
    venue: "광명시 연서도서관 갤러리",
    host: "주최: 광명시 & 경기 남부 AI 아트 창작 동아리 · 후원: 광명시 연서도서관",
    note: "입장료 무료 · 평일 09:00~22:00 / 주말 09:00~17:00 (매주 금요일·법정공휴일 휴관)",
    description:
      "기술과 예술, 현실과 상상, 현재와 미래가 만나는 무한상상의 세계로 여러분을 초대합니다. AI를 단순한 도구가 아닌 무한한 상상력을 현실로 만드는 새로운 창작 파트너로 삼아 생태도시와 공존, 환경과 업사이클링, 스마트 시티의 미래, 기술과 인간성의 조화를 탐구한 전시입니다.",
    artistNote:
      "COCO 작가는 미니어처와 기하학적 추상을 통해 기술이 스며든 따뜻한 일상 공간을 구현하며, AI와 인간 언어의 교차점에서 감정과 기억의 새로운 관계를 시적인 비유로 탐구합니다.",
    artworks: [
      "스마트시티_내일의 동네, 오늘의 상상",
      "계절의 윤회: 자전거, 돔, 그리고 시간의 곡선",
      "빛의 손끝, AI 기억의 파편 사이에서",
    ],
  },
  "AI로 그리는 우리 동네 이야기": {
    badge: "🏘️ 2026 기획전",
    icon: "🏘️",
    title: "AI로 그리는 우리 동네 이야기",
    englishTitle: "Our Neighborhood Reimagined through AI",
    subtitle: "2026년 AI와 예술의 향연 — 새로운 시선으로 따라가는 익숙한 길",
    period: "2026년 4월 2일 – 4월 29일",
    venue: "광명도서관 1층 아트갤러리 (광명시)",
    host: "광명시 & 경기 남부 AI 아트 창작동아리",
    note: "Where Local Life Meets Digital Artistry · 지역의 삶이 디지털 예술성을 만나는 곳",
    description:
      "인공지능(AI) 기술을 활용해 지역과 사람, 그리고 예술을 연결하는 새로운 방식으로 기획한 창작 전시입니다. '우리 동네'라는 가장 가까운 삶의 공간을 주제로 AI 이미지 창작, 디지털 페인팅, 콜라주 등 다양한 예술 표현을 통해 지역사회에 대한 애정과 사람 간의 온기를 전합니다.",
    artistNote:
      "COCO 작가는 <포근한 하늘 아래, 눈 위에 남겨진 이야기> 등을 통해 직물적 질감의 하늘과 미니어처 도시를 결합하여, 차가운 계절 속에서도 따뜻함이 머무는 감정의 밀도와 기억의 축적 과정을 시각화합니다.",
    artworks: [
      "멀리 보이는 도시, 이어진 시간들",
      "포근한 하늘 아래, 눈 위에 남겨진 이야기",
      "봄의 순간, 그리고 기록",
      "빛의 손끝, AI 기억의 파편 사이에서",
      "스마트시티_내일의 동네, 오늘의 상상",
      "계절의 윤회: 자전거, 돔, 그리고 시간의 곡선",
    ],
  },
};

const GALLERY_SUB_TABS = [
  { key: "Nature", label: "자연" },
  { key: "Architecture", label: "건축/도시" },
  { key: "Street", label: "거리" },
  { key: "Portrait", label: "인물" },
] as const;

const GALLERY_PHOTO_MODES = new Set(["All", "Nature", "Architecture", "Street", "Portrait"]);
const NON_GALLERY_MODES = new Set(["Playground", "Board", "MusicCafe", "PhotoArchive"]);

const CATEGORY_LABEL_MAP: Record<string, string> = {
  All: "전체",
  Exhibition: "전시회",
  Nature: "자연",
  Architecture: "건축/도시",
  Street: "거리",
  Portrait: "인물",
  Playground: "🎪 놀이터",
};

const PLAYGROUND_MENU = [
  { key: "coloring", icon: "🎨", title: "컬러링북", desc: "만화 라인 도안 색칠하기" },
  { key: "puzzle", icon: "🧩", title: "퍼즐 맞추기", desc: "직소 · 12사각 · 슬라이딩" },
  { key: "mini-game", icon: "🕹️", title: "미니 게임", desc: "카드짝 · 틀린그림 · 퀴즈 · 지뢰 · 오목 · 벽돌깨기" },
] as const;

const getMainMenuBtnClass = (isActive: boolean) =>
  `px-4 sm:px-5 py-2.5 rounded-full text-xs sm:text-sm font-bold shadow-sm transition-all whitespace-nowrap cursor-pointer flex items-center justify-center gap-1.5 active:bg-[#F3DEE7] active:text-[#613F75] ${
    isActive
      ? "bg-[#F3DEE7] text-[#613F75]"
      : "bg-[#613F75] text-[#E5C3D1] hover:bg-[#7A5491]"
  }`;

export default function Home() {
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [selectedSubExhibition, setSelectedSubExhibition] = useState<SubExhibitionType>("All");
  const [selectedPlaygroundItem, setSelectedPlaygroundItem] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [items] = useState<GalleryItem[]>(COCO_ALBUM_ITEMS);
  const [selectedItem, setSelectedItem] = useState<GalleryItem | null>(null);

  // Modals & Popovers
  const [isExhibitionModalOpen, setIsExhibitionModalOpen] = useState<boolean>(false);
  const [modalExhibitionTab, setModalExhibitionTab] = useState<"무한상상 AI아트전" | "AI로 그리는 우리 동네 이야기">("무한상상 AI아트전");
  const [isExhibitionDropdownOpen, setIsExhibitionDropdownOpen] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const dropdownRef = useRef<HTMLDivElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsExhibitionDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const showToast = (message: string) => {
    setToastMessage(message);
    setTimeout(() => {
      setToastMessage(null);
    }, 2500);
  };

  const matchesSearchQuery = (item: GalleryItem, query: string) => {
    const rawQuery = query.trim().toLowerCase();
    if (!rawQuery) return true;
    const compactQuery = rawQuery.replace(/\s+/g, "");

    const categoryKeywords = [
      item.category,
      CATEGORY_LABEL_MAP[item.category] || "",
      ...(item.categories ?? []).flatMap((cat) => [cat, CATEGORY_LABEL_MAP[cat] || ""]),
    ];

    const exhibitionKeywords = (item.exhibitions ?? []).flatMap((ex) => {
      const detail = EXHIBITION_DETAILS[ex];
      return detail ? [ex, detail.title, detail.englishTitle, detail.venue, detail.subtitle] : [ex];
    });

    const haystack = [
      item.title ?? "",
      item.author ?? "",
      ...categoryKeywords,
      ...exhibitionKeywords,
    ]
      .join(" ")
      .toLowerCase();

    const compactHaystack = haystack.replace(/\s+/g, "");
    return haystack.includes(rawQuery) || compactHaystack.includes(compactQuery);
  };

  // Filter items
  const isGalleryPhotoView = GALLERY_PHOTO_MODES.has(selectedCategory);
  const globalSearchItems = items.filter((item) => matchesSearchQuery(item, searchQuery));

  const filteredItems = globalSearchItems.filter((item) => {
    let matchesCategory = true;
    if (selectedCategory === "Exhibition") {
      if (selectedSubExhibition === "All") {
        matchesCategory = !!(item.exhibitions && item.exhibitions.length > 0) || item.category === "Exhibition";
      } else if (selectedSubExhibition === "무한상상 AI아트전") {
        matchesCategory = !!item.exhibitions?.includes("무한상상 AI아트전");
      } else if (selectedSubExhibition === "AI로 그리는 우리 동네 이야기") {
        matchesCategory = !!item.exhibitions?.includes("AI로 그리는 우리 동네 이야기");
      }
    } else if (
      selectedCategory !== "All" &&
      !NON_GALLERY_MODES.has(selectedCategory)
    ) {
      matchesCategory =
        item.category === selectedCategory ||
        !!item.categories?.includes(selectedCategory as GalleryItem["category"]);
    }

    return matchesCategory;
  });

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    if (value.trim() && NON_GALLERY_MODES.has(selectedCategory)) {
      setSelectedCategory("All");
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) {
      setSelectedCategory("All");
      setSelectedSubExhibition("All");
      return;
    }
    if (NON_GALLERY_MODES.has(selectedCategory) || filteredItems.length === 0) {
      setSelectedCategory("All");
      setSelectedSubExhibition("All");
    }
    resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const selectExhibition = (exhibition: SubExhibitionType) => {
    setSelectedCategory("Exhibition");
    setSelectedSubExhibition(exhibition);
    setSearchQuery("");
    setIsExhibitionDropdownOpen(false);
    if (exhibition === "All") {
      showToast("전시회 전체 작품을 불러왔습니다.");
    } else {
      showToast(`'${exhibition}' 전시관으로 이동했습니다.`);
    }
  };

  const openExhibitionModalWithTab = (tab: "무한상상 AI아트전" | "AI로 그리는 우리 동네 이야기") => {
    setModalExhibitionTab(tab);
    setIsExhibitionModalOpen(true);
    setIsExhibitionDropdownOpen(false);
  };

  return (
    <div className="min-h-screen flex flex-col justify-between">
      <main className="px-4 py-12 sm:px-8 max-w-7xl mx-auto w-full">
        {/* Header Section */}
        <header className="text-center mb-12 space-y-4">
          <span className="inline-block px-3 py-1 text-xs font-semibold tracking-wider uppercase rounded-full bg-[#613F75] text-[#E5C3D1] shadow-sm">
            COCO 앨범 컬렉션
          </span>
          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-[#613F75]">
            COCO Gallery
          </h1>
          <p className="text-base sm:text-lg text-[#4E2B5C] max-w-2xl mx-auto leading-relaxed">
            빛과 고요함, 그리고 찰나의 순간들을 포착하는 미니멀한 갤러리
          </p>

          {/* 1줄: 검색창 */}
          <div className="max-w-xl mx-auto pt-2">
            <form onSubmit={handleSearchSubmit} className="relative w-full">
              <button
                type="submit"
                aria-label="검색 실행"
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#613F75] hover:text-[#3D234A] cursor-pointer"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="w-4 h-4"
                  aria-hidden="true"
                >
                  <circle cx="11" cy="11" r="8" />
                  <path d="m21 21-4.3-4.3" />
                </svg>
              </button>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => handleSearchChange(e.target.value)}
                placeholder="작품명, 작가명 또는 전시회 이름 검색..."
                aria-label="작품 검색"
                className="w-full pl-10 pr-10 py-2.5 rounded-full bg-[#F7E7EE] text-[#3D234A] placeholder-[#8C6B9F] text-sm focus:outline-none focus:ring-2 focus:ring-[#613F75] shadow-sm"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-[#613F75] hover:text-[#3D234A] px-1.5 py-0.5 rounded-full bg-[#E5C3D1] cursor-pointer"
                  aria-label="검색어 지우기"
                >
                  ✕
                </button>
              )}
            </form>
          </div>

          {/* 2줄: 검색창 아래 주요 보라색 버튼 (전체 · 전시회 · 사진 보관소 · 음악카페 · 놀이터 · 자유게시판) */}
          <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-2.5 pt-1">
            {/* 1. 전체 버튼 */}
            <button
              type="button"
              onClick={() => {
                setSelectedCategory("All");
                setSelectedSubExhibition("All");
                setSelectedPlaygroundItem(null);
                setIsExhibitionDropdownOpen(false);
              }}
              className={getMainMenuBtnClass(isGalleryPhotoView)}
            >
              <span>전체</span>
            </button>

            {/* 2. 전시회 버튼 (드롭다운 포함) */}
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setIsExhibitionDropdownOpen((prev) => !prev)}
                className={getMainMenuBtnClass(
                  isExhibitionDropdownOpen || selectedCategory === "Exhibition"
                )}
              >
                <span>🏛️</span>
                <span>전시회</span>
                <span className="text-[10px] ml-0.5">{isExhibitionDropdownOpen ? "▲" : "▼"}</span>
              </button>

              {/* '전시회' 안에 열리는 하위 메뉴 버튼들 */}
              {isExhibitionDropdownOpen && (
                <div className="absolute left-0 mt-2 w-72 bg-[#F7E7EE] rounded-2xl shadow-2xl p-2 z-40 animate-in fade-in slide-in-from-top-2 duration-150 text-left">
                  <div className="px-3 py-1.5 text-[11px] font-bold text-[#613F75] uppercase tracking-wider">
                    전시회 목록 바로가기
                  </div>

                  <div className="py-1 space-y-1">
                    {/* 버튼 1: 무한상상 AI아트전 (3개 작품) */}
                    <button
                      onClick={() => selectExhibition("무한상상 AI아트전")}
                      className={`w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-between cursor-pointer ${
                        selectedCategory === "Exhibition" && selectedSubExhibition === "무한상상 AI아트전"
                          ? "bg-[#613F75] text-[#E5C3D1]"
                          : "text-[#3D234A] hover:bg-[#E5C3D1] hover:text-[#613F75]"
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-base">🎨</span>
                        <div>
                          <p className="font-bold">무한상상 AI아트전</p>
                          <p className="text-[10px] opacity-80">2025 연서도서관 회원전 (3작품)</p>
                        </div>
                      </div>
                      <span className="text-xs font-bold bg-[#613F75]/10 px-1.5 py-0.5 rounded">3</span>
                    </button>

                    {/* 버튼 2: AI로 그리는 우리 동네 이야기 (6개 작품) */}
                    <button
                      onClick={() => selectExhibition("AI로 그리는 우리 동네 이야기")}
                      className={`w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-between cursor-pointer ${
                        selectedCategory === "Exhibition" && selectedSubExhibition === "AI로 그리는 우리 동네 이야기"
                          ? "bg-[#613F75] text-[#E5C3D1]"
                          : "text-[#3D234A] hover:bg-[#E5C3D1] hover:text-[#613F75]"
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-base">🏘️</span>
                        <div>
                          <p className="font-bold">AI로 그리는 우리 동네 이야기</p>
                          <p className="text-[10px] opacity-80">2026 광명도서관 기획전 (6작품)</p>
                        </div>
                      </div>
                      <span className="text-xs font-bold bg-[#613F75]/10 px-1.5 py-0.5 rounded">6</span>
                    </button>
                  </div>

                  <div className="pt-2 mt-1 border-t border-[#613F75]/10 flex items-center justify-between px-2">
                    <button
                      onClick={() => selectExhibition("All")}
                      className="text-[11px] font-semibold text-[#613F75] hover:underline py-1 px-1 cursor-pointer"
                    >
                      전시회 전체 보기
                    </button>
                    <button
                      onClick={() => openExhibitionModalWithTab("무한상상 AI아트전")}
                      className="text-[11px] font-semibold text-[#613F75] bg-[#E5C3D1] px-2.5 py-1 rounded-full hover:bg-[#613F75] hover:text-[#E5C3D1] transition-colors cursor-pointer"
                    >
                      전시 안내 ⓘ
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* 3. 사진 보관소 버튼 */}
            <button
              type="button"
              onClick={() => {
                setSelectedCategory("PhotoArchive");
                setSelectedSubExhibition("All");
                setSelectedPlaygroundItem(null);
                setIsExhibitionDropdownOpen(false);
              }}
              className={getMainMenuBtnClass(selectedCategory === "PhotoArchive")}
            >
              <span>📷</span>
              <span>사진 보관소</span>
            </button>

            {/* 4. 음악카페 버튼 */}
            <button
              type="button"
              onClick={() => {
                setSelectedCategory("MusicCafe");
                setSelectedSubExhibition("All");
                setSelectedPlaygroundItem(null);
                setIsExhibitionDropdownOpen(false);
              }}
              className={getMainMenuBtnClass(selectedCategory === "MusicCafe")}
            >
              <span>🎵</span>
              <span>음악카페</span>
            </button>

            {/* 5. 놀이터 버튼 */}
            <button
              type="button"
              onClick={() => {
                setSelectedCategory("Playground");
                setSelectedSubExhibition("All");
                setIsExhibitionDropdownOpen(false);
              }}
              className={getMainMenuBtnClass(selectedCategory === "Playground")}
            >
              <span>🎪</span>
              <span>놀이터</span>
            </button>

            {/* 6. 자유게시판 버튼 */}
            <button
              type="button"
              onClick={() => {
                setSelectedCategory("Board");
                setSelectedSubExhibition("All");
                setSelectedPlaygroundItem(null);
                setIsExhibitionDropdownOpen(false);
              }}
              className={getMainMenuBtnClass(selectedCategory === "Board")}
            >
              <span>📝</span>
              <span>자유게시판</span>
            </button>
          </div>

          {/* 3줄: 전체(갤러리 사진 감상) 모드일 때만 세부 사진 카테고리 표시 (전시회·사진 보관소·놀이터·음악카페·자유게시판에서는 숨김) */}
          {isGalleryPhotoView && (
            <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
              {GALLERY_SUB_TABS.map((tab) => {
                const isActive = selectedCategory === tab.key;
                return (
                  <button
                    key={tab.key}
                    onClick={() => {
                      setSelectedCategory(isActive ? "All" : tab.key);
                      setSelectedSubExhibition("All");
                      setSelectedPlaygroundItem(null);
                      setIsExhibitionDropdownOpen(false);
                    }}
                    className={`px-4 py-2 rounded-full text-sm font-medium transition-all duration-200 cursor-pointer ${
                      isActive
                        ? "bg-[#613F75] text-[#E5C3D1] shadow-md scale-105 font-bold"
                        : "bg-[#F3DEE7] text-[#613F75] hover:bg-[#ebd0dc]"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          )}

          {/* 전시회 카테고리가 선택되었을 때 상단에 표시되는 전용 서브 버튼들 */}
          {selectedCategory === "Exhibition" && (
            <div className="pt-2 animate-in fade-in duration-200">
              <div className="inline-flex flex-wrap items-center justify-center gap-2 p-1.5 rounded-full bg-[#F3DEE7] shadow-inner">
                <button
                  onClick={() => setSelectedSubExhibition("All")}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                    selectedSubExhibition === "All"
                      ? "bg-[#613F75] text-[#E5C3D1] shadow-sm"
                      : "text-[#613F75] hover:bg-[#E5C3D1]"
                  }`}
                >
                  전체 전시 (6)
                </button>

                <button
                  onClick={() => setSelectedSubExhibition("무한상상 AI아트전")}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer flex items-center gap-1 ${
                    selectedSubExhibition === "무한상상 AI아트전"
                      ? "bg-[#613F75] text-[#E5C3D1] shadow-sm"
                      : "text-[#613F75] hover:bg-[#E5C3D1]"
                  }`}
                >
                  <span>🎨</span>
                  <span>무한상상 AI아트전 (3)</span>
                </button>

                <button
                  onClick={() => setSelectedSubExhibition("AI로 그리는 우리 동네 이야기")}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer flex items-center gap-1 ${
                    selectedSubExhibition === "AI로 그리는 우리 동네 이야기"
                      ? "bg-[#613F75] text-[#E5C3D1] shadow-sm"
                      : "text-[#613F75] hover:bg-[#E5C3D1]"
                  }`}
                >
                  <span>🏘️</span>
                  <span>AI로 그리는 우리 동네 이야기 (6)</span>
                </button>
              </div>

              {/* 팜플렛 기반 전시 소개 배너 카드 */}
              {selectedSubExhibition !== "All" && (
                <div className="mt-5 max-w-3xl mx-auto text-left bg-[#F7E7EE] border border-[#613F75]/20 rounded-3xl p-5 sm:p-6 shadow-md space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <span className="inline-block text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#613F75] text-[#E5C3D1] mb-1.5">
                        {EXHIBITION_DETAILS[selectedSubExhibition].badge}
                      </span>
                      <h2 className="text-lg sm:text-xl font-extrabold text-[#613F75]">
                        {EXHIBITION_DETAILS[selectedSubExhibition].title}
                      </h2>
                      <p className="text-xs font-medium text-[#5D3A6C]">
                        {EXHIBITION_DETAILS[selectedSubExhibition].englishTitle} · {EXHIBITION_DETAILS[selectedSubExhibition].subtitle}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => openExhibitionModalWithTab(selectedSubExhibition)}
                      className="text-xs font-bold px-3.5 py-1.5 rounded-full bg-[#E5C3D1] text-[#613F75] hover:bg-[#613F75] hover:text-[#E5C3D1] transition-colors cursor-pointer shrink-0"
                    >
                      전시 상세 안내 ⓘ
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs font-semibold text-[#613F75] bg-white/60 rounded-2xl px-4 py-2.5">
                    <span>🗓️ {EXHIBITION_DETAILS[selectedSubExhibition].period}</span>
                    <span>📍 {EXHIBITION_DETAILS[selectedSubExhibition].venue}</span>
                  </div>

                  <p className="text-xs sm:text-sm text-[#4E2B5C] leading-relaxed">
                    {EXHIBITION_DETAILS[selectedSubExhibition].description}
                  </p>
                  <p className="text-xs text-[#5D3A6C] leading-relaxed border-l-2 border-[#613F75]/40 pl-3">
                    {EXHIBITION_DETAILS[selectedSubExhibition].artistNote}
                  </p>
                </div>
              )}
            </div>
          )}
        </header>

        {/* 검색 결과 안내 배너 (갤러리 작품 검색 중일 때만 표시) */}
        <div ref={resultsRef}>
          {!NON_GALLERY_MODES.has(selectedCategory) && searchQuery.trim() !== "" && (
            <div className="max-w-6xl mx-auto mb-6 px-4 py-3 rounded-2xl bg-[#F7E7EE] border border-[#613F75]/20 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-[#613F75] shadow-xs">
              <div className="font-bold">
                🔍 &ldquo;{searchQuery.trim()}&rdquo; 검색 결과:{" "}
                <span className="text-[#3D234A] font-extrabold">{filteredItems.length}개</span> 작품
                {selectedCategory !== "All" && globalSearchItems.length > filteredItems.length && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategory("All");
                      setSelectedSubExhibition("All");
                    }}
                    className="ml-2 underline font-bold text-[#613F75] hover:text-[#3D234A] cursor-pointer"
                  >
                    (전체 카테고리 {globalSearchItems.length}개 모두 보기)
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="px-3 py-1 rounded-full bg-[#E5C3D1] text-[#613F75] hover:bg-[#613F75] hover:text-[#E5C3D1] text-xs font-bold transition-colors cursor-pointer"
              >
                검색 초기화 ✕
              </button>
            </div>
          )}
        </div>

        {/* 사진 보관소 / 음악카페 / 자유게시판 / 놀이터 / 갤러리 본문 */}
        {selectedCategory === "PhotoArchive" ? (
          <PhotoArchive />
        ) : selectedCategory === "MusicCafe" ? (
          <MusicCafe />
        ) : selectedCategory === "Board" ? (
          <FreeBoard />
        ) : selectedCategory === "Playground" ? (
          <section
            className={`max-w-4xl mx-auto bg-[#F7E7EE] rounded-3xl border border-[#613F75]/20 text-center shadow-lg animate-in fade-in zoom-in-95 duration-300 overflow-hidden ${
              selectedPlaygroundItem ? "py-3 px-2.5 sm:py-4 sm:px-5" : "py-6 px-3 sm:py-10 sm:px-6"
            }`}
          >
            {selectedPlaygroundItem ? (
              /* 게임을 선택해 플레이할 때는 상단 메뉴를 작고 슬림한 한 줄 탭으로 축소 */
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3 px-1">
                <button
                  type="button"
                  onClick={() => setSelectedPlaygroundItem(null)}
                  className="flex items-center gap-1.5 text-xs sm:text-sm font-extrabold text-[#613F75] hover:opacity-80 cursor-pointer"
                >
                  <span>🎪</span>
                  <span>COCO 놀이터</span>
                </button>
                <div className="flex flex-wrap items-center gap-1.5">
                  {PLAYGROUND_MENU.map((menu) => {
                    const isActive = selectedPlaygroundItem === menu.key;
                    return (
                      <button
                        key={menu.key}
                        type="button"
                        onClick={() => setSelectedPlaygroundItem(menu.key)}
                        className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer flex items-center gap-1 ${
                          isActive
                            ? "bg-[#613F75] text-[#E5C3D1] shadow-sm"
                            : "bg-white/85 text-[#613F75] hover:bg-white border border-[#613F75]/20"
                        }`}
                      >
                        <span>{menu.icon}</span>
                        <span>{menu.title}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <>
                {/* 놀이터 초기 안내 헤더 */}
                <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-[#E5C3D1] text-[#613F75] text-2xl mb-3 shadow-inner">
                  🎪
                </div>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-[#613F75] mb-1.5 tracking-tight">
                  COCO 놀이터
                </h2>
                <p className="text-sm text-[#4E2B5C] max-w-lg mx-auto leading-relaxed mb-6">
                  다양한 창작 활동과 즐길 거리를 경험해보세요. 원하는 메뉴를 선택해 주세요!
                </p>

                {/* 놀이터 내 메뉴 버튼 그룹 */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 mb-6 max-w-2xl mx-auto">
                  {PLAYGROUND_MENU.map((menu) => (
                    <button
                      key={menu.key}
                      onClick={() => setSelectedPlaygroundItem(menu.key)}
                      className="p-4 rounded-2xl transition-all duration-200 cursor-pointer flex items-center sm:flex-col sm:justify-center gap-3 text-left sm:text-center border-2 bg-white/80 hover:bg-white text-[#3D234A] border-[#613F75]/20 shadow-sm hover:shadow-md hover:-translate-y-0.5"
                    >
                      <div className="w-11 h-11 rounded-2xl flex items-center justify-center text-2xl bg-[#F7E7EE] text-[#613F75] shrink-0">
                        {menu.icon}
                      </div>
                      <div>
                        <div className="font-extrabold text-base">{menu.title}</div>
                        <div className="text-[11px] mt-0.5 text-[#5D3A6C]">{menu.desc}</div>
                      </div>
                    </button>
                  ))}
                </div>
              </>
            )}

            {/* 선택된 놀이터 콘텐츠 영역 */}
            {selectedPlaygroundItem === "coloring" && (
              <div className="p-2.5 sm:p-4 bg-white/70 rounded-2xl sm:rounded-3xl border border-[#613F75]/20 animate-in fade-in duration-300 text-left min-w-0">
                <ColoringBook items={items} />
              </div>
            )}

            {selectedPlaygroundItem === "puzzle" && (
              <div className="p-2.5 sm:p-4 bg-white/70 rounded-2xl sm:rounded-3xl border border-[#613F75]/20 animate-in fade-in duration-300 text-left min-w-0">
                <PuzzleGame items={items} />
              </div>
            )}

            {selectedPlaygroundItem === "mini-game" && (
              <div className="p-2.5 sm:p-4 bg-white/70 rounded-2xl sm:rounded-3xl border border-[#613F75]/20 animate-in fade-in duration-300 text-left min-w-0">
                <MiniGames items={items} />
              </div>
            )}

            {!selectedPlaygroundItem && (
              <div className="p-6 border-2 border-dashed border-[#613F75]/30 rounded-2xl text-sm text-[#613F75]/80 font-medium">
                위의 메뉴 버튼(🎨 컬러링북 등)을 눌러 원하는 놀이터 콘텐츠를 열어보세요.
              </div>
            )}
          </section>
        ) : filteredItems.length > 0 ? (
          <section className="max-w-6xl mx-auto columns-1 sm:columns-2 lg:columns-3 gap-6 space-y-6">
            {filteredItems.map((item) => (
              <article
                key={item.id}
                onClick={() => setSelectedItem(item)}
                className="break-inside-avoid group cursor-pointer flex flex-col mb-6 transition-all duration-300"
              >
                {/* Image: 첨부 사진처럼 부드러운 라운드 & 그림자 & 원본 비율 노출 */}
                <div className="overflow-hidden rounded-2xl shadow-sm group-hover:shadow-xl transition-all duration-500 bg-black/5">
                  <Image
                    src={item.imageUrl}
                    alt={item.title}
                    width={item.width || 1200}
                    height={item.height || 900}
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    className="w-full h-auto block object-cover transition-transform duration-700 ease-out group-hover:scale-[1.02]"
                  />
                </div>

                {/* Info: 첨부 사진 스타일의 깔끔한 캡션 */}
                <div className="pt-2.5 pb-1 px-1 flex flex-col gap-1">
                  {/* 제목 */}
                  <h3 className="text-sm sm:text-base font-bold text-[#3D234A] group-hover:text-[#613F75] transition-colors leading-snug">
                    {item.title}
                  </h3>

                  {/* 작가 정보 & 전시회 태그 */}
                  <div className="flex items-center justify-between text-xs text-[#5D3A6C] pt-0.5 gap-2">
                    <span className="font-medium text-[#4E2B5C] shrink-0">작가 {item.author}</span>

                    {item.exhibitions && item.exhibitions.length > 0 && (
                      <div className="flex gap-1 flex-wrap justify-end">
                        {item.exhibitions.map((ex) => (
                          <span key={ex} className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#F3DEE7] text-[#613F75] whitespace-nowrap">
                            {ex === "AI로 그리는 우리 동네 이야기" ? "🏘️ 우리 동네" : "🎨 무한상상"}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </section>
        ) : (
          <div className="text-center py-20 bg-[#F7E7EE]/50 rounded-3xl max-w-lg mx-auto">
            <p className="text-lg font-semibold text-[#613F75] mb-2">
              {searchQuery.trim()
                ? `'${searchQuery.trim()}'에 대한 검색 결과가 없습니다`
                : "선택한 전시의 작품이 없습니다"}
            </p>
            <p className="text-sm text-[#4E2B5C] mb-4">
              {searchQuery.trim()
                ? "다른 키워드로 검색하거나 필터를 초기화해 보세요."
                : "다른 전시회나 필터를 선택해 보세요."}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              {selectedCategory !== "All" && globalSearchItems.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory("All");
                    setSelectedSubExhibition("All");
                  }}
                  className="px-4 py-2 text-xs font-semibold rounded-full bg-[#E5C3D1] text-[#613F75] hover:opacity-90 cursor-pointer"
                >
                  전체 카테고리에서 검색 결과 보기 ({globalSearchItems.length}개)
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setSelectedCategory("All");
                  setSelectedSubExhibition("All");
                }}
                className="px-4 py-2 text-xs font-semibold rounded-full bg-[#613F75] text-[#E5C3D1] hover:opacity-90 cursor-pointer"
              >
                전체 작품 보기
              </button>
            </div>
          </div>
        )}

        {/* Modal: View Full Image (테두리 없는 프리미엄 뷰어) */}
        {selectedItem && (
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200"
            onClick={() => setSelectedItem(null)}
          >
            <div
              className="relative max-w-5xl w-full bg-[#F7E7EE] rounded-3xl overflow-hidden shadow-2xl max-h-[94vh] flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              {/* 이미지 원본 전체 온전히 노출 */}
              <div className="relative flex-1 min-h-[350px] sm:min-h-[560px] w-full bg-black/25 p-4 sm:p-6 flex items-center justify-center">
                <Image
                  src={selectedItem.imageUrl}
                  alt={selectedItem.title}
                  fill
                  priority
                  sizes="(max-width: 1400px) 100vw, 1200px"
                  className="object-contain drop-shadow-2xl"
                />
              </div>

              {/* 하단 정보 섹션 */}
              <div className="p-6 bg-[#F7E7EE] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="space-y-1.5">
                  {selectedItem.exhibitions && selectedItem.exhibitions.length > 0 && (
                    <div className="flex items-center gap-1.5 flex-wrap mb-1">
                      {selectedItem.exhibitions.map((ex) => (
                        <span
                          key={ex}
                          className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#613F75] text-[#E5C3D1]"
                        >
                          {ex}
                        </span>
                      ))}
                    </div>
                  )}
                  <h2 className="text-xl sm:text-2xl font-extrabold text-[#613F75]">
                    {selectedItem.title}
                  </h2>
                  <p className="text-sm text-[#4E2B5C]">작가: {selectedItem.author}</p>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setSelectedItem(null)}
                    className="px-6 py-2.5 rounded-full text-sm font-bold bg-[#613F75] text-[#E5C3D1] hover:opacity-95 transition-opacity cursor-pointer shadow-md"
                  >
                    닫기
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Modal: 전시회 특별 안내 모달 (두 전시회 탭 포함) */}
        {isExhibitionModalOpen && (
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
            onClick={() => setIsExhibitionModalOpen(false)}
          >
            <div
              className="relative max-w-2xl w-full bg-[#F7E7EE] rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between pb-4">
                <div className="flex items-center gap-2">
                  <span className="text-2xl">🏛️</span>
                  <div>
                    <span className="text-[11px] font-bold text-[#613F75] uppercase tracking-wider block">
                      COCO 갤러리 기획전
                    </span>
                    <h2 className="text-2xl font-extrabold text-[#613F75]">
                      전시회 안내
                    </h2>
                  </div>
                </div>
                <button
                  onClick={() => setIsExhibitionModalOpen(false)}
                  className="text-xl text-[#613F75] hover:text-[#3D234A] cursor-pointer"
                >
                  ✕
                </button>
              </div>

              {/* 모달 안의 두 전시회 선택 버튼 */}
              <div className="flex gap-2 pb-2">
                <button
                  onClick={() => setModalExhibitionTab("무한상상 AI아트전")}
                  className={`flex-1 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                    modalExhibitionTab === "무한상상 AI아트전"
                      ? "bg-[#613F75] text-[#E5C3D1] shadow-md"
                      : "bg-[#E5C3D1] text-[#613F75] hover:bg-[#ebd0dc]"
                  }`}
                >
                  <span>🎨</span>
                  <span>무한상상 AI아트전 (3작품)</span>
                </button>

                <button
                  onClick={() => setModalExhibitionTab("AI로 그리는 우리 동네 이야기")}
                  className={`flex-1 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                    modalExhibitionTab === "AI로 그리는 우리 동네 이야기"
                      ? "bg-[#613F75] text-[#E5C3D1] shadow-md"
                      : "bg-[#E5C3D1] text-[#613F75] hover:bg-[#ebd0dc]"
                  }`}
                >
                  <span>🏘️</span>
                  <span>AI로 그리는 우리 동네 이야기 (6작품)</span>
                </button>
              </div>

              {/* 선택된 전시회 소개 내용 (전시 팜플렛 기반) */}
              {(() => {
                const detail = EXHIBITION_DETAILS[modalExhibitionTab];
                return (
                  <div className="space-y-4 text-sm text-[#4E2B5C] leading-relaxed max-h-[55vh] overflow-y-auto pr-1">
                    <div className="bg-[#E5C3D1]/50 p-4 rounded-2xl space-y-1.5">
                      <p className="font-extrabold text-[#613F75] text-base">
                        {detail.icon} {detail.title}
                      </p>
                      <p className="text-xs font-semibold text-[#5D3A6C]">{detail.subtitle}</p>
                      <div className="pt-1 space-y-0.5 text-xs text-[#4E2B5C]">
                        <p><strong>🗓️ 전시 기간:</strong> {detail.period}</p>
                        <p><strong>📍 전시 장소:</strong> {detail.venue}</p>
                        <p><strong>🏛️ 주최/후원:</strong> {detail.host}</p>
                        <p><strong>ℹ️ 안내:</strong> {detail.note}</p>
                      </div>
                    </div>

                    <p>{detail.description}</p>

                    <div className="bg-white/60 p-3.5 rounded-2xl border border-[#613F75]/15 space-y-1.5">
                      <p className="text-xs font-bold text-[#613F75]">✍️ COCO 작가 노트</p>
                      <p className="text-xs text-[#4E2B5C] leading-relaxed">{detail.artistNote}</p>
                    </div>

                    <div className="bg-white/50 p-3.5 rounded-2xl">
                      <p className="text-xs font-bold text-[#613F75] mb-1">
                        🖼️ 갤러리 수록 출품작 ({detail.artworks.length}작품)
                      </p>
                      <div className="text-xs text-[#5D3A6C] leading-relaxed space-y-0.5">
                        {detail.artworks.map((title) => (
                          <span key={title} className="block">• {title}</span>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })()}

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsExhibitionModalOpen(false)}
                  className="px-4 py-2.5 rounded-full text-xs font-semibold bg-[#E5C3D1] text-[#613F75] hover:bg-[#ebd0dc] cursor-pointer"
                >
                  닫기
                </button>
                <button
                  type="button"
                  onClick={() => {
                    selectExhibition(modalExhibitionTab);
                    setIsExhibitionModalOpen(false);
                  }}
                  className="px-6 py-2.5 rounded-full text-xs font-bold bg-[#613F75] text-[#E5C3D1] hover:opacity-90 shadow-md cursor-pointer flex items-center gap-1.5"
                >
                  <span>👉</span>
                  <span>이 전시 작품 관람하기</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Toast Notification */}
        {toastMessage && (
          <div className="fixed bottom-6 right-6 z-50 bg-[#613F75] text-[#E5C3D1] px-5 py-3 rounded-2xl shadow-xl text-sm font-medium animate-in fade-in slide-in-from-bottom-2 duration-300">
            {toastMessage}
          </div>
        )}

        <ContactSection />
      </main>

      {/* Footer */}
      <footer className="mt-16 py-6 text-center text-xs text-[#5D3A6C]">
        <p>© 2026 COCO Gallery - 앨범 컬렉션. All rights reserved.</p>
      </footer>
    </div>
  );
}
