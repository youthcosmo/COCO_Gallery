"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import FireworksOverlay from "@/components/FireworksOverlay";

type Stone = 0 | 1 | 2; // 0: 빈 칸, 1: 흑돌, 2: 백돌
type PlayMode = "ai" | "pvp";
type Difficulty = "easy" | "medium" | "hard";

interface Move {
  r: number;
  c: number;
  stone: 1 | 2;
}

const BOARD_SIZE = 15;
const STAR_POINTS: [number, number][] = [
  [3, 3],
  [3, 11],
  [7, 7],
  [11, 3],
  [11, 11],
];
const DIRECTIONS: [number, number][] = [
  [0, 1],
  [1, 0],
  [1, 1],
  [1, -1],
];

function createEmptyBoard(): Stone[][] {
  return Array.from({ length: BOARD_SIZE }, () => Array<Stone>(BOARD_SIZE).fill(0));
}

function cloneBoard(board: Stone[][]): Stone[][] {
  return board.map((row) => [...row]);
}

function inBounds(r: number, c: number): boolean {
  return r >= 0 && r < BOARD_SIZE && c >= 0 && c < BOARD_SIZE;
}

function findWinLine(board: Stone[][], r: number, c: number, stone: 1 | 2): [number, number][] | null {
  for (const [dr, dc] of DIRECTIONS) {
    const line: [number, number][] = [[r, c]];

    let nr = r + dr;
    let nc = c + dc;
    while (inBounds(nr, nc) && board[nr][nc] === stone) {
      line.push([nr, nc]);
      nr += dr;
      nc += dc;
    }

    nr = r - dr;
    nc = c - dc;
    while (inBounds(nr, nc) && board[nr][nc] === stone) {
      line.unshift([nr, nc]);
      nr -= dr;
      nc -= dc;
    }

    if (line.length >= 5) {
      return line;
    }
  }
  return null;
}

function extractLineWindow(
  board: Stone[][],
  r: number,
  c: number,
  dr: number,
  dc: number,
  stone: 1 | 2,
  radius: number
): string {
  let str = "";
  for (let offset = -radius; offset <= radius; offset++) {
    if (offset === 0) {
      str += "X";
      continue;
    }
    const nr = r + dr * offset;
    const nc = c + dc * offset;
    if (!inBounds(nr, nc)) {
      str += "#";
    } else if (board[nr][nc] === stone) {
      str += "X";
    } else if (board[nr][nc] === 0) {
      str += ".";
    } else {
      str += "#";
    }
  }
  return str;
}

function countContiguousAndOpenEnds(winStr: string, centerIdx: number): {
  len: number;
  openEnds: number;
} {
  let left = centerIdx;
  while (left > 0 && winStr[left - 1] === "X") left--;
  let right = centerIdx;
  while (right < winStr.length - 1 && winStr[right + 1] === "X") right++;

  let openEnds = 0;
  if (left > 0 && winStr[left - 1] === ".") openEnds++;
  if (right < winStr.length - 1 && winStr[right + 1] === ".") openEnds++;

  return { len: right - left + 1, openEnds };
}

function hasOpenFourCoveringCenter(winStr: string, centerIdx: number): boolean {
  for (let start = 0; start <= winStr.length - 6; start++) {
    if (winStr.slice(start, start + 6) === ".XXXX.") {
      if (centerIdx >= start + 1 && centerIdx <= start + 4) {
        // 양 끝 너머가 같은 돌이면 장목/5목 이상이므로 순수 활사가 아님
        const prevChar = start > 0 ? winStr[start - 1] : "#";
        const nextChar = start + 6 < winStr.length ? winStr[start + 6] : "#";
        if (prevChar !== "X" && nextChar !== "X") {
          return true;
        }
      }
    }
  }
  return false;
}

function isOpenThreeDirection(board: Stone[][], r: number, c: number, dr: number, dc: number, stone: 1 | 2): boolean {
  const radius = 5;
  const centerIdx = radius;
  const winStr = extractLineWindow(board, r, c, dr, dc, stone, radius);
  const { len } = countContiguousAndOpenEnds(winStr, centerIdx);
  if (len >= 4) return false;

  // 빈 칸 하나를 채웠을 때 중심을 포함한 순수 활사(.XXXX.)가 만들어지면 열린 3
  for (let i = 1; i < winStr.length - 1; i++) {
    if (winStr[i] !== ".") continue;
    const candidate = winStr.slice(0, i) + "X" + winStr.slice(i + 1);
    if (hasOpenFourCoveringCenter(candidate, centerIdx)) {
      return true;
    }
  }
  return false;
}

function isDoubleThreeMove(board: Stone[][], r: number, c: number, stone: 1 | 2): boolean {
  let openThrees = 0;
  for (const [dr, dc] of DIRECTIONS) {
    if (isOpenThreeDirection(board, r, c, dr, dc, stone)) {
      openThrees++;
      if (openThrees >= 2) return true;
    }
  }
  return false;
}

function evaluatePatternForStone(board: Stone[][], r: number, c: number, stone: 1 | 2): {
  makesFive: boolean;
  openFourCount: number;
  fourThreatCount: number;
  openThreeCount: number;
  score: number;
} {
  let makesFive = false;
  let openFourCount = 0;
  let fourThreatCount = 0;
  let openThreeCount = 0;
  let score = 0;

  for (const [dr, dc] of DIRECTIONS) {
    const radius = 4;
    const centerIdx = radius;
    const winStr = extractLineWindow(board, r, c, dr, dc, stone, radius);
    const { len, openEnds } = countContiguousAndOpenEnds(winStr, centerIdx);

    if (len >= 5 || winStr.includes("XXXXX")) {
      makesFive = true;
      score += 100_000_000;
      continue;
    }

    if (hasOpenFourCoveringCenter(winStr, centerIdx)) {
      openFourCount++;
      fourThreatCount++;
      score += 1_500_000;
      continue;
    }

    // 한 수로 5목이 되는 4목(한쪽 막힌 4 또는 중간 빈 4: XX_XX, X_XXX 등) 검사
    let makesFourThreat = false;
    for (let i = 0; i < winStr.length; i++) {
      if (winStr[i] !== ".") continue;
      const test = winStr.slice(0, i) + "X" + winStr.slice(i + 1);
      if (test.includes("XXXXX")) {
        makesFourThreat = true;
        break;
      }
    }

    if (makesFourThreat) {
      fourThreatCount++;
      score += 40_000;
    } else if (isOpenThreeDirection(board, r, c, dr, dc, stone)) {
      openThreeCount++;
      score += 22_000;
    } else if (len === 3 && openEnds === 1) {
      score += 1_800;
    } else if (len === 2 && openEnds === 2) {
      score += 2_600;
    } else if (len === 2 && openEnds === 1) {
      score += 350;
    } else if (len === 1 && openEnds === 2) {
      score += 120;
    }
  }

  // 쌍사 / 사삼 / 쌍삼 포크 가중치
  if (fourThreatCount >= 2 || (fourThreatCount >= 1 && openThreeCount >= 1)) {
    score += 900_000;
  } else if (openThreeCount >= 2) {
    score += 350_000;
  }

  return { makesFive, openFourCount, fourThreatCount, openThreeCount, score };
}

function chooseAiMove(
  board: Stone[][],
  aiStone: 1 | 2,
  difficulty: Difficulty,
  forbidDoubleThree: boolean
): [number, number] | null {
  const oppStone: 1 | 2 = aiStone === 1 ? 2 : 1;

  // 보드가 완전히 비어 있으면 천원(중앙)
  let hasStone = false;
  for (let r = 0; r < BOARD_SIZE && !hasStone; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (board[r][c] !== 0) {
        hasStone = true;
        break;
      }
    }
  }
  if (!hasStone) return [7, 7];

  const candidates: [number, number][] = [];
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (board[r][c] !== 0) continue;

      let near = false;
      for (let dr = -2; dr <= 2 && !near; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const nr = r + dr;
          const nc = c + dc;
          if (inBounds(nr, nc) && board[nr][nc] !== 0) {
            near = true;
            break;
          }
        }
      }
      if (!near) continue;

      // 흑 AI일 때 쌍삼 금수 체크 (단, 5목 승리는 허용)
      if (aiStone === 1 && forbidDoubleThree) {
        const test = cloneBoard(board);
        test[r][c] = 1;
        const wins = findWinLine(test, r, c, 1);
        if (!wins && isDoubleThreeMove(board, r, c, 1)) {
          continue;
        }
      }

      candidates.push([r, c]);
    }
  }

  if (candidates.length === 0) {
    for (let r = 0; r < BOARD_SIZE; r++) {
      for (let c = 0; c < BOARD_SIZE; c++) {
        if (board[r][c] === 0) return [r, c];
      }
    }
    return null;
  }

  const scored: { r: number; c: number; total: number }[] = [];

  for (const [r, c] of candidates) {
    const atk = evaluatePatternForStone(board, r, c, aiStone);
    const def = evaluatePatternForStone(board, r, c, oppStone);

    // 즉각 5목 완성 수 (초급은 가끔 놓쳐서 더 쉽게 즐길 수 있도록 조정)
    if (atk.makesFive && (difficulty !== "easy" || Math.random() < 0.6)) {
      return [r, c];
    }

    const centerDist = Math.abs(r - 7) + Math.abs(c - 7);
    const centerBonus = Math.max(0, 14 - centerDist) * 15;

    let total = 0;
    if (difficulty === "easy") {
      // 초급: 매우 가볍고 편하게 이길 수 있는 입문용 난이도
      const cappedAtk = Math.min(atk.score, 6_000) * 0.25;
      const cappedDef = Math.min(def.score, 4_000) * 0.15;
      const noise = Math.random() * 14_000;
      total = cappedAtk + cappedDef + centerBonus + noise;
    } else if (difficulty === "medium") {
      // 중급: 가끔 방어하면서 부담 없이 즐기는 편안한 난이도
      const defFiveBonus = def.makesFive ? (Math.random() < 0.65 ? 180_000 : 12_000) : 0;
      const cappedAtk = Math.min(atk.score, 45_000) * 0.55;
      const cappedDef = Math.min(def.score, 40_000) * 0.45;
      const noise = Math.random() * 10_000;
      total = defFiveBonus + cappedAtk + cappedDef + centerBonus + noise;
    } else {
      // 상급: 적당한 공방을 주고받는 난이도
      if (def.makesFive) total += 15_000_000;
      else if (atk.openFourCount > 0) total += 2_000_000;
      else if (def.openFourCount > 0) total += 900_000;
      else if (atk.fourThreatCount >= 2 || (atk.fourThreatCount >= 1 && atk.openThreeCount >= 1)) {
        total += 400_000;
      }
      total += atk.score * 0.75 + def.score * 0.7 + centerBonus + Math.random() * 3_500;
    }

    scored.push({ r, c, total });
  }

  scored.sort((a, b) => b.total - a.total);
  if (difficulty === "easy") {
    const pool = Math.min(7, scored.length);
    const picked = scored[Math.floor(Math.random() * pool)];
    return [picked.r, picked.c];
  }
  if (difficulty === "medium") {
    const pool = Math.min(3, scored.length);
    const picked = scored[Math.floor(Math.random() * pool)];
    return [picked.r, picked.c];
  }
  if (scored[0].total < 1_000_000) {
    const pool = Math.min(2, scored.length);
    const picked = scored[Math.floor(Math.random() * pool)];
    return [picked.r, picked.c];
  }
  return [scored[0].r, scored[0].c];
}

export default function OmokGame() {
  const [playMode, setPlayMode] = useState<PlayMode>("ai");
  const [difficulty, setDifficulty] = useState<Difficulty>("easy");
  const [humanStone, setHumanStone] = useState<1 | 2>(1);
  const [forbidDoubleThree, setForbidDoubleThree] = useState<boolean>(true);

  const [board, setBoard] = useState<Stone[][]>(createEmptyBoard);
  const [moves, setMoves] = useState<Move[]>([]);
  const [currentTurn, setCurrentTurn] = useState<1 | 2>(1);
  const [winner, setWinner] = useState<0 | 1 | 2 | "draw">(0);
  const [winLine, setWinLine] = useState<[number, number][]>([]);
  const [isAiThinking, setIsAiThinking] = useState<boolean>(false);
  const [noticeText, setNoticeText] = useState<string | null>(null);
  const [hintCell, setHintCell] = useState<[number, number] | null>(null);
  const [record, setRecord] = useState<{ wins: number; losses: number; draws: number }>({
    wins: 0,
    losses: 0,
    draws: 0,
  });

  const aiTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hintTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const aiStone: 1 | 2 = humanStone === 1 ? 2 : 1;

  const clearTimers = () => {
    if (aiTimerRef.current) {
      clearTimeout(aiTimerRef.current);
      aiTimerRef.current = null;
    }
    if (hintTimerRef.current) {
      clearTimeout(hintTimerRef.current);
      hintTimerRef.current = null;
    }
  };

  const resetGame = useCallback(
    (nextMode?: PlayMode, nextHumanStone?: 1 | 2) => {
      clearTimers();
      const activeMode = nextMode ?? playMode;
      const activeHuman = nextHumanStone ?? humanStone;
      const empty = createEmptyBoard();

      setWinner(0);
      setWinLine([]);
      setNoticeText(null);
      setHintCell(null);

      // AI 대전에서 플레이어가 백돌(후공)을 고르면 AI 흑돌이 중앙(천원)에 선공 착수
      if (activeMode === "ai" && activeHuman === 2) {
        empty[7][7] = 1;
        setBoard(empty);
        setMoves([{ r: 7, c: 7, stone: 1 }]);
        setCurrentTurn(2);
      } else {
        setBoard(empty);
        setMoves([]);
        setCurrentTurn(1);
      }
      setIsAiThinking(false);
    },
    [playMode, humanStone]
  );

  useEffect(() => {
    return () => clearTimers();
  }, []);

  const showTempNotice = (msg: string) => {
    setNoticeText(msg);
    setTimeout(() => {
      setNoticeText((prev) => (prev === msg ? null : prev));
    }, 2200);
  };

  const commitStone = useCallback(
    (r: number, c: number, stone: 1 | 2, prevBoard: Stone[][], prevMoves: Move[]) => {
      const nextBoard = cloneBoard(prevBoard);
      nextBoard[r][c] = stone;
      const nextMoves = [...prevMoves, { r, c, stone }];

      setBoard(nextBoard);
      setMoves(nextMoves);
      setHintCell(null);

      const line = findWinLine(nextBoard, r, c, stone);
      if (line) {
        setWinner(stone);
        setWinLine(line);
        if (playMode === "ai") {
          setRecord((prev) => ({
            ...prev,
            wins: stone === humanStone ? prev.wins + 1 : prev.wins,
            losses: stone !== humanStone ? prev.losses + 1 : prev.losses,
          }));
        }
        return true;
      }

      if (nextMoves.length >= BOARD_SIZE * BOARD_SIZE) {
        setWinner("draw");
        if (playMode === "ai") {
          setRecord((prev) => ({ ...prev, draws: prev.draws + 1 }));
        }
        return true;
      }

      setCurrentTurn(stone === 1 ? 2 : 1);
      return false;
    },
    [playMode, humanStone]
  );

  // AI 턴 자동 착수
  useEffect(() => {
    if (playMode !== "ai" || winner !== 0 || currentTurn !== aiStone) {
      return;
    }

    setIsAiThinking(true);
    const delay = difficulty === "hard" ? 360 : 280;

    aiTimerRef.current = setTimeout(() => {
      const chosen = chooseAiMove(board, aiStone, difficulty, forbidDoubleThree);
      if (chosen) {
        commitStone(chosen[0], chosen[1], aiStone, board, moves);
      }
      setIsAiThinking(false);
    }, delay);

    return () => {
      if (aiTimerRef.current) {
        clearTimeout(aiTimerRef.current);
        aiTimerRef.current = null;
      }
    };
  }, [playMode, winner, currentTurn, aiStone, board, moves, difficulty, forbidDoubleThree, commitStone]);

  const handleCellClick = (r: number, c: number) => {
    if (winner !== 0 || isAiThinking) return;
    if (playMode === "ai" && currentTurn !== humanStone) return;
    if (board[r][c] !== 0) return;

    const stone = currentTurn;

    // 5목이 완성되는 수가 아니면 흑돌 쌍삼(3·3) 금수 검사
    if (stone === 1 && forbidDoubleThree) {
      const testBoard = cloneBoard(board);
      testBoard[r][c] = 1;
      const winsImmediately = findWinLine(testBoard, r, c, 1);
      if (!winsImmediately && isDoubleThreeMove(board, r, c, 1)) {
        showTempNotice("⚠️ 흑돌 쌍삼(3·3) 금지 자리입니다! 다른 곳에 두어 보세요.");
        return;
      }
    }

    commitStone(r, c, stone, board, moves);
  };

  const handleUndo = () => {
    if (isAiThinking || moves.length === 0) return;
    // AI가 백돌 후공일 때 첫 1수만 남아 있으면 무를 플레이어 수가 없음
    if (playMode === "ai" && humanStone === 2 && moves.length <= 1 && winner === 0) return;

    clearTimers();
    const stepsToPop = playMode === "ai" ? (winner !== 0 && moves[moves.length - 1].stone === humanStone ? 1 : 2) : 1;
    const cutIndex = Math.max(playMode === "ai" && humanStone === 2 ? 1 : 0, moves.length - stepsToPop);
    const nextMoves = moves.slice(0, cutIndex);

    const rebuilt = createEmptyBoard();
    for (const m of nextMoves) {
      rebuilt[m.r][m.c] = m.stone;
    }

    setBoard(rebuilt);
    setMoves(nextMoves);
    setWinner(0);
    setWinLine([]);
    setHintCell(null);
    setCurrentTurn(
      nextMoves.length === 0 ? 1 : nextMoves[nextMoves.length - 1].stone === 1 ? 2 : 1
    );
  };

  const handleHint = () => {
    if (winner !== 0 || isAiThinking) return;
    const targetStone = playMode === "ai" ? humanStone : currentTurn;
    const best = chooseAiMove(board, targetStone, "hard", forbidDoubleThree);
    if (best) {
      setHintCell(best);
      if (hintTimerRef.current) clearTimeout(hintTimerRef.current);
      hintTimerRef.current = setTimeout(() => setHintCell(null), 1800);
    }
  };

  const lastMove = moves.length > 0 ? moves[moves.length - 1] : null;
  const isHumanWinner = winner !== 0 && winner !== "draw" && (playMode === "pvp" || winner === humanStone);

  const isWinCell = (r: number, c: number) =>
    winLine.some(([wr, wc]) => wr === r && wc === c);

  return (
    <div className="space-y-5 max-w-3xl mx-auto">
      {/* 승리 시 축하 폭죽 (플레이어 승리 / 2인 대전 승리 시) */}
      {isHumanWinner && (
        <FireworksOverlay onRestart={() => resetGame()} />
      )}

      {/* 상단 모드 · 난이도 · 돌 색상 컨트롤 */}
      <div className="bg-[#F7E7EE] p-3.5 sm:p-4 rounded-2xl border border-[#613F75]/20 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* 대전 방식 선택 */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => {
                setPlayMode("ai");
                resetGame("ai", humanStone);
              }}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                playMode === "ai"
                  ? "bg-[#613F75] text-[#E5C3D1] shadow-md"
                  : "bg-[#E5C3D1] text-[#613F75] hover:bg-[#d8abc0]"
              }`}
            >
              🤖 AI와 대결
            </button>
            <button
              type="button"
              onClick={() => {
                setPlayMode("pvp");
                resetGame("pvp", 1);
              }}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                playMode === "pvp"
                  ? "bg-[#613F75] text-[#E5C3D1] shadow-md"
                  : "bg-[#E5C3D1] text-[#613F75] hover:bg-[#d8abc0]"
              }`}
            >
              👥 2인 번갈아 두기
            </button>
          </div>

          {/* 3·3 금수 룰 토글 */}
          <button
            type="button"
            onClick={() => setForbidDoubleThree((prev) => !prev)}
            className={`px-3 py-1.5 rounded-full text-[11px] font-bold transition-all cursor-pointer ${
              forbidDoubleThree
                ? "bg-[#613F75]/15 text-[#613F75] border border-[#613F75]/30"
                : "bg-white/70 text-[#5D3A6C] border border-transparent"
            }`}
            title="한국 표준 오목 규칙: 흑돌은 쌍삼(3·3) 금지"
          >
            {forbidDoubleThree ? "⚖️ 흑 쌍삼 금지 ON" : "✨ 자유 오목 (금수 OFF)"}
          </button>
        </div>

        {/* AI 대전 세부 옵션 (난이도 + 돌 선택) */}
        {playMode === "ai" && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#613F75]/10">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[11px] font-bold text-[#613F75] mr-1">난이도:</span>
              {(["easy", "medium", "hard"] as Difficulty[]).map((level) => (
                <button
                  key={level}
                  type="button"
                  onClick={() => {
                    setDifficulty(level);
                    resetGame("ai", humanStone);
                  }}
                  className={`px-2.5 py-1 rounded-xl text-[11px] font-bold transition-all cursor-pointer ${
                    difficulty === level
                      ? "bg-[#613F75] text-[#E5C3D1] shadow-sm"
                      : "bg-white/70 text-[#613F75] hover:bg-[#E5C3D1]"
                  }`}
                >
                  {level === "easy" && "🌱 초급"}
                  {level === "medium" && "⚡ 중급"}
                  {level === "hard" && "🔥 상급"}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-bold text-[#613F75] mr-1">내 돌:</span>
              <button
                type="button"
                onClick={() => {
                  setHumanStone(1);
                  resetGame("ai", 1);
                }}
                className={`px-2.5 py-1 rounded-xl text-[11px] font-bold transition-all cursor-pointer ${
                  humanStone === 1
                    ? "bg-[#3D234A] text-white shadow-sm"
                    : "bg-white/70 text-[#613F75] hover:bg-[#E5C3D1]"
                }`}
              >
                ⚫ 흑 (선공)
              </button>
              <button
                type="button"
                onClick={() => {
                  setHumanStone(2);
                  resetGame("ai", 2);
                }}
                className={`px-2.5 py-1 rounded-xl text-[11px] font-bold transition-all cursor-pointer ${
                  humanStone === 2
                    ? "bg-[#3D234A] text-white shadow-sm"
                    : "bg-white/70 text-[#613F75] hover:bg-[#E5C3D1]"
                }`}
              >
                ⚪ 백 (후공)
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 상태바 & 조작 버튼 */}
      <div className="bg-[#F7E7EE] p-3.5 rounded-2xl border border-[#613F75]/20 flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-[#613F75]">
        <div className="flex items-center gap-2">
          {winner === 0 ? (
            <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/80 shadow-xs">
              <span>{currentTurn === 1 ? "⚫" : "⚪"}</span>
              <span>
                {isAiThinking
                  ? "🤖 AI가 다음 수를 고민 중..."
                  : playMode === "ai"
                  ? currentTurn === humanStone
                    ? "내 차례입니다"
                    : "AI 차례"
                  : currentTurn === 1
                  ? "흑돌 차례"
                  : "백돌 차례"}
              </span>
            </span>
          ) : (
            <span className="px-3 py-1 rounded-full bg-emerald-500 text-white font-extrabold shadow-sm">
              {winner === "draw"
                ? "🤝 무승부!"
                : winner === 1
                ? "⚫ 흑돌 5목 승리!"
                : "⚪ 백돌 5목 승리!"}
            </span>
          )}
          <span className="text-[11px] text-[#5D3A6C]">총 {moves.length}수</span>
          {playMode === "ai" && (
            <span className="hidden sm:inline text-[11px] text-[#5D3A6C]">
              · 전적 {record.wins}승 {record.losses}패
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleHint}
            disabled={winner !== 0 || isAiThinking}
            className="px-3 py-1.5 rounded-xl text-xs font-bold bg-[#E5C3D1] text-[#613F75] hover:bg-[#d8abc0] disabled:opacity-40 cursor-pointer"
          >
            💡 힌트
          </button>
          <button
            type="button"
            onClick={handleUndo}
            disabled={isAiThinking || moves.length === 0 || (playMode === "ai" && humanStone === 2 && moves.length <= 1 && winner === 0)}
            className="px-3 py-1.5 rounded-xl text-xs font-bold bg-[#E5C3D1] text-[#613F75] hover:bg-[#d8abc0] disabled:opacity-40 cursor-pointer"
          >
            ↩ 무르기
          </button>
          <button
            type="button"
            onClick={() => resetGame()}
            className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-[#613F75] text-[#E5C3D1] hover:opacity-90 shadow-sm cursor-pointer"
          >
            🔄 새 대국
          </button>
        </div>
      </div>

      {/* 금수 알림 메시지 */}
      {noticeText && (
        <div className="p-3 rounded-2xl bg-amber-100 border border-amber-400 text-amber-950 text-xs sm:text-sm font-bold text-center animate-in fade-in duration-200">
          {noticeText}
        </div>
      )}

      {/* 승리 결과 배너 */}
      {winner !== 0 && (
        <div
          className={`p-4 rounded-2xl border-2 text-center shadow-lg animate-in zoom-in-95 duration-300 space-y-2 ${
            isHumanWinner
              ? "bg-emerald-100 border-emerald-500 text-emerald-950"
              : winner === "draw"
              ? "bg-amber-100 border-amber-400 text-amber-950"
              : "bg-rose-100 border-rose-400 text-rose-950"
          }`}
        >
          <p className="text-lg font-black">
            {winner === "draw"
              ? "🤝 팽팽한 승부! 무승부입니다."
              : playMode === "ai"
              ? winner === humanStone
                ? "🎉 축하합니다! AI와의 오목 대결에서 승리하셨습니다!"
                : "🤖 아쉽네요! AI가 먼저 5목을 완성했습니다."
              : winner === 1
              ? "🏆 ⚫ 흑돌이 5목을 완성해 승리했습니다!"
              : "🏆 ⚪ 백돌이 5목을 완성해 승리했습니다!"}
          </p>
          <button
            type="button"
            onClick={() => resetGame()}
            className="px-5 py-2 rounded-full text-xs font-extrabold bg-[#613F75] text-[#E5C3D1] hover:opacity-90 shadow-md cursor-pointer"
          >
            🎉 한 판 더 두기
          </button>
        </div>
      )}

      {/* 15 x 15 전통 나무 오목판 */}
      <div className="relative aspect-square w-full max-w-[500px] mx-auto bg-gradient-to-br from-[#EDCB91] via-[#DFB06E] to-[#CE964D] rounded-2xl p-2 sm:p-4 shadow-2xl border-4 border-[#7C4C21] select-none">
        <div className="relative w-full h-full">
          {/* 가로 · 세로 바둑판 선 (15 x 15 교차점) */}
          {Array.from({ length: BOARD_SIZE }).map((_, i) => {
            const pos = `${((i + 0.5) / BOARD_SIZE) * 100}%`;
            const edgeOffset = `${(0.5 / BOARD_SIZE) * 100}%`;
            return (
              <div key={`lines-${i}`} className="pointer-events-none">
                <div
                  className="absolute bg-[#6D411A]/75 h-px"
                  style={{ top: pos, left: edgeOffset, right: edgeOffset }}
                />
                <div
                  className="absolute bg-[#6D411A]/75 w-px"
                  style={{ left: pos, top: edgeOffset, bottom: edgeOffset }}
                />
              </div>
            );
          })}

          {/* 화점 / 천원점 (5개) */}
          {STAR_POINTS.map(([sr, sc]) => (
            <div
              key={`star-${sr}-${sc}`}
              className="absolute w-2 h-2 rounded-full bg-[#5C3311] pointer-events-none -translate-x-1/2 -translate-y-1/2"
              style={{
                top: `${((sr + 0.5) / BOARD_SIZE) * 100}%`,
                left: `${((sc + 0.5) / BOARD_SIZE) * 100}%`,
              }}
            />
          ))}

          {/* 클릭 가능한 15 x 15 교차점 돌 배치 레이어 */}
          <div
            className="relative z-10 w-full h-full grid"
            style={{
              gridTemplateColumns: `repeat(${BOARD_SIZE}, minmax(0, 1fr))`,
              gridTemplateRows: `repeat(${BOARD_SIZE}, minmax(0, 1fr))`,
            }}
          >
            {board.map((row, r) =>
              row.map((cell, c) => {
                const isLast = lastMove?.r === r && lastMove?.c === c;
                const wonCell = isWinCell(r, c);
                const isHint = hintCell?.[0] === r && hintCell?.[1] === c;
                const canPlace =
                  cell === 0 &&
                  winner === 0 &&
                  !isAiThinking &&
                  (playMode === "pvp" || currentTurn === humanStone);

                return (
                  <button
                    key={`${r}-${c}`}
                    type="button"
                    onClick={() => handleCellClick(r, c)}
                    disabled={!canPlace}
                    aria-label={`${r + 1}행 ${c + 1}열`}
                    className={`group relative w-full h-full flex items-center justify-center ${
                      canPlace ? "cursor-pointer" : "cursor-default"
                    }`}
                  >
                    {/* 호버 시 착수 위치 가이드 */}
                    {canPlace && (
                      <span
                        className={`w-[72%] h-[72%] rounded-full opacity-0 group-hover:opacity-45 transition-opacity ${
                          currentTurn === 1 ? "bg-neutral-900" : "bg-white border border-neutral-400"
                        }`}
                      />
                    )}

                    {/* 추천 수 힌트 깜빡임 */}
                    {isHint && cell === 0 && (
                      <span className="absolute w-[78%] h-[78%] rounded-full border-3 border-emerald-500 bg-emerald-400/35 animate-ping" />
                    )}

                    {/* 착수된 흑돌 / 백돌 */}
                    {cell !== 0 && (
                      <span
                        className={`relative w-[84%] h-[84%] rounded-full transition-transform duration-150 ${
                          cell === 1
                            ? "bg-gradient-to-br from-neutral-600 via-neutral-900 to-black shadow-[1px_2px_4px_rgba(0,0,0,0.6)]"
                            : "bg-gradient-to-br from-white via-[#F6F4EF] to-[#D7D2C8] border border-neutral-400/70 shadow-[1px_2px_4px_rgba(0,0,0,0.35)]"
                        } ${wonCell ? "ring-3 ring-amber-400 scale-105" : ""}`}
                      >
                        {/* 마지막 수 표시 점 */}
                        {isLast && (
                          <span
                            className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-2 h-2 rounded-full ${
                              cell === 1 ? "bg-rose-400" : "bg-rose-500"
                            }`}
                          />
                        )}
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      </div>

      <p className="text-center text-xs text-[#5D3A6C]">
        💡 가로·세로·대각선으로 같은 색 돌 5개를 먼저 연결하면 승리합니다! (초급/중급/상급 AI 및 2인 대전 지원)
      </p>
    </div>
  );
}
