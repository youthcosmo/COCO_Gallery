"use client";

import { useState, useEffect, useCallback } from "react";
import Image from "next/image";
import { GalleryItem } from "@/types/gallery";
import FireworksOverlay from "@/components/FireworksOverlay";
import OmokGame from "@/components/OmokGame";
import BrickBreaker from "@/components/BrickBreaker";

interface MiniGamesProps {
  items: GalleryItem[];
}

type MiniGameTab = "memory" | "difference" | "quiz" | "minesweeper" | "omok" | "brick";

// ==========================================
// 2. 틀린그림찾기: 갤러리 6개 작품별 차이점 데이터 정의
// ==========================================
interface DiffItem {
  id: number;
  x: number;
  y: number;
  r: number;
  emoji: string;
  label: string;
}

const GALLERY_DIFFERENCES: Record<string, DiffItem[]> = {
  "album-1": [
    // 멀리 보이는 도시, 이어진 시간들 (가로형)
    { id: 1, x: 28, y: 22, r: 12, emoji: "⭐", label: "빌딩 위 반짝이는 황금 별" },
    { id: 2, x: 74, y: 18, r: 12, emoji: "💖", label: "하늘에 뜬 핑크빛 하트 구름" },
    { id: 3, x: 52, y: 68, r: 14, emoji: "⛵", label: "강물 위를 유영하는 돛단배" },
  ],
  "album-2": [
    // 포근한 하늘 아래, 눈 위에 남겨진 이야기 (세로형)
    { id: 1, x: 25, y: 35, r: 12, emoji: "⛄", label: "설원 위 앙증맞은 꼬마 눈사람" },
    { id: 2, x: 68, y: 20, r: 12, emoji: "🕊️", label: "하늘을 나는 하얀 평화의 비둘기" },
    { id: 3, x: 50, y: 75, r: 14, emoji: "🎁", label: "눈밭에 놓인 깜짝 선물상자" },
  ],
  "album-3": [
    // 봄의 순간, 그리고 기록 (가로형)
    { id: 1, x: 32, y: 25, r: 12, emoji: "🌸", label: "화사하게 피어난 왕벚꽃송이" },
    { id: 2, x: 80, y: 35, r: 12, emoji: "🦋", label: "꽃잎 사이를 맴도는 에메랄드 나비" },
    { id: 3, x: 22, y: 65, r: 14, emoji: "🐱", label: "벤치 옆에서 낮잠 자는 아기고양이" },
  ],
  "album-4": [
    // 스마트시티_내일의 동네, 오늘의 상상 (정사각형)
    { id: 1, x: 25, y: 20, r: 12, emoji: "🛸", label: "미래 돔 상공의 귀여운 UFO" },
    { id: 2, x: 78, y: 30, r: 12, emoji: "🤖", label: "안테나를 뽐내는 미니 로봇" },
    { id: 3, x: 45, y: 75, r: 14, emoji: "⚡", label: "스마트시티 번개 에너지 마크" },
  ],
  "album-5": [
    // 계절의 윤회: 자전거, 돔, 그리고 시간의 곡선 (정사각형)
    { id: 1, x: 30, y: 25, r: 12, emoji: "🔔", label: "자전거 핸들의 황금 벨" },
    { id: 2, x: 65, y: 22, r: 12, emoji: "🍁", label: "돔 위로 흩날리는 붉은 단풍잎" },
    { id: 3, x: 55, y: 68, r: 14, emoji: "🎈", label: "바퀴 옆에 묶인 알록달록 풍선" },
  ],
  "album-6": [
    // 빛의 손끝, AI 기억의 파편 사이에서 (세로형)
    { id: 1, x: 24, y: 28, r: 12, emoji: "✨", label: "소녀 머리 위의 영롱한 빛무리" },
    { id: 2, x: 76, y: 35, r: 12, emoji: "🔮", label: "공중에 떠오른 보랏빛 마법 수정구" },
    { id: 3, x: 46, y: 72, r: 14, emoji: "🎀", label: "드레스 자락의 핑크빛 리본" },
  ],
};

// ==========================================
// 3. 스피드 퀴즈: 20선 마스터 퀴즈 은행
// ==========================================
interface QuizQuestion {
  id: number;
  question: string;
  photoUrl: string;
  options: string[];
  answer: number;
  explanation: string;
}

const MASTER_QUIZ_BANK: QuizQuestion[] = [
  {
    id: 1,
    question: "강변 너머의 고층 빌딩과 다리가 아름답게 이어진 이 작품의 제목은?",
    photoUrl: "/album/photo-1-clean.jpg",
    options: ["눈 내리는 아침의 기억", "멀리 보이는 도시, 이어진 시간들", "빛의 손끝과 파편", "봄의 순간과 기록"],
    answer: 1,
    explanation: "도시의 스카이라인과 시간의 연속성을 담은 '멀리 보이는 도시, 이어진 시간들'입니다.",
  },
  {
    id: 2,
    question: "포근한 하늘 아래, 눈 위에 이야기가 남겨진 이 작품의 계절적 배경은?",
    photoUrl: "/album/photo-2-clean.jpg",
    options: ["화사한 봄날", "싱그러운 여름", "포근한 겨울 설원", "단풍 든 가을"],
    answer: 2,
    explanation: "하얀 눈과 굴뚝 연기가 인상적인 포근한 겨울 설원입니다.",
  },
  {
    id: 3,
    question: "이 미래 스마트시티 사진 속 거대한 돔 안에 보이는 푸른 자연 요소는?",
    photoUrl: "/album/photo-4.png",
    options: ["사막의 모래 언덕", "얼어붙은 빙하", "화산 분화구", "싱그러운 나무와 녹지 숲"],
    answer: 3,
    explanation: "미래 지오데식 돔 안쪽에는 초록빛 나무와 녹지 공원이 조성되어 있습니다.",
  },
  {
    id: 4,
    question: "자전거와 미래 돔, 계절의 곡선을 담은 작품에 등장하는 핵심 탈것은?",
    photoUrl: "/album/photo-6.png",
    options: ["오토바이", "클래식 자전거", "스케이트보드", "미래형 비행정"],
    answer: 1,
    explanation: "바퀴살과 안장이 클래식한 두 바퀴 이동수단인 '클래식 자전거'입니다.",
  },
  {
    id: 5,
    question: "봄날의 화사한 벚꽃과 정자가 어우러진 작품의 주된 색채는?",
    photoUrl: "/album/photo-3-clean.jpg",
    options: ["분홍빛과 푸른 하늘", "어두운 흑백 모노톤", "강렬한 네온 레드", "차가운 메탈릭 실버"],
    answer: 0,
    explanation: "만개한 벚꽃의 분홍빛과 맑은 봄하늘의 푸른색이 어우러져 있습니다.",
  },
  {
    id: 6,
    question: "빛의 손끝과 기억의 파편을 표현한 신비로운 인물 작품의 분위기는?",
    photoUrl: "/album/photo-5.png",
    options: ["무서운 공포 분위기", "웃음 가득한 코미디", "몽환적이고 감성적인 분위기", "바쁜 산업 현장"],
    answer: 2,
    explanation: "빛의 조각과 AI의 상상력이 만난 몽환적이고 감성적인 느낌입니다.",
  },
  {
    id: 7,
    question: "내일의 동네와 오늘의 상상을 담은 미래 스마트시티 작품에 나타난 건축 양식은?",
    photoUrl: "/album/photo-4.png",
    options: ["전통 초가집", "거대 지오데식 유리 돔 구조", "통나무 산장", "붉은 벽돌 창고"],
    answer: 1,
    explanation: "유리로 둘러싸인 거대한 돔형 첨단 미래 건축물입니다.",
  },
  {
    id: 8,
    question: "이 도시 풍경 사진 속 강물 위에 비친 다리와 빌딩의 모습은 어떤가요?",
    photoUrl: "/album/photo-1-clean.jpg",
    options: ["완전히 말라붙어 바닥이 보인다", "기름으로 검게 물들어 있다", "얼음판으로 덮여 있다", "물결 위에 잔잔하게 반영되어 반짝인다"],
    answer: 3,
    explanation: "잔잔한 강물 표면에 고층 빌딩과 대교의 아름다운 반영(Reflection)이 비치고 있습니다.",
  },
  {
    id: 9,
    question: "봄의 순간 사진 속 호숫가 너머에 서 있는 전통 건물의 지붕 형태는?",
    photoUrl: "/album/photo-3-clean.jpg",
    options: ["유리 피라미드", "평평한 옥상", "고즈넉한 기와를 얹은 팔각정 정자 지붕", "뾰족한 서양식 교회 종탑"],
    answer: 2,
    explanation: "호숫가에 고즈넉한 한국 전통 기와 정자(팔각정)가 운치 있게 자리잡고 있습니다.",
  },
  {
    id: 10,
    question: "도시 풍경 작품에서 물길 위를 가로지르는 주요 구조물은?",
    photoUrl: "/album/photo-1-clean.jpg",
    options: ["강을 잇는 대교(다리)", "지하 해저 터널", "케이블카", "출렁다리"],
    answer: 0,
    explanation: "강 양쪽을 연결하는 웅장한 대교(다리)입니다.",
  },
  {
    id: 11,
    question: "스마트시티 사진을 자세히 보면, 고층 타워 빌딩들의 외벽은 주로 무엇으로 이루어져 있나요?",
    photoUrl: "/album/photo-4.png",
    options: ["낡은 통나무", "황토 흙벽", "빛을 반사하는 푸른빛 통유리(커튼월)", "녹슨 철판"],
    answer: 2,
    explanation: "미래 첨단 스마트시티 빌딩들은 반짝이는 푸른빛 유리 커튼월로 세련되게 마감되어 있습니다.",
  },
  {
    id: 12,
    question: "겨울 풍경 작품 속 눈밭에 남겨진 것은 무엇일까요?",
    photoUrl: "/album/photo-2-clean.jpg",
    options: ["자동차 바퀴 자국", "발자국과 이야기의 흔적", "공룡 화석", "보물 지도"],
    answer: 1,
    explanation: "작품 제목 '눈 위에 남겨진 이야기'에 담긴 따스한 흔적입니다.",
  },
  {
    id: 13,
    question: "자전거 작품에서 계절의 윤회와 함께 표현된 곡선은 무엇의 곡선일까요?",
    photoUrl: "/album/photo-6.png",
    options: ["도로의 곡선", "강줄기의 곡선", "산맥의 곡선", "시간의 곡선"],
    answer: 3,
    explanation: "자전거, 돔, 그리고 '시간의 곡선'입니다.",
  },
  {
    id: 14,
    question: "빛의 손끝 작품에서 인물의 손끝을 감싸고 있는 것은?",
    photoUrl: "/album/photo-5.png",
    options: ["영롱한 빛의 조각들", "가죽 장갑", "꽃다발", "스마트폰"],
    answer: 0,
    explanation: "기억의 파편처럼 흩날리는 찬란한 빛의 조각들입니다.",
  },
  {
    id: 15,
    question: "이 스마트시티 사진 속 도로 및 지표면을 채우고 있는 조경은?",
    photoUrl: "/album/photo-4.png",
    options: ["진흙탕 웅덩이", "끝없는 자갈밭", "정돈된 도심 보도블록과 가로수 정원", "잡초만 무성한 황무지"],
    answer: 2,
    explanation: "보행자 도로와 함께 싱그러운 가로수 조경이 정갈하게 조성되어 있습니다.",
  },
  {
    id: 16,
    question: "이 자전거 사진에서 자전거 프레임 너머 배경에 우뚝 솟아 있는 건축물의 특징은?",
    photoUrl: "/album/photo-6.png",
    options: ["각진 네모 컨테이너", "부드러운 곡선의 둥근 돔형 지붕", "높다란 풍차 날개", "삼각 피라미드"],
    answer: 1,
    explanation: "자전거 뒤편으로 시간의 곡선을 상징하는 부드러운 돔형 현대 건축물이 자리하고 있습니다.",
  },
  {
    id: 17,
    question: "이 도시 풍경 사진 속 강변을 따라 줄지어 서 있는 고층 빌딩들의 특징은?",
    photoUrl: "/album/photo-1-clean.jpg",
    options: ["모두 1층짜리 초가집들", "성벽으로 둘러싸인 중세 고성", "원형 텐트 군락지", "서로 다른 높낮이로 솟아 있는 현대식 스카이라인"],
    answer: 3,
    explanation: "강변을 따라 다양한 높이의 현대적 고층 빌딩들이 조화롭게 스카이라인을 이루고 있습니다.",
  },
  {
    id: 18,
    question: "봄의 순간 작품에서 만개한 꽃나무 아래 놓여있는 휴식 가구는?",
    photoUrl: "/album/photo-3-clean.jpg",
    options: ["나무 벤치", "흔들의자", "해먹", "식탁"],
    answer: 0,
    explanation: "잠시 앉아 봄바람을 맞을 수 있는 따스한 나무 벤치입니다.",
  },
  {
    id: 19,
    question: "빛의 손끝 사진 속 인물이 착용하고 있거나 머리를 장식한 색조는?",
    photoUrl: "/album/photo-5.png",
    options: ["칙칙한 쥐색 모노톤", "부드럽고 몽환적인 핑크·바이올렛 톤", "강한 원색 형광 초록", "원색 주황색"],
    answer: 1,
    explanation: "빛의 파편과 함께 은은한 핑크와 바이올렛빛이 신비롭게 감돌고 있습니다.",
  },
  {
    id: 20,
    question: "포근한 겨울 사진 속 설경에서 지붕과 처마 위에 소복이 쌓여 있는 것은?",
    photoUrl: "/album/photo-2-clean.jpg",
    options: ["가을 낙엽 더미", "모래 먼지", "붉은 꽃잎", "새하얗고 부드러운 눈더미"],
    answer: 3,
    explanation: "동화 같은 지붕 위로 부드러운 하얀 눈이 소복하게 쌓여 있습니다.",
  },
];

export default function MiniGames({ items }: MiniGamesProps) {
  const [activeGame, setActiveGame] = useState<MiniGameTab>("memory");
  const availableItems = items.filter((item) => item.imageUrl);

  // ==========================================
  // 1. 카드 짝맞추기 게임 (Memory Card Game)
  // ==========================================
  interface MemoryCard {
    cardId: number;
    itemId: string;
    imageUrl: string;
    title: string;
    isFlipped: boolean;
    isMatched: boolean;
  }

  const [cards, setCards] = useState<MemoryCard[]>([]);
  const [flippedCards, setFlippedCards] = useState<number[]>([]);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [memoryMoves, setMemoryMoves] = useState<number>(0);
  const [isMemoryWon, setIsMemoryWon] = useState<boolean>(false);

  const initMemoryGame = useCallback(() => {
    const baseItems = availableItems.length > 0 ? availableItems : [
      { id: "album-1", title: "도시 풍경", imageUrl: "/album/photo-1-clean.jpg" },
      { id: "album-2", title: "눈마을", imageUrl: "/album/photo-2-clean.jpg" },
      { id: "album-3", title: "봄의 순간", imageUrl: "/album/photo-3-clean.jpg" },
      { id: "album-4", title: "스마트시티", imageUrl: "/album/photo-4.png" },
      { id: "album-5", title: "자전거와 돔", imageUrl: "/album/photo-6.png" },
      { id: "album-6", title: "빛의 손끝", imageUrl: "/album/photo-5.png" },
    ];
    const selected = baseItems.slice(0, 6);
    const cardPairs: MemoryCard[] = [];
    let idCounter = 0;

    selected.forEach((item) => {
      for (let i = 0; i < 2; i++) {
        cardPairs.push({
          cardId: idCounter++,
          itemId: item.id,
          imageUrl: item.imageUrl,
          title: item.title,
          isFlipped: false,
          isMatched: false,
        });
      }
    });

    for (let i = cardPairs.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [cardPairs[i], cardPairs[j]] = [cardPairs[j], cardPairs[i]];
    }

    setCards(cardPairs);
    setFlippedCards([]);
    setIsProcessing(false);
    setMemoryMoves(0);
    setIsMemoryWon(false);
  }, []);

  const handleCardClick = (cardId: number) => {
    if (isProcessing) return;
    if (flippedCards.length >= 2) return;

    const clickedCard = cards.find((c) => c.cardId === cardId);
    if (!clickedCard || clickedCard.isFlipped || clickedCard.isMatched) return;

    // 카드 뒤집기
    const newCards = cards.map((c) =>
      c.cardId === cardId ? { ...c, isFlipped: true } : c
    );
    setCards(newCards);

    const newFlipped = [...flippedCards, cardId];
    setFlippedCards(newFlipped);

    if (newFlipped.length === 2) {
      setIsProcessing(true);
      setMemoryMoves((prev) => prev + 1);

      const first = newCards.find((c) => c.cardId === newFlipped[0])!;
      const second = newCards.find((c) => c.cardId === newFlipped[1])!;

      if (first.itemId === second.itemId) {
        setTimeout(() => {
          setCards((prev) => {
            const updated = prev.map((c) =>
              c.cardId === first.cardId || c.cardId === second.cardId
                ? { ...c, isMatched: true, isFlipped: true }
                : c
            );
            if (updated.length > 0 && updated.every((c) => c.isMatched)) {
              setIsMemoryWon(true);
            }
            return updated;
          });
          setFlippedCards([]);
          setIsProcessing(false);
        }, 400);
      } else {
        setTimeout(() => {
          setCards((prev) =>
            prev.map((c) =>
              c.cardId === first.cardId || c.cardId === second.cardId
                ? { ...c, isFlipped: false }
                : c
            )
          );
          setFlippedCards([]);
          setIsProcessing(false);
        }, 700);
      }
    }
  };

  useEffect(() => {
    if (cards.length > 0 && cards.every((c) => c.isMatched)) {
      setIsMemoryWon(true);
    }
  }, [cards]);

  // ==========================================
  // 2. 틀린그림찾기: 원본 비율(가로/세로/정사각형) 완벽 지원
  // ==========================================
  const [selectedDiffPhoto, setSelectedDiffPhoto] = useState<GalleryItem>(availableItems[0] || items[0]);
  const [foundDiffs, setFoundDiffs] = useState<number[]>([]);

  const currentDiffList: DiffItem[] =
    GALLERY_DIFFERENCES[selectedDiffPhoto.id] || GALLERY_DIFFERENCES["album-1"];

  // 작품 실제 가로/세로 비율 계산 (가로·세로·정사각형 모두 잘림 없이 온전히 표시)
  const getDiffBoxConfig = (item: GalleryItem) => {
    const w = item.width || 1200;
    const h = item.height || 900;
    const ratio = w / h;

    if (Math.abs(ratio - 1) < 0.15) {
      return {
        maxWidthClass: "max-w-sm",
        aspectStyle: { aspectRatio: `${w} / ${h}` },
      };
    } else if (ratio < 0.85) {
      return {
        maxWidthClass: "max-w-xs",
        aspectStyle: { aspectRatio: `${w} / ${h}` },
      };
    } else {
      return {
        maxWidthClass: "max-w-md",
        aspectStyle: { aspectRatio: `${w} / ${h}` },
      };
    }
  };

  const diffBoxConfig = getDiffBoxConfig(selectedDiffPhoto);

  const handleSpotClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = ((e.clientX - rect.left) / rect.width) * 100;
    const clickY = ((e.clientY - rect.top) / rect.height) * 100;

    currentDiffList.forEach((diff) => {
      const dist = Math.sqrt(Math.pow(clickX - diff.x, 2) + Math.pow(clickY - diff.y, 2));
      if (dist <= diff.r && !foundDiffs.includes(diff.id)) {
        setFoundDiffs((prev) => [...prev, diff.id]);
      }
    });
  };

  // ==========================================
  // 3. 갤러리 스피드 퀴즈 (차분한 단계별 클릭 진행)
  // ==========================================
  const shuffleQuestionOptions = (q: QuizQuestion): QuizQuestion => {
    const tagged = q.options.map((text, idx) => ({
      text,
      isCorrect: idx === q.answer,
    }));
    for (let i = tagged.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [tagged[i], tagged[j]] = [tagged[j], tagged[i]];
    }
    return {
      ...q,
      options: tagged.map((t) => t.text),
      answer: tagged.findIndex((t) => t.isCorrect),
    };
  };

  const getRandomFourQuestions = () => {
    const shuffled = [...MASTER_QUIZ_BANK];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled.slice(0, 4).map(shuffleQuestionOptions);
  };

  const [currentRoundQuestions, setCurrentRoundQuestions] = useState<QuizQuestion[]>(() =>
    MASTER_QUIZ_BANK.slice(0, 4)
  );
  const [quizIndex, setQuizIndex] = useState<number>(0);
  const [quizScore, setQuizScore] = useState<number>(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [isAnswerConfirmed, setIsAnswerConfirmed] = useState<boolean>(false);
  const [isQuizFinished, setIsQuizFinished] = useState<boolean>(false);

  // 20문제 은행에서 4문제를 무작위 추출하여 라운드 시작
  const startNewQuizRound = useCallback(() => {
    setCurrentRoundQuestions(getRandomFourQuestions());
    setQuizIndex(0);
    setQuizScore(0);
    setSelectedOption(null);
    setIsAnswerConfirmed(false);
    setIsQuizFinished(false);
  }, []);

  // 보기 선택 시 (클릭하면 정답 확인 표시)
  const handleSelectOption = (idx: number) => {
    if (isAnswerConfirmed) return;
    setSelectedOption(idx);
    setIsAnswerConfirmed(true);

    const currentQ = currentRoundQuestions[quizIndex];
    if (idx === currentQ.answer) {
      setQuizScore((prev) => prev + 1);
    }
  };

  // 사용자가 '다음 문제' 버튼을 직접 클릭하여 넘어감
  const handleNextQuestion = () => {
    if (quizIndex + 1 < currentRoundQuestions.length) {
      setQuizIndex((prev) => prev + 1);
      setSelectedOption(null);
      setIsAnswerConfirmed(false);
    } else {
      setIsQuizFinished(true);
    }
  };

  // ==========================================
  // 4. 지뢰찾기 게임 (초급 / 중급 / 상급 난이도)
  // - 초급: 6x6 보드, 4개 지뢰
  // - 중급: 8x8 보드, 8개 지뢰
  // - 상급: 8x8 보드, 12개 지뢰 (기존 10개보다 더 짜릿한 상급 모드)
  // ==========================================
  interface MineCell {
    r: number;
    c: number;
    isMine: boolean;
    isRevealed: boolean;
    isFlagged: boolean;
    neighborMines: number;
  }

  type MineDifficulty = "easy" | "medium" | "hard";

  const DIFFICULTY_SETTINGS: Record<MineDifficulty, { rows: number; cols: number; mines: number; label: string }> = {
    easy: { rows: 6, cols: 6, mines: 4, label: "초급 (6x6 · 4개)" },
    medium: { rows: 8, cols: 8, mines: 8, label: "중급 (8x8 · 8개)" },
    hard: { rows: 10, cols: 10, mines: 12, label: "상급 (10x10 · 12개)" },
  };

  const [mineDifficulty, setMineDifficulty] = useState<MineDifficulty>("medium");
  const currentDiffConfig = DIFFICULTY_SETTINGS[mineDifficulty];

  const [mineBoard, setMineBoard] = useState<MineCell[][]>([]);
  const [mineGameStatus, setMineGameStatus] = useState<"ready" | "playing" | "won" | "lost">("ready");
  const [flagsRemaining, setFlagsRemaining] = useState<number>(currentDiffConfig.mines);
  const [flagModeMobile, setFlagModeMobile] = useState<boolean>(false);

  // 통계 수치: 걸린 시간(초), 클릭수, 효율도(%)
  const [mineTime, setMineTime] = useState<number>(0);
  const [mineClicks, setMineClicks] = useState<number>(0);

  // 타이머 실행 (게임 중일 때만 증가)
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (mineGameStatus === "playing") {
      interval = setInterval(() => {
        setMineTime((prev) => prev + 1);
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [mineGameStatus]);

  const initMinesweeper = useCallback((diff?: MineDifficulty) => {
    const activeDiff = diff || mineDifficulty;
    const config = DIFFICULTY_SETTINGS[activeDiff];
    const { rows, cols, mines } = config;

    const board: MineCell[][] = [];
    for (let r = 0; r < rows; r++) {
      const row: MineCell[] = [];
      for (let c = 0; c < cols; c++) {
        row.push({
          r,
          c,
          isMine: false,
          isRevealed: false,
          isFlagged: false,
          neighborMines: 0,
        });
      }
      board.push(row);
    }

    let placed = 0;
    while (placed < mines) {
      const rr = Math.floor(Math.random() * rows);
      const cc = Math.floor(Math.random() * cols);
      if (!board[rr][cc].isMine) {
        board[rr][cc].isMine = true;
        placed++;
      }
    }

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (!board[r][c].isMine) {
          let count = 0;
          for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
              const nr = r + dr;
              const nc = c + dc;
              if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) {
                if (board[nr][nc].isMine) count++;
              }
            }
          }
          board[r][c].neighborMines = count;
        }
      }
    }

    setMineBoard(board);
    setMineGameStatus("playing");
    setFlagsRemaining(mines);
    setMineTime(0);
    setMineClicks(0);
  }, [mineDifficulty]);

  const handleDifficultyChange = (newDiff: MineDifficulty) => {
    setMineDifficulty(newDiff);
    initMinesweeper(newDiff);
  };

  // 좌클릭: 칸 열기 (또는 깃발 모드일 때 깃발)
  const handleCellClick = (r: number, c: number) => {
    if (mineGameStatus !== "playing") return;
    setMineClicks((prev) => prev + 1);

    if (flagModeMobile) {
      toggleFlagAt(r, c);
      return;
    }

    const cell = mineBoard[r][c];
    if (cell.isRevealed || cell.isFlagged) return;

    if (cell.isMine) {
      const newBoard = mineBoard.map((row) =>
        row.map((item) => (item.isMine ? { ...item, isRevealed: true } : item))
      );
      setMineBoard(newBoard);
      setMineGameStatus("lost");
      return;
    }

    const newBoard = mineBoard.map((row) => row.map((item) => ({ ...item })));
    const queue: [number, number][] = [[r, c]];
    newBoard[r][c].isRevealed = true;

    const rows = mineBoard.length;
    const cols = mineBoard[0]?.length || 8;

    while (queue.length > 0) {
      const [cr, cc] = queue.shift()!;
      if (newBoard[cr][cc].neighborMines === 0) {
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            const nr = cr + dr;
            const nc = cc + dc;
            if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) {
              const neighbor = newBoard[nr][nc];
              if (!neighbor.isRevealed && !neighbor.isFlagged && !neighbor.isMine) {
                neighbor.isRevealed = true;
                if (neighbor.neighborMines === 0) {
                  queue.push([nr, nc]);
                }
              }
            }
          }
        }
      }
    }

    setMineBoard(newBoard);

    let unrevealedSafeCells = 0;
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        if (!newBoard[row][col].isMine && !newBoard[row][col].isRevealed) {
          unrevealedSafeCells++;
        }
      }
    }

    if (unrevealedSafeCells === 0) {
      setMineGameStatus("won");
    }
  };

  // 우클릭: 깃발 꽂기 / 해제
  const toggleFlagAt = (r: number, c: number) => {
    if (mineGameStatus !== "playing") return;
    const cell = mineBoard[r][c];
    if (cell.isRevealed) return;

    setMineClicks((prev) => prev + 1);

    const newBoard = mineBoard.map((row) => row.map((item) => ({ ...item })));
    const currentFlag = newBoard[r][c].isFlagged;

    if (!currentFlag && flagsRemaining <= 0) return;

    newBoard[r][c].isFlagged = !currentFlag;
    setMineBoard(newBoard);
    setFlagsRemaining((prev) => (currentFlag ? prev + 1 : prev - 1));
  };

  const handleCellContextMenu = (e: React.MouseEvent, r: number, c: number) => {
    e.preventDefault(); // 브라우저 우클릭 기본 메뉴 차단
    toggleFlagAt(r, c);
  };

  // 탭 변경 시 1회만 초기화 (activeGame 변경 시에만 실행)
  useEffect(() => {
    if (activeGame === "memory") {
      initMemoryGame();
    } else if (activeGame === "quiz") {
      startNewQuizRound();
    } else if (activeGame === "minesweeper") {
      initMinesweeper();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeGame]);

  return (
    <div className="space-y-4">
      {/* 미니게임 6대 코너 탭 전환 버튼 */}
      <div className="bg-[#F7E7EE] p-2 sm:p-2.5 rounded-2xl border border-[#613F75]/20 flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
        <button
          onClick={() => setActiveGame("memory")}
          className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer flex items-center gap-1 ${activeGame === "memory"
            ? "bg-[#613F75] text-[#E5C3D1] shadow-sm"
            : "bg-[#E5C3D1] text-[#613F75] hover:bg-[#d8abc0]"
            }`}
        >
          <span>🃏</span>
          <span>카드 짝맞추기</span>
        </button>

        <button
          onClick={() => setActiveGame("difference")}
          className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer flex items-center gap-1 ${activeGame === "difference"
            ? "bg-[#613F75] text-[#E5C3D1] shadow-sm"
            : "bg-[#E5C3D1] text-[#613F75] hover:bg-[#d8abc0]"
            }`}
        >
          <span>🔍</span>
          <span>틀린그림찾기</span>
        </button>

        <button
          onClick={() => setActiveGame("quiz")}
          className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer flex items-center gap-1 ${activeGame === "quiz"
            ? "bg-[#613F75] text-[#E5C3D1] shadow-sm"
            : "bg-[#E5C3D1] text-[#613F75] hover:bg-[#d8abc0]"
            }`}
        >
          <span>💡</span>
          <span>퀴즈 맞추기</span>
        </button>

        <button
          onClick={() => setActiveGame("minesweeper")}
          className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer flex items-center gap-1 ${activeGame === "minesweeper"
            ? "bg-[#613F75] text-[#E5C3D1] shadow-sm"
            : "bg-[#E5C3D1] text-[#613F75] hover:bg-[#d8abc0]"
            }`}
        >
          <span>💣</span>
          <span>지뢰찾기</span>
        </button>

        <button
          onClick={() => setActiveGame("omok")}
          className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer flex items-center gap-1 ${activeGame === "omok"
            ? "bg-[#613F75] text-[#E5C3D1] shadow-sm"
            : "bg-[#E5C3D1] text-[#613F75] hover:bg-[#d8abc0]"
            }`}
        >
          <span>⚫</span>
          <span>오목 게임</span>
        </button>

        <button
          onClick={() => setActiveGame("brick")}
          className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer flex items-center gap-1 ${activeGame === "brick"
            ? "bg-[#613F75] text-[#E5C3D1] shadow-sm"
            : "bg-[#E5C3D1] text-[#613F75] hover:bg-[#d8abc0]"
            }`}
        >
          <span>🧱</span>
          <span>벽돌깨기</span>
        </button>
      </div>

      {/* ======================================================== */}
      {/* 1. 카드 짝맞추기 게임 */}
      {/* ======================================================== */}
      {activeGame === "memory" && (
        <div className="space-y-6 max-w-4xl mx-auto">
          <div className="bg-[#F7E7EE] p-4 rounded-2xl border border-[#613F75]/20 flex items-center justify-between">
            <div className="text-xs font-bold text-[#613F75]">
              시도 횟수: <span className="text-[#3D234A]">{memoryMoves}</span>회
            </div>
            <div className="text-xs font-bold text-[#613F75]">
              찾은 짝:{" "}
              <span className="text-emerald-700">
                {cards.filter((c) => c.isMatched).length / 2}
              </span>{" "}
              / 6쌍
            </div>
            <button
              onClick={initMemoryGame}
              className="px-4 py-1.5 rounded-xl text-xs font-bold bg-[#613F75] text-[#E5C3D1] hover:opacity-90 shadow-md cursor-pointer"
            >
              🔄 다시 시작
            </button>
          </div>

          {isMemoryWon && (
            <div className="p-5 bg-emerald-100 border-2 border-emerald-500 text-emerald-950 rounded-2xl text-center shadow-xl animate-in bounce-in duration-500">
              <div className="text-3xl mb-1">🎉 축하합니다! 🎉</div>
              <p className="font-extrabold text-lg">
                {memoryMoves}번 만에 6쌍의 갤러리 작품을 모두 찾으셨습니다!
              </p>
            </div>
          )}

          <div className="grid grid-cols-3 sm:grid-cols-4 gap-3 sm:gap-4">
            {cards.map((card) => {
              const isShow = card.isFlipped || card.isMatched;

              return (
                <button
                  key={card.cardId}
                  onClick={() => handleCardClick(card.cardId)}
                  disabled={card.isMatched}
                  className={`aspect-square relative rounded-2xl overflow-hidden transition-all duration-300 transform cursor-pointer shadow-md ${card.isMatched
                    ? "ring-4 ring-emerald-400 opacity-90 scale-95"
                    : isShow
                      ? "ring-4 ring-[#613F75] scale-102"
                      : "hover:scale-105 active:scale-95 bg-[#613F75]"
                    }`}
                >
                  {isShow ? (
                    <div className="relative w-full h-full bg-white/95 animate-in flip-in-y duration-300">
                      <Image
                        src={card.imageUrl}
                        alt={card.title}
                        fill
                        sizes="(max-width: 640px) 33vw, 200px"
                        className="object-contain p-1 pb-5"
                      />
                      <div className="absolute inset-x-0 bottom-0 bg-[#3D234A]/80 text-[10px] text-white p-1 truncate text-center font-bold">
                        {card.title}
                      </div>
                      {card.isMatched && (
                        <div className="absolute top-2 right-2 bg-emerald-600 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold">
                          ✓
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-[#E5C3D1] bg-gradient-to-br from-[#613F75] to-[#3D234A] p-2">
                      <span className="text-3xl mb-1 drop-shadow">🏛️</span>
                      <span className="text-[11px] font-bold tracking-widest uppercase">
                        COCO
                      </span>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
          <p className="text-center text-xs text-[#5D3A6C]">
            💡 카드를 두 장씩 뒤집어 같은 갤러리 작품 카드의 짝을 맞춰보세요!
          </p>
        </div>
      )}

      {/* ======================================================== */}
      {/* 2. 틀린그림찾기 게임: 원본 비율(가로형/세로형/정사각형) 완벽 지원 */}
      {/* ======================================================== */}
      {activeGame === "difference" && (
        <div className="space-y-6 max-w-5xl mx-auto">
          {/* 작품 선택 캐러셀 */}
          <div className="bg-[#F7E7EE] p-4 rounded-2xl border border-[#613F75]/20">
            <div className="text-xs font-bold text-[#613F75] mb-2.5 flex flex-wrap items-center justify-between gap-1">
              <span>🖼️ 작품을 선택하세요 (정사각형은 정사각형, 가로·세로는 원본 비율 그대로 온전히 노출됩니다)</span>
              <span className="text-[11px] font-normal text-[#5D3A6C]">선택: {selectedDiffPhoto.title}</span>
            </div>
            <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-thin">
              {availableItems.map((item) => {
                const isSelected = selectedDiffPhoto.id === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setSelectedDiffPhoto(item);
                      setFoundDiffs([]);
                    }}
                    className={`relative shrink-0 w-24 h-24 rounded-xl overflow-hidden border-2 transition-all cursor-pointer ${isSelected
                      ? "border-[#613F75] ring-2 ring-[#613F75] scale-105 shadow-md"
                      : "border-transparent opacity-70 hover:opacity-100"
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

          {/* 상태바 */}
          <div className="bg-[#F7E7EE] p-4 rounded-2xl border border-[#613F75]/20 flex items-center justify-between">
            <span className="text-xs font-bold text-[#613F75]">
              찾은 다른 곳:{" "}
              <span className="text-emerald-700 font-extrabold">{foundDiffs.length}</span> / 3곳
            </span>
            <button
              onClick={() => setFoundDiffs([])}
              className="px-4 py-1.5 rounded-xl text-xs font-bold bg-[#613F75] text-[#E5C3D1] hover:opacity-90 shadow-md cursor-pointer"
            >
              🔄 다시 찾기
            </button>
          </div>

          {foundDiffs.length === 3 && (
            <div className="p-5 bg-emerald-100 border-2 border-emerald-500 text-emerald-950 rounded-2xl text-center shadow-xl animate-in bounce-in duration-500">
              <div className="text-3xl mb-1">🎉 완벽합니다! 🎉</div>
              <p className="font-extrabold text-lg">
                [{selectedDiffPhoto.title}] 작품의 달라진 3곳을 모두 찾아내셨습니다!
              </p>
            </div>
          )}

          {/* 좌우 이미지 비교: 원본 가로/세로/정사각형 비율 그대로 100% 매핑 */}
          <div className="flex flex-col md:flex-row items-center justify-center gap-6">
            {/* 왼쪽: 원본 작품 */}
            <div className={`flex flex-col items-center w-full ${diffBoxConfig.maxWidthClass}`}>
              <div className="text-xs font-bold text-[#613F75] mb-2">
                [원본 작품]
              </div>
              <div
                className="relative w-full rounded-2xl overflow-hidden shadow-xl border-2 border-[#613F75]/30 bg-black/5"
                style={diffBoxConfig.aspectStyle}
              >
                <Image
                  src={selectedDiffPhoto.imageUrl}
                  alt={selectedDiffPhoto.title}
                  fill
                  sizes="(max-width: 768px) 100vw, 448px"
                  className="object-contain"
                />
              </div>
            </div>

            {/* 오른쪽: 틀린 그림 (클릭 영역) */}
            <div className={`flex flex-col items-center w-full ${diffBoxConfig.maxWidthClass}`}>
              <div className="text-xs font-bold text-[#613F75] mb-2">
                [틀린 그림] ➜ 달라진 3곳을 클릭하세요!
              </div>
              <div
                onClick={handleSpotClick}
                className="relative w-full rounded-2xl overflow-hidden shadow-xl border-2 border-amber-500 cursor-crosshair select-none bg-black/5"
                style={diffBoxConfig.aspectStyle}
              >
                <Image
                  src={selectedDiffPhoto.imageUrl}
                  alt={selectedDiffPhoto.title}
                  fill
                  sizes="(max-width: 768px) 100vw, 448px"
                  className="object-contain"
                />

                {/* 3가지 다른 지점 이모지 오버레이 */}
                {currentDiffList.map((d) => (
                  <div
                    key={d.id}
                    className="absolute pointer-events-none text-2xl drop-shadow-md animate-pulse transform -translate-x-1/2 -translate-y-1/2"
                    style={{ left: `${d.x}%`, top: `${d.y}%` }}
                  >
                    {d.emoji}
                  </div>
                ))}

                {/* 찾은 부분 원형 링 표시 (가로/세로 비율과 상관없이 항상 완벽한 정동그라미) */}
                {foundDiffs.map((diffId) => {
                  const d = currentDiffList.find((x) => x.id === diffId)!;
                  return (
                    <div
                      key={diffId}
                      className="absolute rounded-full border-4 border-red-500 bg-red-400/25 pointer-events-none transform -translate-x-1/2 -translate-y-1/2 w-14 h-14 aspect-square shadow-md"
                      style={{
                        left: `${d.x}%`,
                        top: `${d.y}%`,
                      }}
                    />
                  );
                })}
              </div>
            </div>
          </div>

          {/* 찾은 목록 체크 */}
          <div className="flex flex-wrap items-center justify-center gap-3">
            {currentDiffList.map((diff) => {
              const isFound = foundDiffs.includes(diff.id);
              return (
                <div
                  key={diff.id}
                  className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${isFound
                    ? "bg-emerald-100 text-emerald-900 border border-emerald-400"
                    : "bg-[#F3DEE7] text-[#613F75]/60 border border-[#613F75]/20"
                    }`}
                >
                  <span>{isFound ? "✓" : "？"}</span>
                  <span>{isFound ? diff.label : "비밀의 다른 곳"}</span>
                </div>
              );
            })}
          </div>

          <p className="text-center text-xs text-[#5D3A6C]">
            💡 상단에서 원하는 갤러리 작품을 바꿔가며 틀린 그림 3곳을 모두 찾아보세요!
          </p>
        </div>
      )}

      {/* ======================================================== */}
      {/* 3. 갤러리 아트 퀴즈 맞추기 (좌: 그림, 우: 문제 & 보기) */}
      {/* ======================================================== */}
      {activeGame === "quiz" && (
        <div className="space-y-6 max-w-4xl mx-auto">
          {!isQuizFinished && currentRoundQuestions.length > 0 ? (
            <div className="bg-[#F7E7EE] p-5 sm:p-7 rounded-3xl border border-[#613F75]/20 shadow-lg space-y-5 animate-in fade-in duration-300">
              {/* 진행률 및 점수 */}
              <div className="flex items-center justify-between text-xs font-bold text-[#613F75]">
                <span>
                  문제 {quizIndex + 1} / {currentRoundQuestions.length}
                </span>
                <span className="bg-[#E5C3D1] px-3.5 py-1 rounded-full text-[#3D234A] font-extrabold shadow-xs">
                  현재 점수: {quizScore} / {quizIndex + (isAnswerConfirmed ? 1 : 0)}
                </span>
              </div>

              {/* 데스크톱/태블릿: 좌측 그림, 우측 문제 및 보기 */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 md:gap-7 items-stretch">
                {/* 좌측: 문제 사진 (모바일 가로 잘림 방지 + 전체 그림이 온전히 보이도록 object-contain 적용) */}
                <div className="relative w-full min-w-0 aspect-4/3 md:aspect-auto md:h-full md:min-h-[360px] rounded-2xl overflow-hidden shadow-md border-2 border-[#613F75]/30 bg-black/5 flex items-center justify-center p-2">
                  <Image
                    src={currentRoundQuestions[quizIndex].photoUrl}
                    alt="Quiz Artwork"
                    fill
                    sizes="(max-width: 768px) 100vw, 440px"
                    className="object-contain"
                  />
                </div>

                {/* 우측: 문제 및 보기 */}
                <div className="flex flex-col justify-between space-y-4 min-w-0">
                  <div>
                    <div className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-[#613F75] text-[#E5C3D1] mb-2 shadow-xs">
                      Q{quizIndex + 1}. 관찰 문제
                    </div>
                    <h3 className="text-base sm:text-lg font-black text-[#613F75] leading-snug">
                      {currentRoundQuestions[quizIndex].question}
                    </h3>
                  </div>

                  {/* 4지선다 보기 버튼 */}
                  <div className="grid grid-cols-1 gap-2 pt-1">
                    {currentRoundQuestions[quizIndex].options.map((opt, idx) => {
                      const isCurrentSelected = selectedOption === idx;
                      const isCorrectAnswer = idx === currentRoundQuestions[quizIndex].answer;

                      let btnStyle = "bg-white text-[#3D234A] hover:bg-[#613F75] hover:text-[#E5C3D1] border-[#613F75]/20";

                      if (isAnswerConfirmed) {
                        if (isCorrectAnswer) {
                          btnStyle = "bg-emerald-500 text-white font-extrabold border-emerald-600 shadow-md";
                        } else if (isCurrentSelected && !isCorrectAnswer) {
                          btnStyle = "bg-rose-500 text-white font-extrabold border-rose-600";
                        } else {
                          btnStyle = "bg-white/60 text-gray-400 border-gray-200 opacity-60";
                        }
                      }

                      return (
                        <button
                          key={idx}
                          onClick={() => handleSelectOption(idx)}
                          disabled={isAnswerConfirmed}
                          className={`w-full text-left px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all shadow-sm border cursor-pointer ${btnStyle}`}
                        >
                          <span className="mr-2 font-black">{idx + 1}.</span>
                          <span>{opt}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* 정답 해설 및 [다음 문제] 진행 버튼 */}
                  {isAnswerConfirmed && (
                    <div className="pt-2 space-y-2.5 animate-in fade-in slide-in-from-bottom-2 duration-300">
                      <div className={`p-3.5 rounded-2xl text-xs sm:text-sm font-medium ${selectedOption === currentRoundQuestions[quizIndex].answer
                        ? "bg-emerald-100 text-emerald-950 border border-emerald-300"
                        : "bg-rose-100 text-rose-950 border border-rose-300"
                        }`}>
                        <p className="font-extrabold mb-1">
                          {selectedOption === currentRoundQuestions[quizIndex].answer
                            ? "🎉 정답입니다!"
                            : "💡 아쉽지만 오답입니다!"}
                        </p>
                        <p>{currentRoundQuestions[quizIndex].explanation}</p>
                      </div>

                      <button
                        onClick={handleNextQuestion}
                        className="w-full py-2.5 rounded-xl text-sm font-extrabold bg-[#613F75] text-[#E5C3D1] hover:opacity-90 shadow-md transition-all cursor-pointer flex items-center justify-center gap-2"
                      >
                        <span>{quizIndex + 1 < currentRoundQuestions.length ? "다음 문제 풀기 ➔" : "최종 결과 확인하기 🏆"}</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            /* 4문제 모두 풀었을 때 클리어 화면 */
            <div className="bg-[#F7E7EE] p-8 rounded-3xl border border-[#613F75]/20 text-center shadow-xl space-y-4 animate-in zoom-in-95 duration-300 max-w-md mx-auto">
              <div className="text-5xl">🏆</div>
              <h3 className="text-2xl font-extrabold text-[#613F75]">4문제 클리어!</h3>
              <p className="text-base text-[#4E2B5C]">
                총 4문제 중 <span className="text-xl font-bold text-[#613F75]">{quizScore}</span> 문제를
                맞추셨습니다!
              </p>
              <div className="pt-4 flex justify-center gap-3">
                <button
                  onClick={startNewQuizRound}
                  className="px-6 py-2.5 rounded-full text-sm font-bold bg-[#613F75] text-[#E5C3D1] hover:opacity-90 shadow-md cursor-pointer flex items-center gap-2"
                >
                  <span>🔄</span>
                  <span>새로운 4문제 도전 (퀴즈 맞추기)</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ======================================================== */}
      {/* 4. 갤러리 지뢰찾기 게임 (클릭: 열기 | 우클릭: 깃발 꽂기) */}
      {/* ======================================================== */}
      {activeGame === "minesweeper" && (
        <div className="space-y-6 max-w-lg mx-auto relative">
          {/* 승리 시: 어두운 밤하늘 배경(z-40) -> 선명한 폭죽(z-50) -> 세련된 클리어 카드(z-55) */}
          {mineGameStatus === "won" && (
            <>
              <div className="fixed inset-0 z-40 bg-[#140A20]/75 backdrop-blur-xs animate-in fade-in duration-300" />
              <FireworksOverlay zIndexClass="z-50" onRestart={initMinesweeper} />
              <div className="fixed inset-0 z-[55] flex items-center justify-center p-4 pointer-events-none">
                <div className="pointer-events-auto relative text-center p-6 sm:p-7 bg-white/92 backdrop-blur-xl rounded-3xl shadow-[0_24px_64px_rgba(16,6,28,0.5)] border border-white/80 ring-1 ring-[#613F75]/15 animate-in zoom-in-95 duration-300 max-w-[330px] sm:max-w-sm w-full flex flex-col items-center">
                  {/* 실물 느낌의 입체 3D 골드 트로피 & 반짝임 효과 */}
                  <div
                    className="relative mx-auto mb-3 w-20 h-20 flex items-center justify-center select-none"
                    aria-hidden="true"
                  >
                    {/* 은은한 황금빛 후광 */}
                    <div className="absolute inset-2 rounded-full bg-amber-300/35 blur-md" />

                    {/* 반짝이는 스파클 별빛 */}
                    <svg
                      viewBox="0 0 24 24"
                      className="absolute top-1 left-2 w-4 h-4 text-amber-300 animate-pulse drop-shadow-[0_0_6px_rgba(253,224,71,0.9)]"
                      fill="currentColor"
                    >
                      <path d="M12 1L14.5 9.5L23 12L14.5 14.5L12 23L9.5 14.5L1 12L9.5 9.5Z" />
                    </svg>
                    <svg
                      viewBox="0 0 24 24"
                      className="absolute top-3 right-1.5 w-3.5 h-3.5 text-yellow-200 animate-pulse drop-shadow-[0_0_6px_rgba(255,255,255,0.95)]"
                      style={{ animationDelay: "350ms" }}
                      fill="currentColor"
                    >
                      <path d="M12 1L14.5 9.5L23 12L14.5 14.5L12 23L9.5 14.5L1 12L9.5 9.5Z" />
                    </svg>
                    <svg
                      viewBox="0 0 24 24"
                      className="absolute bottom-4 left-1.5 w-3 h-3 text-amber-200 animate-pulse drop-shadow-[0_0_5px_rgba(253,224,71,0.9)]"
                      style={{ animationDelay: "700ms" }}
                      fill="currentColor"
                    >
                      <path d="M12 1L14.5 9.5L23 12L14.5 14.5L12 23L9.5 14.5L1 12L9.5 9.5Z" />
                    </svg>

                    {/* 3D 메탈릭 골드 트로피 */}
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 120 120"
                      className="relative w-18 h-18 drop-shadow-[0_8px_16px_rgba(146,64,14,0.35)]"
                    >
                      <defs>
                        <linearGradient id="trophyCupMetal" x1="15%" y1="0%" x2="85%" y2="100%">
                          <stop offset="0%" stopColor="#FFFDF0" />
                          <stop offset="18%" stopColor="#FDE047" />
                          <stop offset="45%" stopColor="#EAB308" />
                          <stop offset="72%" stopColor="#B45309" />
                          <stop offset="90%" stopColor="#FACC15" />
                          <stop offset="100%" stopColor="#78350F" />
                        </linearGradient>
                        <linearGradient id="trophySpecularSheen" x1="0%" y1="0%" x2="100%" y2="0%">
                          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.85" />
                          <stop offset="45%" stopColor="#FEF08A" stopOpacity="0.25" />
                          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
                        </linearGradient>
                        <linearGradient id="trophyInterior" x1="0%" y1="0%" x2="0%" y2="100%">
                          <stop offset="0%" stopColor="#78350F" />
                          <stop offset="60%" stopColor="#B45309" />
                          <stop offset="100%" stopColor="#F59E0B" />
                        </linearGradient>
                        <linearGradient id="trophyHandleLeft" x1="0%" y1="0%" x2="100%" y2="100%">
                          <stop offset="0%" stopColor="#FEF08A" />
                          <stop offset="45%" stopColor="#D97706" />
                          <stop offset="100%" stopColor="#78350F" />
                        </linearGradient>
                        <linearGradient id="trophyHandleRight" x1="100%" y1="0%" x2="0%" y2="100%">
                          <stop offset="0%" stopColor="#FFFBEB" />
                          <stop offset="50%" stopColor="#EAB308" />
                          <stop offset="100%" stopColor="#92400E" />
                        </linearGradient>
                        <linearGradient id="trophyStemMetal" x1="0%" y1="0%" x2="100%" y2="0%">
                          <stop offset="0%" stopColor="#92400E" />
                          <stop offset="30%" stopColor="#FEF08A" />
                          <stop offset="60%" stopColor="#D97706" />
                          <stop offset="100%" stopColor="#78350F" />
                        </linearGradient>
                        <linearGradient id="trophyWoodBase" x1="0%" y1="0%" x2="100%" y2="100%">
                          <stop offset="0%" stopColor="#5C2D16" />
                          <stop offset="50%" stopColor="#3B1A0B" />
                          <stop offset="100%" stopColor="#1F0C04" />
                        </linearGradient>
                        <linearGradient id="trophyPlaque" x1="0%" y1="0%" x2="100%" y2="0%">
                          <stop offset="0%" stopColor="#D97706" />
                          <stop offset="35%" stopColor="#FEF9C3" />
                          <stop offset="70%" stopColor="#FACC15" />
                          <stop offset="100%" stopColor="#B45309" />
                        </linearGradient>
                      </defs>

                      {/* 좌우 입체 손잡이 */}
                      <path
                        d="M32 28 C14 28, 12 52, 26 60 C31 63, 36 62, 39 59"
                        fill="none"
                        stroke="url(#trophyHandleLeft)"
                        strokeWidth="6.5"
                        strokeLinecap="round"
                      />
                      <path
                        d="M31 30 C18 30, 17 48, 27 56"
                        fill="none"
                        stroke="#FFFBEB"
                        strokeOpacity="0.65"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                      />
                      <path
                        d="M88 28 C106 28, 108 52, 94 60 C89 63, 84 62, 81 59"
                        fill="none"
                        stroke="url(#trophyHandleRight)"
                        strokeWidth="6.5"
                        strokeLinecap="round"
                      />
                      <path
                        d="M89 30 C102 30, 103 48, 93 56"
                        fill="none"
                        stroke="#FFFFFF"
                        strokeOpacity="0.7"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                      />

                      {/* 컵 받침 기둥 (Stem) */}
                      <rect x="53" y="69" width="14" height="15" rx="3" fill="url(#trophyStemMetal)" />
                      <ellipse cx="60" cy="73" rx="11" ry="3.5" fill="url(#trophyStemMetal)" />
                      <ellipse cx="60" cy="72.3" rx="9" ry="1.8" fill="#FEF9C3" fillOpacity="0.7" />
                      <path
                        d="M44 85 C46 80, 74 80, 76 85 L79 90 L41 90 Z"
                        fill="url(#trophyStemMetal)"
                      />

                      {/* 하단 우드/마호가니 받침대 */}
                      <path
                        d="M35 90 L85 90 L89 107 C89 109, 87 110, 85 110 L35 110 C33 110, 31 109, 31 107 Z"
                        fill="url(#trophyWoodBase)"
                      />
                      <line x1="36" y1="91" x2="84" y2="91" stroke="#A16242" strokeOpacity="0.55" strokeWidth="1.2" />
                      {/* 금색 명판 */}
                      <rect x="44" y="95" width="32" height="9" rx="1.8" fill="url(#trophyPlaque)" />
                      <line x1="48" y1="99.5" x2="72" y2="99.5" stroke="#78350F" strokeOpacity="0.45" strokeWidth="1.3" strokeLinecap="round" />

                      {/* 메인 3D 컵 본체 */}
                      <path
                        d="M32 22 L88 22 C88 53, 78 71, 60 72 C42 71, 32 53, 32 22 Z"
                        fill="url(#trophyCupMetal)"
                      />
                      {/* 컵 안쪽 오목한 그림자 & 상단 황금 테두리 */}
                      <ellipse cx="60" cy="22" rx="28" ry="6.2" fill="url(#trophyInterior)" stroke="#FEF08A" strokeWidth="2.4" />
                      <ellipse cx="60" cy="22" rx="26.5" ry="4.8" fill="none" stroke="#FFFBEB" strokeOpacity="0.65" strokeWidth="1" />

                      {/* 컵 표면 왼쪽 광택 하이라이트 (스페큘러 반사광) */}
                      <path
                        d="M38 28 C38 47, 43 60, 51 66 L55 66 C48 59, 44 46, 44 28 Z"
                        fill="url(#trophySpecularSheen)"
                      />
                      <path
                        d="M47 29 C47 44, 49 55, 54 63"
                        fill="none"
                        stroke="#FFFFFF"
                        strokeOpacity="0.55"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                      />

                      {/* 중앙 별 양각 장식 */}
                      <path
                        d="M60 36 L62.9 42.1 L69.6 43 L64.7 47.6 L65.9 54.2 L60 51 L54.1 54.2 L55.3 47.6 L50.4 43 L57.1 42.1 Z"
                        fill="#FFFBEB"
                        fillOpacity="0.88"
                        stroke="#B45309"
                        strokeWidth="1"
                        strokeLinejoin="round"
                      />

                      {/* 글리터 십자 광채 (컵 테두리 위 반짝임) */}
                      <path
                        d="M78 24 L79.5 29 L84.5 30.5 L79.5 32 L78 37 L76.5 32 L71.5 30.5 L76.5 29 Z"
                        fill="#FFFFFF"
                      />
                    </svg>
                  </div>

                  <p className="text-[10px] font-bold tracking-[0.2em] uppercase text-[#8C6B9F] mb-1">
                    Mission Complete
                  </p>
                  <h3 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#3D234A] mb-1">
                    지뢰찾기 클리어
                  </h3>
                  <p className="text-xs text-[#613F75]/80 mb-5">
                    모든 지뢰를 완벽하게 탐지했습니다
                  </p>

                  {/* 수치 데이터: 걸린 시간, 클릭수, 효율도 */}
                  <div className="w-full grid grid-cols-3 gap-2 mb-6 text-center">
                    <div className="bg-[#F7E7EE]/90 rounded-2xl py-3 px-2 border border-[#613F75]/10">
                      <div className="text-[11px] font-semibold text-[#613F75]/80 mb-0.5">
                        걸린 시간
                      </div>
                      <div className="text-base sm:text-lg font-extrabold text-[#3D234A] tabular-nums">
                        {mineTime}초
                      </div>
                    </div>
                    <div className="bg-[#F7E7EE]/90 rounded-2xl py-3 px-2 border border-[#613F75]/10">
                      <div className="text-[11px] font-semibold text-[#613F75]/80 mb-0.5">
                        클릭수
                      </div>
                      <div className="text-base sm:text-lg font-extrabold text-[#3D234A] tabular-nums">
                        {mineClicks}회
                      </div>
                    </div>
                    <div className="bg-[#F7E7EE]/90 rounded-2xl py-3 px-2 border border-[#613F75]/10">
                      <div className="text-[11px] font-semibold text-[#613F75]/80 mb-0.5">
                        효율도
                      </div>
                      <div className="text-base sm:text-lg font-extrabold text-emerald-600 tabular-nums">
                        {Math.min(100, Math.round(((currentDiffConfig.rows * currentDiffConfig.cols - currentDiffConfig.mines) / Math.max(mineClicks, 1)) * 100))}%
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => initMinesweeper()}
                    className="w-full py-3 rounded-2xl text-sm font-bold bg-gradient-to-r from-[#613F75] to-[#7D5396] text-white hover:opacity-95 shadow-lg shadow-[#613F75]/25 transition-all cursor-pointer"
                  >
                    다시 도전하기
                  </button>
                </div>
              </div>
            </>
          )}

          {/* 난이도 선택 버튼 바 (초급 / 중급 / 상급) */}
          <div className="bg-[#F7E7EE] p-3 rounded-2xl border border-[#613F75]/20 flex items-center justify-between gap-2 flex-wrap">
            <span className="text-xs font-bold text-[#613F75]">난이도 선택:</span>
            <div className="flex items-center gap-2">
              {(["easy", "medium", "hard"] as MineDifficulty[]).map((level) => {
                const isCur = mineDifficulty === level;
                return (
                  <button
                    key={level}
                    onClick={() => handleDifficultyChange(level)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${isCur
                      ? "bg-[#613F75] text-[#E5C3D1] shadow-md scale-105"
                      : "bg-[#E5C3D1] text-[#613F75] hover:bg-[#d8abc0]"
                      }`}
                  >
                    {level === "easy" && "🌱 초급 (6x6 · 4개)"}
                    {level === "medium" && "⚡ 중급 (8x8 · 8개)"}
                    {level === "hard" && "🔥 상급 (10x10 · 12개)"}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 상태바 (실시간 타이머 및 클릭수 표시) */}
          <div className="bg-[#F7E7EE] p-4 rounded-2xl border border-[#613F75]/20 flex items-center justify-between text-xs font-bold text-[#613F75]">
            <div className="flex items-center gap-1.5">
              <span>🚩 깃발:</span>
              <span className="text-amber-800 font-extrabold">{flagsRemaining}</span>
            </div>

            <div className="flex items-center gap-2">
              <span>⏱️ {mineTime}초</span>
              <span>•</span>
              <span>👆 {mineClicks}클릭</span>
            </div>

            <button
              onClick={() => initMinesweeper()}
              className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-[#613F75] text-[#E5C3D1] hover:opacity-90 shadow-md cursor-pointer"
            >
              🔄 새 게임
            </button>
          </div>

          {/* 모바일/터치 사용자를 위한 깃발 모드 토글 스위치 */}
          <div className="flex items-center justify-end gap-2 px-2">
            <button
              onClick={() => setFlagModeMobile(!flagModeMobile)}
              className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${flagModeMobile
                ? "bg-rose-500 text-white shadow-md ring-2 ring-rose-300"
                : "bg-[#E5C3D1] text-[#613F75] hover:bg-[#d8abc0]"
                }`}
            >
              <span>{flagModeMobile ? "🚩 깃발 꽂기 모드 ON" : "👆 일반 열기 모드"}</span>
              <span className="text-[10px] opacity-75">(터치 기기용)</span>
            </button>
          </div>

          {/* 지뢰찾기 보드 (선택된 난이도 행/열에 맞게 유동적 그리드) */}
          <div
            onContextMenu={(e) => e.preventDefault()}
            className="p-3 bg-[#3D234A] rounded-2xl shadow-2xl border-4 border-[#613F75]/40 select-none max-w-sm sm:max-w-md mx-auto"
          >
            <div
              className="grid gap-1"
              style={{
                gridTemplateColumns: `repeat(${currentDiffConfig.cols}, minmax(0, 1fr))`,
              }}
            >
              {mineBoard.map((row, r) =>
                row.map((cell, c) => {
                  let content = null;
                  let cellStyle = "bg-[#613F75] hover:bg-[#724c88] text-white shadow";

                  if (cell.isRevealed) {
                    if (cell.isMine) {
                      content = "💣";
                      cellStyle = "bg-rose-500 text-white animate-pulse";
                    } else {
                      cellStyle = "bg-[#F7E7EE] text-[#3D234A] border border-[#613F75]/20 font-black";
                      if (cell.neighborMines > 0) {
                        content = cell.neighborMines;
                      }
                    }
                  } else if (cell.isFlagged) {
                    content = "🚩";
                    cellStyle = "bg-[#E5C3D1] text-rose-600 shadow-md";
                  }

                  return (
                    <button
                      key={`${r}-${c}`}
                      onClick={() => handleCellClick(r, c)}
                      onContextMenu={(e) => handleCellContextMenu(e, r, c)}
                      className={`aspect-square rounded-md sm:rounded-lg text-[11px] sm:text-sm font-black flex items-center justify-center transition-all cursor-pointer ${cellStyle}`}
                    >
                      {content}
                    </button>
                  );
                })
              )}
            </div>
          </div>

          <div className="bg-[#F7E7EE] p-3 rounded-2xl text-center text-xs font-bold text-[#613F75] border border-[#613F75]/20 shadow-sm space-y-1">
            <p>💡 <strong>클릭</strong>: 칸 열기 | <strong>우클릭</strong>: 깃발 꽂기 🚩</p>
            <p className="font-normal text-[11px] text-[#5D3A6C]">마우스 오른쪽 버튼을 누르면 브라우저 메뉴 없이 바로 깃발 🚩이 꽂힙니다.</p>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* 5. 오목 게임 (AI 대결 / 2인 대전) */}
      {/* ======================================================== */}
      {activeGame === "omok" && <OmokGame />}

      {/* ======================================================== */}
      {/* 6. 벽돌깨기 게임 (4스테이지 · 아이템 캡슐) */}
      {/* ======================================================== */}
      {activeGame === "brick" && <BrickBreaker />}
    </div>
  );
}
