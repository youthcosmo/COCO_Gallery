"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import { GalleryItem } from "@/types/gallery";

interface PuzzleGameProps {
  items: GalleryItem[];
}

type PuzzleMode = "interlocking" | "slot" | "sliding";

export default function PuzzleGame({ items }: PuzzleGameProps) {
  const availableItems = items.filter((item) => item.imageUrl);
  const [selectedPhoto, setSelectedPhoto] = useState<GalleryItem>(availableItems[0] || items[0]);

  const photoWidth = selectedPhoto.width || 4;
  const photoHeight = selectedPhoto.height || 3;
  const isPortraitPhoto = photoWidth / photoHeight < 0.85;

  // 3가지 퍼즐 모드:
  // 1. interlocking: 직소 퍼즐 (24조각)
  // 2. slot: 사각 조각 맞추기 (12조각)
  // 3. sliding: 슬라이딩 밀기 퍼즐
  const [puzzleMode, setPuzzleMode] = useState<PuzzleMode>("interlocking");

  // 사진 비율(세로형 vs 가로·정사각형)에 맞춰 조각이 정사각형에 가깝도록 가로/세로 그리드 정의:
  // - 직소 퍼즐 (24조각): 세로형 4x6, 가로형·정사각형 6x4
  // - 사각 조각 맞추기 (12조각): 세로형 3x4, 가로형·정사각형 4x3
  const isSlot12 = puzzleMode === "slot";
  const cols = isSlot12 ? (isPortraitPhoto ? 3 : 4) : (isPortraitPhoto ? 4 : 6);
  const rows = isSlot12 ? (isPortraitPhoto ? 4 : 3) : (isPortraitPhoto ? 6 : 4);
  const totalPieces = cols * rows; // 12 또는 24

  const [boardSlots, setBoardSlots] = useState<(number | null)[]>([]);
  const [pieceTray, setPieceTray] = useState<number[]>([]);
  const [selectedPiece, setSelectedPiece] = useState<number | null>(null);
  const [isJigsawWon, setIsJigsawWon] = useState<boolean>(false);
  const [hintMode, setHintMode] = useState<boolean>(true);

  // 퍼즐 셔플 초기화
  const initJigsaw = () => {
    const pieces = Array.from({ length: totalPieces }, (_, i) => i);
    for (let i = pieces.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pieces[i], pieces[j]] = [pieces[j], pieces[i]];
    }
    setPieceTray(pieces);
    setBoardSlots(Array(totalPieces).fill(null));
    setSelectedPiece(null);
    setIsJigsawWon(false);
  };

  const placePieceOnSlot = (slotIndex: number, pieceId: number) => {
    const newBoard = [...boardSlots];
    const prevPieceOnSlot = newBoard[slotIndex];

    newBoard[slotIndex] = pieceId;
    setBoardSlots(newBoard);

    const newTray = pieceTray.filter((id) => id !== pieceId);
    if (prevPieceOnSlot !== null) {
      newTray.push(prevPieceOnSlot);
    }
    setPieceTray(newTray);
    setSelectedPiece(null);

    const allCorrect = newBoard.every((val, idx) => val === idx);
    if (allCorrect) {
      setIsJigsawWon(true);
    }
  };

  const handleSlotClick = (slotIndex: number) => {
    if (isJigsawWon) return;

    if (selectedPiece !== null) {
      placePieceOnSlot(slotIndex, selectedPiece);
    } else if (boardSlots[slotIndex] !== null) {
      const piece = boardSlots[slotIndex]!;
      const newBoard = [...boardSlots];
      newBoard[slotIndex] = null;
      setBoardSlots(newBoard);
      setPieceTray((prev) => [...prev, piece]);
    }
  };

  const handlePieceClick = (pieceId: number) => {
    if (isJigsawWon) return;
    setSelectedPiece(selectedPiece === pieceId ? null : pieceId);
  };

  // Drag & Drop
  const handleDragStart = (e: React.DragEvent, pieceId: number) => {
    e.dataTransfer.setData("text/plain", pieceId.toString());
  };

  const handleDrop = (e: React.DragEvent, slotIndex: number) => {
    e.preventDefault();
    const data = e.dataTransfer.getData("text/plain");
    if (!data) return;
    const pieceId = parseInt(data, 10);
    if (isNaN(pieceId)) return;
    placePieceOnSlot(slotIndex, pieceId);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  // ==========================================
  // 모드 3: 슬라이딩 퍼즐 (초기 버전)
  // ==========================================
  const [slideGridSize, setSlideGridSize] = useState<number>(3);
  const totalSlideTiles = slideGridSize * slideGridSize;
  const [slideTiles, setSlideTiles] = useState<number[]>([]);
  const [slideMoves, setSlideMoves] = useState<number>(0);
  const [isSlideWon, setIsSlideWon] = useState<boolean>(false);
  const [showSlideOriginal, setShowSlideOriginal] = useState<boolean>(false);

  const shuffleSlideTiles = (size: number) => {
    const count = size * size;
    let current = Array.from({ length: count }, (_, i) => i);
    let emptyIdx = count - 1;

    const steps = size === 3 ? 120 : 250;
    for (let step = 0; step < steps; step++) {
      const validMoves: number[] = [];
      const row = Math.floor(emptyIdx / size);
      const col = emptyIdx % size;

      if (row > 0) validMoves.push(emptyIdx - size);
      if (row < size - 1) validMoves.push(emptyIdx + size);
      if (col > 0) validMoves.push(emptyIdx - 1);
      if (col < size - 1) validMoves.push(emptyIdx + 1);

      const nextIdx = validMoves[Math.floor(Math.random() * validMoves.length)];
      const temp = current[emptyIdx];
      current[emptyIdx] = current[nextIdx];
      current[nextIdx] = temp;
      emptyIdx = nextIdx;
    }

    setSlideTiles(current);
    setSlideMoves(0);
    setIsSlideWon(false);
  };

  const handleSlideTileClick = (index: number) => {
    if (isSlideWon) return;

    const emptyValue = totalSlideTiles - 1;
    const emptyIndex = slideTiles.indexOf(emptyValue);
    if (emptyIndex === -1) return;

    const row = Math.floor(index / slideGridSize);
    const col = index % slideGridSize;
    const emptyRow = Math.floor(emptyIndex / slideGridSize);
    const emptyCol = emptyIndex % slideGridSize;

    const isAdjacent =
      (Math.abs(row - emptyRow) === 1 && col === emptyCol) ||
      (Math.abs(col - emptyCol) === 1 && row === emptyRow);

    if (isAdjacent) {
      const newTiles = [...slideTiles];
      newTiles[emptyIndex] = slideTiles[index];
      newTiles[index] = emptyValue;
      setSlideTiles(newTiles);
      setSlideMoves((prev) => prev + 1);

      if (newTiles.every((val, idx) => val === idx)) {
        setIsSlideWon(true);
      }
    }
  };

  useEffect(() => {
    if (puzzleMode === "sliding") {
      shuffleSlideTiles(slideGridSize);
    } else {
      initJigsaw();
    }
  }, [selectedPhoto, puzzleMode, slideGridSize]);

  return (
    <div className="space-y-6">
      {/* 갤러리 사진 선택 바 */}
      <div className="bg-[#F7E7EE] p-4 rounded-2xl border border-[#613F75]/20">
        <div className="text-xs font-bold text-[#613F75] mb-2.5 flex flex-wrap items-center justify-between gap-1">
          <span>🧩 퍼즐로 즐길 갤러리 사진을 선택하세요</span>
          <span className="text-[11px] font-normal text-[#5D3A6C]">총 {availableItems.length}개 작품</span>
        </div>
        <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-thin">
          {availableItems.map((item) => {
            const isSelected = selectedPhoto.id === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setSelectedPhoto(item)}
                className={`relative shrink-0 w-24 h-24 rounded-xl overflow-hidden border-2 transition-all cursor-pointer ${
                  isSelected
                    ? "border-[#613F75] ring-2 ring-[#613F75] scale-105 shadow-md"
                    : "border-transparent opacity-70 hover:opacity-100 hover:scale-100"
                }`}
              >
                <Image
                  src={item.imageUrl}
                  alt={item.title}
                  fill
                  sizes="100px"
                  className="object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 bg-[#3D234A]/80 text-[10px] text-white p-1 truncate text-center">
                  {item.title}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3가지 퍼즐 모드 탭 전환 버튼 */}
      <div className="bg-[#F7E7EE] p-3 rounded-2xl border border-[#613F75]/20 flex flex-wrap items-center justify-center sm:justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs font-bold text-[#613F75] mr-1">퍼즐 방식:</span>
          {/* 모드 1: 직소 퍼즐 (24조각) */}
          <button
            onClick={() => setPuzzleMode("interlocking")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              puzzleMode === "interlocking"
                ? "bg-[#613F75] text-[#E5C3D1] shadow-md scale-105"
                : "bg-[#E5C3D1] text-[#613F75] hover:bg-[#d8abc0]"
            }`}
          >
            <span>🧩</span>
            <span>직소 퍼즐 (24조각)</span>
          </button>

          {/* 모드 2: 사각 조각 맞추기 (12조각) */}
          <button
            onClick={() => setPuzzleMode("slot")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              puzzleMode === "slot"
                ? "bg-[#613F75] text-[#E5C3D1] shadow-md scale-105"
                : "bg-[#E5C3D1] text-[#613F75] hover:bg-[#d8abc0]"
            }`}
          >
            <span>🔲</span>
            <span>사각 조각 맞추기 (12조각)</span>
          </button>

          {/* 모드 3: 슬라이딩 밀기 퍼즐 */}
          <button
            onClick={() => setPuzzleMode("sliding")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              puzzleMode === "sliding"
                ? "bg-[#613F75] text-[#E5C3D1] shadow-md scale-105"
                : "bg-[#E5C3D1] text-[#613F75] hover:bg-[#d8abc0]"
            }`}
          >
            <span>🔢</span>
            <span>슬라이딩 밀기 퍼즐</span>
          </button>
        </div>

        {/* 컨트롤 버튼 */}
        {puzzleMode === "sliding" ? (
          <div className="flex items-center gap-2">
            <button
              onClick={() => setSlideGridSize(3)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                slideGridSize === 3 ? "bg-[#613F75] text-[#E5C3D1]" : "bg-[#E5C3D1] text-[#613F75]"
              }`}
            >
              3x3
            </button>
            <button
              onClick={() => setSlideGridSize(4)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                slideGridSize === 4 ? "bg-[#613F75] text-[#E5C3D1]" : "bg-[#E5C3D1] text-[#613F75]"
              }`}
            >
              4x4
            </button>
            <button
              onClick={() => setShowSlideOriginal(!showSlideOriginal)}
              className="px-3 py-1.5 rounded-xl text-xs font-bold bg-[#E5C3D1] text-[#613F75] hover:bg-[#d8abc0] cursor-pointer"
            >
              {showSlideOriginal ? "퍼즐 보기" : "👁️ 원본"}
            </button>
            <button
              onClick={() => shuffleSlideTiles(slideGridSize)}
              className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-[#613F75] text-[#E5C3D1] hover:opacity-90 shadow-md cursor-pointer"
            >
              🔄 섞기
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <div className="text-xs font-bold text-[#613F75] bg-[#E5C3D1] px-3 py-1.5 rounded-xl">
              남은 조각: <span className="text-[#3D234A]">{pieceTray.length}</span> / {totalPieces}
            </div>
            <button
              onClick={() => setHintMode(!hintMode)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                hintMode ? "bg-[#613F75] text-[#E5C3D1]" : "bg-[#E5C3D1] text-[#613F75]"
              }`}
            >
              {hintMode ? "밑그림 끄기" : "💡 밑그림 가이드"}
            </button>
            <button
              onClick={initJigsaw}
              className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-[#613F75] text-[#E5C3D1] hover:opacity-90 shadow-md cursor-pointer"
            >
              🔄 다시 섞기
            </button>
          </div>
        )}
      </div>

      {/* ======================================================== */}
      {/* 1 & 2번 모드: 직소 퍼즐(24) & 사각 조각 맞추기(12) */}
      {/* ======================================================== */}
      {puzzleMode !== "sliding" && (
        <div className="space-y-6">
          {isJigsawWon && (
            <div className="p-5 bg-emerald-100 border-2 border-emerald-500 text-emerald-950 rounded-2xl text-center shadow-xl animate-in bounce-in duration-500">
              <div className="text-3xl mb-1">🎉 훌륭합니다! 🎉</div>
              <p className="font-extrabold text-lg">{totalPieces}조각 퍼즐을 완벽하게 맞추셨습니다!</p>
            </div>
          )}

          {/* 보드 영역 (작품 원본 가로·세로 비율에 맞춰 잘림 방지) */}
          <div
            className={`relative mx-auto w-full rounded-2xl overflow-hidden shadow-2xl border-4 border-[#613F75]/40 select-none ${
              isPortraitPhoto ? "max-w-sm" : "max-w-3xl"
            } ${
              puzzleMode === "interlocking" ? "bg-[#2A1B30]" : "bg-[#3D234A]/10"
            }`}
            style={{ aspectRatio: `${photoWidth} / ${photoHeight}` }}
          >
            {hintMode && (
              <div className="absolute inset-0 opacity-20 pointer-events-none">
                <Image
                  src={selectedPhoto.imageUrl}
                  alt={selectedPhoto.title}
                  fill
                  sizes="(max-width: 768px) 100vw, 768px"
                  className="object-contain"
                />
              </div>
            )}

            <div
              className="w-full h-full grid p-0 gap-0"
              style={{
                gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
                gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))`,
              }}
            >
              {Array.from({ length: totalPieces }).map((_, slotIndex) => {
                const pieceId = boardSlots[slotIndex];
                const isCorrect = pieceId === slotIndex;

                return (
                  <div
                    key={slotIndex}
                    onClick={() => handleSlotClick(slotIndex)}
                    onDragOver={handleDragOver}
                    onDrop={(e) => handleDrop(e, slotIndex)}
                    className={`w-full h-full relative flex items-center justify-center transition-all cursor-pointer ${
                      pieceId !== null
                        ? "border-none"
                        : selectedPiece !== null
                        ? "border border-dashed border-[#613F75] bg-[#E5C3D1]/40"
                        : "border border-white/20 bg-white/5"
                    }`}
                  >
                    {pieceId !== null ? (
                      <div
                        className="w-full h-full relative overflow-hidden"
                        style={{
                          backgroundImage: `url(${selectedPhoto.imageUrl})`,
                          backgroundSize: `${cols * 100}% ${rows * 100}%`,
                          backgroundPosition: `${((pieceId % cols) / (cols - 1)) * 100}% ${(Math.floor(pieceId / cols) / (rows - 1)) * 100}%`,
                        }}
                      >
                        {puzzleMode === "interlocking" && (
                          <div className="absolute inset-0 pointer-events-none border border-black/20 shadow-inner flex items-center justify-center">
                            <span className="text-[10px] opacity-40 text-white font-mono">
                              🧩
                            </span>
                          </div>
                        )}
                        {isCorrect && (
                          <span className="absolute top-1 right-1 bg-emerald-600/90 text-white text-[9px] font-bold px-1 rounded-full">
                            ✓
                          </span>
                        )}
                      </div>
                    ) : (
                      <span className="text-xs text-white/50 font-bold">
                        {slotIndex + 1}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* 조각 보관함 (스크롤 없이 모든 조각 한눈에 표시, 클릭으로 바로 선택) */}
          <div className="bg-[#F7E7EE] p-4 sm:p-5 rounded-3xl border border-[#613F75]/20">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <span className="text-xs font-bold text-[#613F75]">
                {puzzleMode === "interlocking"
                  ? "🧩 직소 퍼즐 조각 보관함 (조각을 클릭해 선택한 뒤 위쪽 보드 칸을 누르세요)"
                  : "🔲 사각 퍼즐 조각 보관함 (조각을 클릭해 선택한 뒤 위쪽 보드 칸을 누르세요)"}
              </span>
              {selectedPiece !== null && (
                <span className="text-xs font-bold text-amber-800 bg-amber-100 px-2.5 py-0.5 rounded-full animate-bounce">
                  조각 #{selectedPiece + 1} 선택됨 ➜ 보드의 칸을 누르세요!
                </span>
              )}
            </div>

            {pieceTray.length > 0 ? (
              <div
                className={`grid gap-2.5 sm:gap-3 p-1 sm:p-2 ${
                  isSlot12
                    ? "grid-cols-4 sm:grid-cols-6"
                    : "grid-cols-4 sm:grid-cols-6 md:grid-cols-8"
                }`}
              >
                {pieceTray.map((pieceId) => {
                  const isSelected = selectedPiece === pieceId;
                  const pCol = pieceId % cols;
                  const pRow = Math.floor(pieceId / cols);
                  const bgX = (pCol / (cols - 1)) * 100;
                  const bgY = (pRow / (rows - 1)) * 100;

                  return (
                    <div
                      key={pieceId}
                      draggable
                      onDragStart={(e) => handleDragStart(e, pieceId)}
                      onClick={() => handlePieceClick(pieceId)}
                      className={`relative cursor-pointer transition-transform hover:scale-105 shadow-md ${
                        puzzleMode === "interlocking"
                          ? `rounded-lg border-2 ${
                              isSelected
                                ? "border-[#613F75] ring-4 ring-[#613F75] scale-110 shadow-xl"
                                : "border-[#E5C3D1]"
                            }`
                          : `rounded-xl border-2 ${
                              isSelected
                                ? "border-[#613F75] ring-4 ring-[#613F75] scale-110 shadow-xl"
                                : "border-white"
                            }`
                      }`}
                      style={{
                        aspectRatio: `${photoWidth / cols} / ${photoHeight / rows}`,
                        backgroundImage: `url(${selectedPhoto.imageUrl})`,
                        backgroundSize: `${cols * 100}% ${rows * 100}%`,
                        backgroundPosition: `${bgX}% ${bgY}%`,
                      }}
                    >
                      {puzzleMode === "interlocking" && (
                        <div className="absolute inset-0 pointer-events-none border border-black/20 flex items-center justify-center">
                          <span className="text-[10px] text-white/70 drop-shadow">🧩</span>
                        </div>
                      )}
                      <span className="absolute bottom-1 right-1 bg-black/60 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full">
                        #{pieceId + 1}
                      </span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-6 text-xs font-bold text-[#613F75]">
                모든 조각을 보드에 놓았습니다! 정답 위치를 맞춰보세요 ✨
              </div>
            )}
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* 3번 모드: 슬라이딩 밀기 퍼즐 */}
      {/* ======================================================== */}
      {puzzleMode === "sliding" && (
        <div className="space-y-4">
          {isSlideWon && (
            <div className="p-4 bg-emerald-100 border border-emerald-400 text-emerald-900 rounded-2xl text-center shadow-lg animate-in bounce-in duration-500">
              <span className="text-2xl mr-2">🎉</span>
              <span className="font-extrabold text-base">축하합니다!</span> {slideMoves}회 만에 슬라이딩 퍼즐을 완성하셨습니다!
            </div>
          )}

          <div
            className={`relative mx-auto w-full rounded-2xl overflow-hidden shadow-2xl border-4 border-[#613F75]/30 bg-[#3D234A]/10 select-none ${
              isPortraitPhoto ? "max-w-xs sm:max-w-sm" : "max-w-lg"
            }`}
            style={{ aspectRatio: `${photoWidth} / ${photoHeight}` }}
          >
            {showSlideOriginal ? (
              <div className="relative w-full h-full">
                <Image
                  src={selectedPhoto.imageUrl}
                  alt={selectedPhoto.title}
                  fill
                  sizes="(max-width: 640px) 100vw, 512px"
                  className="object-contain"
                />
                <div className="absolute top-3 left-3 bg-black/60 text-white text-xs px-2.5 py-1 rounded-full font-medium">
                  원본 사진 미리보기
                </div>
              </div>
            ) : (
              <div
                className="w-full h-full grid gap-1 p-1 bg-[#3D234A]"
                style={{
                  gridTemplateColumns: `repeat(${slideGridSize}, minmax(0, 1fr))`,
                  gridTemplateRows: `repeat(${slideGridSize}, minmax(0, 1fr))`,
                }}
              >
                {slideTiles.map((tileValue, index) => {
                  const isEmpty = tileValue === totalSlideTiles - 1 && !isSlideWon;

                  if (isEmpty) {
                    return (
                      <div
                        key={index}
                        className="w-full h-full bg-[#3D234A]/30 rounded-lg border border-dashed border-white/20 flex items-center justify-center text-white/30 text-xs"
                      >
                        빈 칸
                      </div>
                    );
                  }

                  const origRow = Math.floor(tileValue / slideGridSize);
                  const origCol = tileValue % slideGridSize;
                  const bgPosX = (origCol / (slideGridSize - 1)) * 100;
                  const bgPosY = (origRow / (slideGridSize - 1)) * 100;

                  return (
                    <button
                      key={index}
                      onClick={() => handleSlideTileClick(index)}
                      className="w-full h-full relative rounded-lg overflow-hidden border border-white/30 shadow-md cursor-pointer active:scale-95 transition-transform"
                      style={{
                        backgroundImage: `url(${selectedPhoto.imageUrl})`,
                        backgroundSize: `${slideGridSize * 100}% ${slideGridSize * 100}%`,
                        backgroundPosition: `${bgPosX}% ${bgPosY}%`,
                      }}
                    >
                      <span className="absolute top-1 left-1 bg-black/60 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full">
                        {tileValue + 1}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
          <p className="text-center text-xs text-[#5D3A6C]">
            💡 빈 칸과 맞닿아 있는 조각을 밀어 번호 순서대로 맞춰보세요! (현재 이동: {slideMoves}회)
          </p>
        </div>
      )}
    </div>
  );
}
