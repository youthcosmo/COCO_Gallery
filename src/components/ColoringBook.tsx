"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import Image from "next/image";
import { GalleryItem } from "@/types/gallery";

interface ColoringBookProps {
  items: GalleryItem[];
}

const PALETTE = [
  "#FF6B6B",
  "#FF922B",
  "#FCC419",
  "#51CF66",
  "#20C997",
  "#339AF0",
  "#845EF7",
  "#F06595",
  "#613F75",
  "#E5C3D1",
  "#8B5A2B",
  "#495057",
  "#FFFFFF",
  "#000000",
];

export default function ColoringBook({ items }: ColoringBookProps) {
  const availableItems = items.filter((item) => item.imageUrl);
  const [selectedPhoto, setSelectedPhoto] = useState<GalleryItem>(availableItems[0] || items[0]);

  const [currentColor, setCurrentColor] = useState<string>("#FF6B6B");
  const [showPhotoGuide, setShowPhotoGuide] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const historyRef = useRef<ImageData[]>([]);
  const [canUndo, setCanUndo] = useState(false);

  // 16진수 색상 -> [r, g, b]
  const hexToRgb = (hex: string): [number, number, number] => {
    let c = hex.replace("#", "");
    if (c.length === 3) c = c.split("").map((x) => x + x).join("");
    const num = parseInt(c, 16);
    return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
  };

  // 갤러리 각 실제 작품의 피사체(도시, 눈마을, 벚꽃공원, 스마트시티, 자전거와 돔, AI소녀)를
  // 첨부 사진처럼 깔끔하고 굵은 만화/동화 일러스트 라인아트로 벡터 드로잉
  const drawGalleryArtworkIllustration = useCallback((item: GalleryItem) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;

    setIsLoading(true);

    const w = 750;
    const h = 750;
    canvas.width = w;
    canvas.height = h;

    // 흰색 바탕 채우기
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, w, h);

    // 공통 만화 라인 스타일 (선명하고 굵은 4px 라인, 둥근 모서리)
    ctx.strokeStyle = "#1a1a1a";
    ctx.fillStyle = "#ffffff";
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // 외곽 테두리
    ctx.strokeRect(12, 12, w - 24, h - 24);

    const itemId = item.id;

    if (itemId === "album-1" || item.title.includes("도시") || item.title.includes("이어진")) {
      // 1. [멀리 보이는 도시, 이어진 시간들] : 강변 너머의 고층 빌딩숲과 다리, 구름과 유람선
      // 하늘 뭉게구름
      ctx.beginPath();
      ctx.arc(150, 100, 35, 0, Math.PI * 2);
      ctx.arc(200, 90, 45, 0, Math.PI * 2);
      ctx.arc(250, 100, 35, 0, Math.PI * 2);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(520, 120, 40, 0, Math.PI * 2);
      ctx.arc(580, 110, 50, 0, Math.PI * 2);
      ctx.stroke();

      // 태양
      ctx.beginPath();
      ctx.arc(380, 130, 40, 0, Math.PI * 2);
      ctx.stroke();

      // 고층 빌딩 스카이라인 (창문이 크고 시원한 만화 스타일 빌딩들)
      // 빌딩 1
      ctx.strokeRect(80, 260, 90, 260);
      for (let r = 280; r < 500; r += 45) {
        ctx.strokeRect(95, r, 25, 30);
        ctx.strokeRect(130, r, 25, 30);
      }

      // 빌딩 2 (가운데 랜드마크 타워 - 둥근 돔 안테나)
      ctx.strokeRect(200, 180, 110, 340);
      ctx.beginPath();
      ctx.moveTo(255, 180); ctx.lineTo(255, 120); // 첨탑
      ctx.stroke();
      for (let r = 210; r < 500; r += 50) {
        ctx.strokeRect(215, r, 35, 35);
        ctx.strokeRect(260, r, 35, 35);
      }

      // 빌딩 3
      ctx.strokeRect(340, 230, 100, 290);
      for (let r = 260; r < 500; r += 50) {
        ctx.strokeRect(360, r, 60, 30);
      }

      // 빌딩 4
      ctx.strokeRect(470, 210, 95, 310);
      for (let r = 240; r < 500; r += 45) {
        ctx.strokeRect(485, r, 28, 30);
        ctx.strokeRect(522, r, 28, 30);
      }

      // 빌딩 5
      ctx.strokeRect(590, 280, 90, 240);
      for (let r = 310; r < 500; r += 45) {
        ctx.strokeRect(610, r, 50, 30);
      }

      // 이어진 다리 (아치교)
      ctx.beginPath();
      ctx.moveTo(12, 520); ctx.lineTo(738, 520);
      ctx.moveTo(12, 560); ctx.lineTo(738, 560);
      ctx.stroke();
      // 교각 아치
      for (let x = 60; x < 700; x += 150) {
        ctx.beginPath();
        ctx.arc(x + 50, 560, 40, Math.PI, 0);
        ctx.stroke();
        ctx.strokeRect(x + 10, 560, 80, 50);
      }

      // 유유히 흐르는 강물과 유람선
      ctx.beginPath();
      ctx.moveTo(350, 640); ctx.lineTo(470, 640); ctx.lineTo(450, 680); ctx.lineTo(370, 680);
      ctx.closePath();
      ctx.stroke();
      ctx.strokeRect(380, 600, 60, 40); // 조종실
      ctx.strokeRect(400, 580, 15, 20); // 굴뚝
      ctx.strokeRect(395, 615, 12, 15); ctx.strokeRect(418, 615, 12, 15); // 창문

      // 강물 물결선
      ctx.beginPath();
      ctx.arc(150, 670, 40, 0.2, Math.PI - 0.2);
      ctx.arc(250, 690, 40, 0.2, Math.PI - 0.2);
      ctx.arc(580, 680, 40, 0.2, Math.PI - 0.2);
      ctx.stroke();
    } else if (itemId === "album-2" || item.title.includes("포근한") || item.title.includes("눈")) {
      // 2. [포근한 하늘 아래, 눈 위에 남겨진 이야기] : 설원 위의 귀여운 집과 눈사람, 눈 덮인 전나무
      // 하늘과 펄펄 내리는 눈송이
      [120, 240, 380, 520, 640, 180, 310, 460, 590].forEach((sx, idx) => {
        const sy = 60 + (idx % 3) * 60;
        ctx.beginPath();
        ctx.arc(sx, sy, 12, 0, Math.PI * 2);
        ctx.stroke();
      });

      // 먼 설산 능선
      ctx.beginPath();
      ctx.moveTo(12, 340);
      ctx.lineTo(200, 220); ctx.lineTo(380, 320); ctx.lineTo(540, 200); ctx.lineTo(738, 330);
      ctx.stroke();

      // 포근한 눈 덮인 지붕의 동화 집
      ctx.strokeRect(350, 380, 240, 200);
      // 지붕 둥근 눈덩이 효과
      ctx.beginPath();
      ctx.moveTo(320, 380);
      ctx.bezierCurveTo(340, 300, 560, 300, 620, 380);
      ctx.closePath();
      ctx.stroke();
      // 굴뚝 & 모락모락 연기
      ctx.strokeRect(530, 280, 35, 60);
      ctx.beginPath();
      ctx.arc(555, 240, 16, 0, Math.PI * 2);
      ctx.arc(570, 200, 22, 0, Math.PI * 2);
      ctx.stroke();
      // 창문 & 문
      ctx.strokeRect(380, 430, 50, 60);
      ctx.strokeRect(460, 430, 50, 60);
      ctx.strokeRect(440, 510, 60, 70); // 문

      // 귀여운 눈사람 (가운데-왼쪽)
      // 몸통 & 머리
      ctx.beginPath();
      ctx.arc(200, 580, 75, 0, Math.PI * 2); // 하단 큰 눈덩이
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(200, 460, 55, 0, Math.PI * 2); // 얼굴 눈덩이
      ctx.stroke();
      // 눈사람 모자
      ctx.strokeRect(170, 380, 60, 30);
      ctx.strokeRect(155, 410, 90, 12);
      // 목도리
      ctx.strokeRect(165, 505, 70, 20);
      ctx.strokeRect(210, 525, 20, 50);
      // 눈, 당근 코, 미소
      ctx.beginPath();
      ctx.arc(180, 455, 6, 0, Math.PI * 2);
      ctx.arc(215, 455, 6, 0, Math.PI * 2);
      ctx.fillStyle = "#1a1a1a"; ctx.fill();
      ctx.beginPath(); // 당근 코
      ctx.moveTo(195, 470); ctx.lineTo(240, 475); ctx.lineTo(195, 485); ctx.closePath();
      ctx.stroke();
      ctx.fillStyle = "#ffffff";

      // 눈 덮인 크리스마스 트리 / 전나무
      ctx.beginPath();
      ctx.moveTo(630, 450); ctx.lineTo(670, 540); ctx.lineTo(590, 540); ctx.closePath();
      ctx.moveTo(630, 400); ctx.lineTo(660, 460); ctx.lineTo(600, 460); ctx.closePath();
      ctx.moveTo(630, 350); ctx.lineTo(650, 410); ctx.lineTo(610, 410); ctx.closePath();
      ctx.stroke();
      ctx.strokeRect(620, 540, 20, 50);

      // 눈 언덕 굴곡
      ctx.beginPath();
      ctx.moveTo(12, 640);
      ctx.bezierCurveTo(200, 620, 450, 660, 738, 620);
      ctx.stroke();
    } else if (itemId === "album-3" || item.title.includes("봄") || item.title.includes("기록")) {
      // 3. [봄의 순간, 그리고 기록] : 벚꽃이 활짝 핀 공원과 호수, 벤치와 정자
      // 태양과 벚꽃 꽃잎들
      ctx.beginPath();
      ctx.arc(620, 120, 45, 0, Math.PI * 2);
      ctx.stroke();

      // 날아다니는 하트 벚꽃잎들
      [150, 280, 430, 560, 320, 480].forEach((bx, i) => {
        const by = 80 + i * 40;
        ctx.beginPath();
        ctx.ellipse(bx, by, 14, 24, 0.4, 0, Math.PI * 2);
        ctx.stroke();
      });

      // 큰 벚꽃 나무 기둥 & 풍성한 벚꽃 구름 봉우리
      ctx.beginPath();
      ctx.moveTo(160, 720); ctx.lineTo(170, 460); ctx.lineTo(210, 460); ctx.lineTo(220, 720);
      ctx.stroke();
      // 풍성한 꽃 덩어리들
      ctx.beginPath();
      ctx.arc(140, 380, 65, 0, Math.PI * 2);
      ctx.arc(220, 340, 75, 0, Math.PI * 2);
      ctx.arc(130, 270, 60, 0, Math.PI * 2);
      ctx.arc(210, 230, 70, 0, Math.PI * 2);
      ctx.arc(280, 280, 65, 0, Math.PI * 2);
      ctx.arc(290, 370, 60, 0, Math.PI * 2);
      ctx.stroke();

      // 공원 낭만적인 클래식 벤치
      ctx.strokeRect(100, 620, 160, 20); // 앉는 판
      ctx.strokeRect(110, 560, 140, 60); // 등받이
      ctx.strokeRect(115, 640, 15, 50); // 다리 1
      ctx.strokeRect(230, 640, 15, 50); // 다리 2

      // 호숫가 전통 정자 (팔각정)
      ctx.strokeRect(450, 440, 180, 140);
      // 기와 지붕
      ctx.beginPath();
      ctx.moveTo(410, 440); ctx.lineTo(540, 340); ctx.lineTo(670, 440); ctx.closePath();
      ctx.stroke();
      // 난간 & 기둥
      ctx.strokeRect(480, 480, 30, 100);
      ctx.strokeRect(570, 480, 30, 100);

      // 호수 수면
      ctx.beginPath();
      ctx.moveTo(340, 580); ctx.lineTo(738, 580);
      ctx.stroke();
      ctx.beginPath(); // 오리 두 마리
      ctx.arc(440, 630, 20, 0, Math.PI * 2);
      ctx.arc(455, 620, 12, 0, Math.PI * 2);
      ctx.stroke();

      // 화단 튤립 꽃들
      for (let tx = 60; tx < 360; tx += 60) {
        ctx.beginPath();
        ctx.arc(tx, 710, 18, Math.PI, 0);
        ctx.stroke();
      }
    } else if (itemId === "album-4" || item.title.includes("스마트시티")) {
      // 4. [스마트시티_내일의 동네, 오늘의 상상] : 미래형 돔 빌딩, 모노레일, 플라잉카, 로봇
      // 하늘을 나는 미래 비행 자동차 (플라잉카)
      ctx.beginPath();
      ctx.ellipse(260, 150, 70, 30, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeRect(230, 120, 60, 30); // 둥근 창문
      // 날개 & 추진기
      ctx.strokeRect(170, 145, 30, 12);
      ctx.strokeRect(320, 145, 30, 12);

      // 거대한 스마트 유리 돔 시티
      ctx.beginPath();
      ctx.arc(380, 480, 200, Math.PI, 0);
      ctx.stroke();
      // 돔 지오데식 격자선
      ctx.beginPath();
      ctx.arc(380, 480, 140, Math.PI, 0);
      ctx.arc(380, 480, 80, Math.PI, 0);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(380, 280); ctx.lineTo(380, 480);
      ctx.moveTo(280, 340); ctx.lineTo(330, 480);
      ctx.moveTo(480, 340); ctx.lineTo(430, 480);
      ctx.stroke();

      // 모던 타워 빌딩들 (돔 안팎)
      ctx.strokeRect(330, 320, 100, 160);
      for (let r = 340; r < 460; r += 35) {
        ctx.strokeRect(345, r, 70, 22);
      }

      // 공중 모노레일 트랙과 미래 기차
      ctx.beginPath();
      ctx.moveTo(12, 540); ctx.lineTo(738, 540);
      ctx.moveTo(12, 560); ctx.lineTo(738, 560);
      ctx.stroke();
      // 교각 기둥
      ctx.strokeRect(120, 560, 35, 140);
      ctx.strokeRect(600, 560, 35, 140);

      // 모노레일 열차
      ctx.strokeRect(200, 485, 200, 55);
      ctx.strokeRect(220, 500, 35, 25);
      ctx.strokeRect(270, 500, 35, 25);
      ctx.strokeRect(320, 500, 35, 25);

      // 앞마당의 친절한 안내 로봇
      ctx.strokeRect(480, 590, 60, 50); // 머리
      ctx.strokeRect(470, 645, 80, 60); // 몸체
      ctx.beginPath(); // 안테나
      ctx.moveTo(510, 590); ctx.lineTo(510, 560);
      ctx.arc(510, 555, 6, 0, Math.PI * 2);
      ctx.stroke();
      // 로봇 눈 & 하트 디스플레이
      ctx.strokeRect(490, 605, 12, 12);
      ctx.strokeRect(518, 605, 12, 12);
      ctx.strokeRect(495, 665, 30, 20);
    } else if (itemId === "album-5" || item.title.includes("자전거") || item.title.includes("윤회")) {
      // 5. [계절의 윤회: 자전거, 돔, 그리고 시간의 곡선] : 클래식 자전거, 미래 돔, 은행나무와 쉼터
      // 태양 & 시간의 궤적 곡선
      ctx.beginPath();
      ctx.arc(200, 160, 55, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath(); // 태양 광선
      ctx.arc(200, 160, 85, 0.3, Math.PI * 1.8);
      ctx.stroke();

      // 배경의 거대한 곡선 돔 건물
      ctx.beginPath();
      ctx.arc(520, 420, 180, Math.PI * 0.9, Math.PI * 1.8);
      ctx.stroke();
      ctx.strokeRect(460, 340, 140, 120);

      // 주인공: 클래식 감성 자전거 (크고 시원하게 중앙 배치)
      // 앞바퀴 & 뒷바퀴
      ctx.beginPath();
      ctx.arc(240, 560, 85, 0, Math.PI * 2); // 뒷바퀴
      ctx.arc(520, 560, 85, 0, Math.PI * 2); // 앞바퀴
      ctx.stroke();
      // 바퀴 살 (스포크)
      ctx.beginPath();
      ctx.moveTo(240, 475); ctx.lineTo(240, 645);
      ctx.moveTo(155, 560); ctx.lineTo(325, 560);
      ctx.moveTo(520, 475); ctx.lineTo(520, 645);
      ctx.moveTo(435, 560); ctx.lineTo(605, 560);
      ctx.stroke();

      // 자전거 프레임 다이아몬드 구조
      ctx.beginPath();
      ctx.moveTo(240, 560); ctx.lineTo(350, 560); // 체인 스테이
      ctx.lineTo(460, 460); // 다운 튜브
      ctx.lineTo(340, 460); // 탑 튜브
      ctx.lineTo(240, 560); // 시트 스테이
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(350, 560); ctx.lineTo(330, 410); // 시트 튜브
      ctx.stroke();
      // 안장
      ctx.strokeRect(310, 395, 55, 18);

      // 핸들바 & 포크
      ctx.beginPath();
      ctx.moveTo(520, 560); ctx.lineTo(480, 430); ctx.lineTo(450, 390);
      ctx.stroke();
      ctx.strokeRect(440, 380, 45, 15); // 손잡이
      // 앞 바구니
      ctx.strokeRect(500, 410, 60, 45);

      // 지면 & 단풍잎/은행잎
      ctx.beginPath();
      ctx.moveTo(12, 645); ctx.lineTo(738, 645);
      ctx.stroke();
      [100, 380, 640].forEach((lx) => {
        ctx.beginPath();
        ctx.ellipse(lx, 675, 20, 12, 0.4, 0, Math.PI * 2);
        ctx.stroke();
      });
    } else {
      // 6. [빛의 손끝, AI 기억의 파편 사이에서] : 빛의 요정과 아름다운 소녀, 별빛과 수정구
      // 주인공 소녀 (첨부 사진의 사랑스러운 캐릭터 스타일)
      // 얼굴 & 머리
      ctx.beginPath();
      ctx.arc(380, 340, 110, 0, Math.PI * 2); // 둥근 얼굴
      ctx.fill();
      ctx.stroke();

      // 풍성한 웨이브 트윈테일 머리
      ctx.beginPath();
      ctx.arc(260, 320, 80, 0, Math.PI * 2);
      ctx.arc(500, 320, 80, 0, Math.PI * 2);
      ctx.stroke();
      // 예쁜 머리 리본
      ctx.beginPath();
      ctx.arc(270, 240, 25, 0, Math.PI * 2);
      ctx.arc(490, 240, 25, 0, Math.PI * 2);
      ctx.stroke();

      // 큰 반짝이는 눈 & 미소
      ctx.beginPath();
      ctx.arc(340, 340, 18, 0, Math.PI * 2);
      ctx.arc(420, 340, 18, 0, Math.PI * 2);
      ctx.fillStyle = "#1a1a1a";
      ctx.fill();
      ctx.beginPath();
      ctx.arc(380, 380, 16, 0.2, Math.PI - 0.2); // 미소 입
      ctx.stroke();
      ctx.fillStyle = "#ffffff";

      // 드레스 몸통
      ctx.beginPath();
      ctx.moveTo(330, 450); ctx.lineTo(260, 660); ctx.lineTo(500, 660); ctx.lineTo(430, 450);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // 양손에 모은 빛의 마법 수정구슬
      ctx.beginPath();
      ctx.arc(380, 540, 55, 0, Math.PI * 2);
      ctx.stroke();
      // 수정구 안의 빛나는 별
      ctx.strokeRect(365, 525, 30, 30);

      // 주변을 맴도는 빛의 파편 & 별빛들 (첨부 사진 스타일 장식)
      [
        [180, 160], [580, 180], [160, 520], [600, 540], [240, 620], [520, 620]
      ].forEach(([sx, sy]) => {
        ctx.beginPath();
        ctx.arc(sx, sy, 22, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(sx - 35, sy); ctx.lineTo(sx + 35, sy);
        ctx.moveTo(sx, sy - 35); ctx.lineTo(sx, sy + 35);
        ctx.stroke();
      });
    }

    const imgData = ctx.getImageData(0, 0, w, h);
    historyRef.current = [imgData];
    setCanUndo(false);
    setIsLoading(false);
  }, []);

  useEffect(() => {
    drawGalleryArtworkIllustration(selectedPhoto);
  }, [selectedPhoto, drawGalleryArtworkIllustration]);

  const saveHistory = (imageData: ImageData) => {
    historyRef.current.push(imageData);
    if (historyRef.current.length > 25) historyRef.current.shift();
    setCanUndo(historyRef.current.length > 1);
  };

  const handleUndo = () => {
    const canvas = canvasRef.current;
    if (!canvas || historyRef.current.length <= 1) return;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;

    historyRef.current.pop();
    const prev = historyRef.current[historyRef.current.length - 1];
    if (prev) {
      ctx.putImageData(prev, 0, 0);
    }
    setCanUndo(historyRef.current.length > 1);
  };

  // 플러드 필 (클릭한 칸 색칠)
  const floodFill = (startX: number, startY: number, fillR: number, fillG: number, fillB: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    const imgData = ctx.getImageData(0, 0, width, height);
    const data = imgData.data;

    const startIndex = (startY * width + startX) * 4;
    const startR = data[startIndex];
    const startG = data[startIndex + 1];
    const startB = data[startIndex + 2];

    // 검은색 외곽선이면 클릭 무시
    if (startR <= 50 && startG <= 50 && startB <= 50) return;

    // 이미 같은 색이면 무시
    if (
      Math.abs(startR - fillR) < 5 &&
      Math.abs(startG - fillG) < 5 &&
      Math.abs(startB - fillB) < 5
    ) {
      return;
    }

    const queue: [number, number][] = [[startX, startY]];
    const visited = new Uint8Array(width * height);
    visited[startY * width + startX] = 1;

    let iterations = 0;
    const maxIterations = width * height;

    while (queue.length > 0 && iterations < maxIterations) {
      iterations++;
      const [cx, cy] = queue.pop()!;
      const idx = (cy * width + cx) * 4;

      data[idx] = fillR;
      data[idx + 1] = fillG;
      data[idx + 2] = fillB;
      data[idx + 3] = 255;

      const neighbors = [
        [cx + 1, cy],
        [cx - 1, cy],
        [cx, cy + 1],
        [cx, cy - 1],
      ];

      for (let i = 0; i < 4; i++) {
        const nx = neighbors[i][0];
        const ny = neighbors[i][1];
        if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
          const nPos = ny * width + nx;
          if (!visited[nPos]) {
            const nIdx = nPos * 4;
            const nr = data[nIdx];
            const ng = data[nIdx + 1];
            const nb = data[nIdx + 2];

            // 선이 아니고, 기존 색과 비슷하면 채우기
            const isLine = nr <= 50 && ng <= 50 && nb <= 50;
            if (!isLine) {
              const matches =
                Math.abs(nr - startR) <= 30 &&
                Math.abs(ng - startG) <= 30 &&
                Math.abs(nb - startB) <= 30;

              if (matches) {
                visited[nPos] = 1;
                queue.push([nx, ny]);
              }
            }
          }
        }
      }
    }

    ctx.putImageData(imgData, 0, 0);
    saveHistory(imgData);
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    const x = Math.floor((e.clientX - rect.left) * scaleX);
    const y = Math.floor((e.clientY - rect.top) * scaleY);

    if (x < 0 || x >= canvas.width || y < 0 || y >= canvas.height) return;

    const [r, g, b] = hexToRgb(currentColor);
    floodFill(x, y, r, g, b);
  };

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement("a");
    link.download = `COCO_Coloring_${selectedPhoto.title}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  };

  return (
    <div className="space-y-6">
      {/* 갤러리 실제 작품 캐러셀 선택 바 */}
      <div className="bg-[#F7E7EE] p-4 rounded-2xl border border-[#613F75]/20">
        <div className="text-xs font-bold text-[#613F75] mb-2.5 flex flex-wrap items-center justify-between gap-1">
          <span>🎨 갤러리 작품을 선택하세요 (각 작품의 장면이 예쁜 일러스트 도안으로 제공됩니다)</span>
          <span className="text-[11px] font-normal text-[#5D3A6C]">총 {availableItems.length}개 작품</span>
        </div>

        <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-thin">
          {availableItems.map((item) => {
            const isSelected = selectedPhoto.id === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setSelectedPhoto(item)}
                className={`relative shrink-0 w-28 h-28 rounded-2xl overflow-hidden border-2 transition-all cursor-pointer flex flex-col justify-end text-left shadow-sm ${
                  isSelected
                    ? "border-[#613F75] ring-4 ring-[#613F75] scale-105 shadow-md"
                    : "border-transparent opacity-75 hover:opacity-100 hover:scale-100"
                }`}
              >
                <Image
                  src={item.imageUrl}
                  alt={item.title}
                  fill
                  sizes="120px"
                  className="object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 bg-[#3D234A]/85 text-white p-1.5 z-10">
                  <p className="text-[10px] font-bold truncate">{item.title}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 팔레트 및 도구 */}
      <div className="bg-[#F7E7EE] p-4 rounded-2xl border border-[#613F75]/20 flex flex-wrap items-center justify-between gap-4">
        {/* 색상 팔레트 */}
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs font-bold text-[#613F75]">채울 색상:</span>
          {PALETTE.map((c) => (
            <button
              key={c}
              onClick={() => setCurrentColor(c)}
              className={`w-7 h-7 rounded-full border border-black/20 transition-transform cursor-pointer ${
                currentColor === c ? "scale-125 ring-2 ring-[#613F75] shadow-md" : "hover:scale-110"
              }`}
              style={{ backgroundColor: c }}
            />
          ))}
          <input
            type="color"
            value={currentColor}
            onChange={(e) => setCurrentColor(e.target.value)}
            className="w-8 h-8 rounded-full cursor-pointer border border-black/20"
            title="원하는 색상 직접 고르기"
          />
        </div>

        {/* 액션 버튼 */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowPhotoGuide(!showPhotoGuide)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              showPhotoGuide
                ? "bg-[#613F75] text-[#E5C3D1]"
                : "bg-[#E5C3D1] text-[#613F75] hover:bg-[#d8abc0]"
            }`}
          >
            {showPhotoGuide ? "사진 닫기" : "📷 원본 사진 비교"}
          </button>

          <button
            onClick={handleUndo}
            disabled={!canUndo}
            className="px-3 py-1.5 rounded-xl text-xs font-bold bg-[#E5C3D1] text-[#613F75] hover:bg-[#d8abc0] disabled:opacity-40 transition-all cursor-pointer"
          >
            ↩ 되돌리기
          </button>

          <button
            onClick={() => drawGalleryArtworkIllustration(selectedPhoto)}
            className="px-3 py-1.5 rounded-xl text-xs font-bold bg-[#E5C3D1] text-[#613F75] hover:bg-[#d8abc0] transition-all cursor-pointer"
          >
            🔄 도안 초기화
          </button>

          <button
            onClick={handleDownload}
            className="px-4 py-1.5 rounded-xl text-xs font-bold bg-[#613F75] text-[#E5C3D1] hover:opacity-90 shadow-md transition-all cursor-pointer"
          >
            💾 저장하기
          </button>
        </div>
      </div>

      {/* 상태 안내 */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#613F75] bg-[#F7E7EE]/60 px-4 py-2.5 rounded-xl">
        <span className="font-bold">
          ✨ 선택 작품: [{selectedPhoto.title}]을 첨부 사진 스타일의 예쁜 만화 일러스트 라인아트로 제작했습니다.
        </span>
        <span className="font-bold">👆 원하는 칸을 클릭해 색을 채워보세요!</span>
      </div>

      {/* 원본 사진 미리보기 토글 */}
      {showPhotoGuide && (
        <div className="max-w-md mx-auto p-3 bg-white rounded-2xl shadow-lg border border-[#613F75]/20 animate-in fade-in duration-200 text-center">
          <p className="text-xs font-bold text-[#613F75] mb-2">📷 원본 갤러리 작품: {selectedPhoto.title}</p>
          <div
            className="relative w-full rounded-xl overflow-hidden bg-black/5"
            style={{ aspectRatio: `${selectedPhoto.width || 4} / ${selectedPhoto.height || 3}` }}
          >
            <Image
              src={selectedPhoto.imageUrl}
              alt={selectedPhoto.title}
              fill
              sizes="(max-width: 640px) 100vw, 448px"
              className="object-contain"
            />
          </div>
        </div>
      )}

      {/* 컬러링 라인아트 캔버스 */}
      <div className="relative max-w-2xl mx-auto rounded-3xl overflow-hidden shadow-2xl border-4 border-[#613F75]/30 bg-white select-none">
        {isLoading && (
          <div className="absolute inset-0 z-20 bg-white/85 backdrop-blur-sm flex flex-col items-center justify-center gap-3">
            <div className="w-8 h-8 border-4 border-[#613F75] border-t-transparent rounded-full animate-spin" />
            <p className="text-xs font-bold text-[#613F75]">작품의 일러스트 라인 도안 준비 중...</p>
          </div>
        )}

        <canvas
          ref={canvasRef}
          onClick={handleCanvasClick}
          className="w-full h-auto cursor-pointer block"
        />
      </div>

      <p className="text-center text-xs text-[#5D3A6C]">
        💡 갤러리의 각 작품을 <strong>첨부 사진 스타일의 굵고 또렷한 만화/일러스트 선화</strong>로 완벽하게 변환했습니다. 원하는 칸을 클릭해 멋지게 색을 채워보세요!
      </p>
    </div>
  );
}
