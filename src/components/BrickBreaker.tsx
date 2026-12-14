"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import FireworksOverlay from "@/components/FireworksOverlay";

type GameStatus = "ready" | "playing" | "paused" | "stage_clear" | "won" | "gameover";
type Difficulty = "easy" | "medium" | "hard";
type PowerUpType = "wide" | "multi" | "fire" | "slow" | "life";

interface DifficultyConfig {
  label: string;
  baseSpeed: number;
  paddleWidth: number;
  startLives: number;
}

const DIFFICULTY_CONFIG: Record<Difficulty, DifficultyConfig> = {
  easy: { label: "초급", baseSpeed: 300, paddleWidth: 128, startLives: 4 },
  medium: { label: "중급", baseSpeed: 375, paddleWidth: 106, startLives: 3 },
  hard: { label: "상급", baseSpeed: 455, paddleWidth: 88, startLives: 3 },
};

const LOGICAL_W = 640;
const LOGICAL_H = 480;
const PADDLE_H = 14;
const PADDLE_Y = LOGICAL_H - 34;
const BALL_R = 7.5;
const MAX_LIVES = 5;
const BEST_SCORE_STORAGE_KEY = "coco_gallery_brick_best_score";

interface Brick {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  hp: number;
  maxHp: number;
  color: string;
  glow: string;
  points: number;
}

interface Ball {
  x: number;
  y: number;
  vx: number;
  vy: number;
  trail: Array<{ x: number; y: number }>;
}

interface PowerUp {
  x: number;
  y: number;
  vy: number;
  type: PowerUpType;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
}

interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  alpha: number;
}

interface GameSim {
  status: GameStatus;
  stage: number;
  score: number;
  lives: number;
  combo: number;
  paddleX: number;
  paddleW: number;
  targetSpeed: number;
  wideTimer: number;
  fireTimer: number;
  slowTimer: number;
  bricks: Brick[];
  balls: Ball[];
  powerUps: PowerUp[];
  particles: Particle[];
  floatingTexts: FloatingText[];
  keys: { left: boolean; right: boolean };
}

const ROW_STYLES = [
  { color: "#F43F5E", glow: "rgba(244, 63, 94, 0.45)", points: 30 },
  { color: "#F97316", glow: "rgba(249, 115, 22, 0.45)", points: 25 },
  { color: "#FACC15", glow: "rgba(250, 204, 21, 0.45)", points: 20 },
  { color: "#34D399", glow: "rgba(52, 211, 153, 0.45)", points: 15 },
  { color: "#60A5FA", glow: "rgba(96, 165, 250, 0.45)", points: 10 },
  { color: "#C084FC", glow: "rgba(192, 132, 252, 0.45)", points: 15 },
];

const STAGE_TITLES: Record<number, string> = {
  1: "레인보우 갤러리",
  2: "COCO 다이아 모자이크",
  3: "트윈 타워 성벽",
  4: "네온 프리즘 피날레",
};

const TOTAL_STAGES = 4;

const POWER_UP_META: Record<PowerUpType, { icon: string; label: string; bg: string }> = {
  wide: { icon: "🧲", label: "와이드", bg: "#38BDF8" },
  multi: { icon: "⚡", label: "멀티볼", bg: "#A855F7" },
  fire: { icon: "🔥", label: "파이어", bg: "#F97316" },
  slow: { icon: "🐢", label: "슬로우", bg: "#34D399" },
  life: { icon: "❤️", label: "+1 라이프", bg: "#FB7185" },
};

function buildStageBricks(stage: number): Brick[] {
  const bricks: Brick[] = [];
  const cols = 8;
  const rows = stage === 1 ? 5 : 6;
  const marginX = 28;
  const gap = 8;
  const brickW = (LOGICAL_W - marginX * 2 - gap * (cols - 1)) / cols;
  const brickH = 22;
  const startY = 58;
  let idCounter = 1;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      let include = true;
      let hp = 1;

      if (stage === 2) {
        // 다이아 / 하트 모자이크 패턴
        const isEdgeGap =
          (r === 0 && (c === 0 || c === cols - 1 || c === 3 || c === 4)) ||
          (r === rows - 1 && (c < 2 || c >= cols - 2));
        if (isEdgeGap) include = false;
        if (r === 1 && (c === 2 || c === 5)) hp = 2;
        if (r === 2 && (c === 3 || c === 4)) hp = 2;
      } else if (stage === 3) {
        // 트윈 타워 패턴
        if (c === 3 && r >= 1 && r <= 4 && r % 2 === 1) include = false;
        if (c === 4 && r >= 1 && r <= 4 && r % 2 === 1) include = false;
        if (r === 0) hp = 2;
        if (r === 2 && (c === 1 || c === 6)) hp = 3;
      } else if (stage === 4) {
        // 네온 프리즘 피날레
        if (r === 0 || r === 1) hp = 2;
        if ((r === 2 || r === 3) && (c === 0 || c === cols - 1 || c === 3 || c === 4)) {
          hp = 3;
        }
      }

      if (!include) continue;

      const style = ROW_STYLES[r % ROW_STYLES.length];
      bricks.push({
        id: idCounter++,
        x: marginX + c * (brickW + gap),
        y: startY + r * (brickH + gap),
        w: brickW,
        h: brickH,
        hp,
        maxHp: hp,
        color: style.color,
        glow: style.glow,
        points: style.points * hp,
      });
    }
  }

  return bricks;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number
) {
  const r = Math.min(radius, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export default function BrickBreaker() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const [difficulty, setDifficulty] = useState<Difficulty>("easy");
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [status, setStatus] = useState<GameStatus>("ready");
  const [stage, setStage] = useState<number>(1);
  const [score, setScore] = useState<number>(0);
  const [bestScore, setBestScore] = useState<number>(0);
  const [lives, setLives] = useState<number>(DIFFICULTY_CONFIG.easy.startLives);
  const [combo, setCombo] = useState<number>(0);
  const [remainingBricks, setRemainingBricks] = useState<number>(() => buildStageBricks(1).length);
  const [activeBuffs, setActiveBuffs] = useState<{ wide: boolean; fire: boolean; slow: boolean }>({
    wide: false,
    fire: false,
    slow: false,
  });

  const soundEnabledRef = useRef<boolean>(soundEnabled);
  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  const bestScoreRef = useRef<number>(bestScore);
  useEffect(() => {
    bestScoreRef.current = bestScore;
  }, [bestScore]);

  useEffect(() => {
    Promise.resolve().then(() => {
      try {
        const raw = localStorage.getItem(BEST_SCORE_STORAGE_KEY);
        if (raw) {
          const parsed = Number.parseInt(raw, 10);
          if (Number.isFinite(parsed) && parsed > 0) {
            bestScoreRef.current = parsed;
            setBestScore(parsed);
          }
        }
      } catch {
        // Ignore storage errors
      }
    });
  }, []);

  const simRef = useRef<GameSim>({
    status: "ready",
    stage: 1,
    score: 0,
    lives: DIFFICULTY_CONFIG.easy.startLives,
    combo: 0,
    paddleX: (LOGICAL_W - DIFFICULTY_CONFIG.easy.paddleWidth) / 2,
    paddleW: DIFFICULTY_CONFIG.easy.paddleWidth,
    targetSpeed: DIFFICULTY_CONFIG.easy.baseSpeed,
    wideTimer: 0,
    fireTimer: 0,
    slowTimer: 0,
    bricks: buildStageBricks(1),
    balls: [
      {
        x: LOGICAL_W / 2,
        y: PADDLE_Y - BALL_R - 1,
        vx: 0,
        vy: 0,
        trail: [],
      },
    ],
    powerUps: [],
    particles: [],
    floatingTexts: [],
    keys: { left: false, right: false },
  });

  const playSound = useCallback(
    (kind: "paddle" | "brick" | "powerup" | "clear" | "lose") => {
      if (!soundEnabledRef.current) return;
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;

        if (!audioCtxRef.current) {
          audioCtxRef.current = new AudioCtx();
        }
        const ctx = audioCtxRef.current;
        if (ctx.state === "suspended") {
          ctx.resume().catch(() => {});
        }

        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);

        if (kind === "paddle") {
          osc.type = "triangle";
          osc.frequency.setValueAtTime(340, now);
          osc.frequency.exponentialRampToValueAtTime(480, now + 0.06);
          gain.gain.setValueAtTime(0.08, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
          osc.start(now);
          osc.stop(now + 0.09);
        } else if (kind === "brick") {
          osc.type = "sine";
          osc.frequency.setValueAtTime(560, now);
          osc.frequency.exponentialRampToValueAtTime(840, now + 0.07);
          gain.gain.setValueAtTime(0.07, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
          osc.start(now);
          osc.stop(now + 0.1);
        } else if (kind === "powerup") {
          osc.type = "sine";
          osc.frequency.setValueAtTime(523, now);
          osc.frequency.setValueAtTime(659, now + 0.06);
          osc.frequency.setValueAtTime(784, now + 0.12);
          gain.gain.setValueAtTime(0.08, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
          osc.start(now);
          osc.stop(now + 0.23);
        } else if (kind === "clear") {
          osc.type = "triangle";
          osc.frequency.setValueAtTime(523, now);
          osc.frequency.setValueAtTime(659, now + 0.09);
          osc.frequency.setValueAtTime(784, now + 0.18);
          osc.frequency.setValueAtTime(1046, now + 0.27);
          gain.gain.setValueAtTime(0.1, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
          osc.start(now);
          osc.stop(now + 0.5);
        } else {
          osc.type = "sawtooth";
          osc.frequency.setValueAtTime(240, now);
          osc.frequency.exponentialRampToValueAtTime(95, now + 0.25);
          gain.gain.setValueAtTime(0.07, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
          osc.start(now);
          osc.stop(now + 0.3);
        }
      } catch {
        // Ignore audio errors
      }
    },
    []
  );

  useEffect(() => {
    return () => {
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
    };
  }, []);

  const syncHudFromSim = useCallback(() => {
    const sim = simRef.current;
    setStatus(sim.status);
    setStage(sim.stage);
    setScore(sim.score);
    setLives(sim.lives);
    setCombo(sim.combo);
    setRemainingBricks(sim.bricks.length);
    setActiveBuffs({
      wide: sim.wideTimer > 0,
      fire: sim.fireTimer > 0,
      slow: sim.slowTimer > 0,
    });

    if (sim.score > bestScoreRef.current) {
      bestScoreRef.current = sim.score;
      setBestScore(sim.score);
      try {
        localStorage.setItem(BEST_SCORE_STORAGE_KEY, String(sim.score));
      } catch {
        // Ignore storage errors
      }
    }
  }, []);

  const resetBallOnPaddle = useCallback((sim: GameSim) => {
    sim.balls = [
      {
        x: sim.paddleX + sim.paddleW / 2,
        y: PADDLE_Y - BALL_R - 1,
        vx: 0,
        vy: 0,
        trail: [],
      },
    ];
    sim.powerUps = [];
    sim.wideTimer = 0;
    sim.fireTimer = 0;
    sim.slowTimer = 0;
  }, []);

  const startStage = useCallback(
    (nextStage: number, nextDiff: Difficulty = difficulty, preserveScore = false) => {
      const cfg = DIFFICULTY_CONFIG[nextDiff];
      const sim = simRef.current;
      const stageSpeedBoost = 1 + (nextStage - 1) * 0.07;

      sim.status = "ready";
      sim.stage = nextStage;
      sim.score = preserveScore ? sim.score : 0;
      sim.lives = preserveScore ? Math.min(MAX_LIVES, sim.lives + 1) : cfg.startLives;
      sim.combo = 0;
      sim.paddleW = cfg.paddleWidth;
      sim.paddleX = (LOGICAL_W - cfg.paddleWidth) / 2;
      sim.targetSpeed = cfg.baseSpeed * stageSpeedBoost;
      sim.bricks = buildStageBricks(nextStage);
      sim.particles = [];
      sim.floatingTexts = [];
      resetBallOnPaddle(sim);
      syncHudFromSim();
    },
    [difficulty, resetBallOnPaddle, syncHudFromSim]
  );

  const launchBall = useCallback(() => {
    const sim = simRef.current;
    if (sim.status === "ready") {
      const angle = (Math.random() * 0.5 - 0.25) * Math.PI * 0.45; // 살짝 비스듬하게 위로 발사
      const speed = sim.targetSpeed * (sim.slowTimer > 0 ? 0.72 : 1);
      sim.balls = [
        {
          x: sim.paddleX + sim.paddleW / 2,
          y: PADDLE_Y - BALL_R - 2,
          vx: Math.sin(angle) * speed,
          vy: -Math.cos(angle) * speed,
          trail: [],
        },
      ];
      sim.status = "playing";
      playSound("paddle");
      syncHudFromSim();
    } else if (sim.status === "paused") {
      sim.status = "playing";
      syncHudFromSim();
    } else if (sim.status === "stage_clear") {
      startStage(sim.stage + 1, difficulty, true);
    } else if (sim.status === "won" || sim.status === "gameover") {
      startStage(1, difficulty, false);
    }
  }, [difficulty, playSound, startStage, syncHudFromSim]);

  const togglePause = useCallback(() => {
    const sim = simRef.current;
    if (sim.status === "playing") {
      sim.status = "paused";
      syncHudFromSim();
    } else if (sim.status === "paused") {
      sim.status = "playing";
      syncHudFromSim();
    }
  }, [syncHudFromSim]);

  const handleDifficultySelect = (newDiff: Difficulty) => {
    setDifficulty(newDiff);
    startStage(1, newDiff, false);
  };

  // 키보드 컨트롤 (좌우 이동, 스페이스 발사/일시정지)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
        simRef.current.keys.left = true;
      } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
        simRef.current.keys.right = true;
      } else if (e.key === " " || e.key === "Enter") {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === "INPUT" || tag === "TEXTAREA" || tag === "BUTTON") return;
        e.preventDefault();
        launchBall();
      } else if (e.key === "p" || e.key === "P") {
        togglePause();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
        simRef.current.keys.left = false;
      } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
        simRef.current.keys.right = false;
      }
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [launchBall, togglePause]);

  // 메인 60fps 게임 루프 & 캔버스 렌더링
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId = 0;
    let lastTime = performance.now();
    let hudTick = 0;

    const spawnParticles = (x: number, y: number, color: string, count: number) => {
      const sim = simRef.current;
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 50 + Math.random() * 140;
        sim.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: 2.5 + Math.random() * 3.5,
          color,
          alpha: 1,
        });
      }
    };

    const maybeDropPowerUp = (brick: Brick) => {
      const sim = simRef.current;
      if (sim.powerUps.length >= 3) return;
      if (Math.random() > 0.24) return;

      const roll = Math.random();
      let type: PowerUpType = "wide";
      if (roll < 0.28) type = "wide";
      else if (roll < 0.54) type = "multi";
      else if (roll < 0.74) type = "fire";
      else if (roll < 0.9) type = "slow";
      else type = "life";

      sim.powerUps.push({
        x: brick.x + brick.w / 2,
        y: brick.y + brick.h / 2,
        vy: 135,
        type,
      });
    };

    const applyPowerUp = (type: PowerUpType, x: number, y: number) => {
      const sim = simRef.current;
      const meta = POWER_UP_META[type];
      sim.floatingTexts.push({
        x,
        y: y - 10,
        text: `${meta.icon} ${meta.label}!`,
        color: "#FDE68A",
        alpha: 1,
      });

      if (type === "wide") {
        sim.wideTimer = 10;
      } else if (type === "fire") {
        sim.fireTimer = 7;
      } else if (type === "slow") {
        sim.slowTimer = 8;
        for (const ball of sim.balls) {
          const mag = Math.hypot(ball.vx, ball.vy) || 1;
          const slowed = sim.targetSpeed * 0.72;
          ball.vx = (ball.vx / mag) * slowed;
          ball.vy = (ball.vy / mag) * slowed;
        }
      } else if (type === "life") {
        sim.lives = Math.min(MAX_LIVES, sim.lives + 1);
      } else if (type === "multi") {
        const source = sim.balls[0];
        if (source && sim.balls.length < 5) {
          const speed = sim.targetSpeed * (sim.slowTimer > 0 ? 0.72 : 1);
          const extraAngles = [-0.42, 0.42];
          for (const offset of extraAngles) {
            if (sim.balls.length >= 5) break;
            const baseAngle = Math.atan2(source.vx, -source.vy);
            const nextAngle = baseAngle + offset;
            sim.balls.push({
              x: source.x,
              y: source.y,
              vx: Math.sin(nextAngle) * speed,
              vy: -Math.cos(nextAngle) * speed,
              trail: [],
            });
          }
        }
      }
      playSound("powerup");
      syncHudFromSim();
    };

    const stepPhysics = (dt: number) => {
      const sim = simRef.current;
      const basePaddleW = DIFFICULTY_CONFIG[difficulty].paddleWidth;
      const prevBuffs =
        (sim.wideTimer > 0 ? 1 : 0) + (sim.fireTimer > 0 ? 2 : 0) + (sim.slowTimer > 0 ? 4 : 0);

      // 타이머 업데이트
      if (sim.wideTimer > 0) sim.wideTimer = Math.max(0, sim.wideTimer - dt);
      if (sim.fireTimer > 0) sim.fireTimer = Math.max(0, sim.fireTimer - dt);
      if (sim.slowTimer > 0) {
        sim.slowTimer = Math.max(0, sim.slowTimer - dt);
        if (sim.slowTimer === 0) {
          for (const ball of sim.balls) {
            const mag = Math.hypot(ball.vx, ball.vy) || 1;
            ball.vx = (ball.vx / mag) * sim.targetSpeed;
            ball.vy = (ball.vy / mag) * sim.targetSpeed;
          }
        }
      }

      const desiredPaddleW = sim.wideTimer > 0 ? Math.min(185, basePaddleW * 1.48) : basePaddleW;
      if (Math.abs(sim.paddleW - desiredPaddleW) > 0.5) {
        const center = sim.paddleX + sim.paddleW / 2;
        sim.paddleW = desiredPaddleW;
        sim.paddleX = Math.max(6, Math.min(LOGICAL_W - sim.paddleW - 6, center - sim.paddleW / 2));
      }

      const nextBuffs =
        (sim.wideTimer > 0 ? 1 : 0) + (sim.fireTimer > 0 ? 2 : 0) + (sim.slowTimer > 0 ? 4 : 0);
      if (nextBuffs !== prevBuffs) {
        syncHudFromSim();
      }

      // 패들 키보드 이동 (ready 또는 playing 상태일 때 이동 가능)
      if (sim.status === "ready" || sim.status === "playing") {
        const paddleMoveSpeed = 470;
        if (sim.keys.left) sim.paddleX -= paddleMoveSpeed * dt;
        if (sim.keys.right) sim.paddleX += paddleMoveSpeed * dt;
        sim.paddleX = Math.max(6, Math.min(LOGICAL_W - sim.paddleW - 6, sim.paddleX));

        if (sim.status === "ready" && sim.balls[0]) {
          sim.balls[0].x = sim.paddleX + sim.paddleW / 2;
          sim.balls[0].y = PADDLE_Y - BALL_R - 1;
        }
      }

      // 파티클 & 플로팅 텍스트
      for (let i = sim.particles.length - 1; i >= 0; i--) {
        const p = sim.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 260 * dt;
        p.alpha -= 1.8 * dt;
        if (p.alpha <= 0) sim.particles.splice(i, 1);
      }
      for (let i = sim.floatingTexts.length - 1; i >= 0; i--) {
        const ft = sim.floatingTexts[i];
        ft.y -= 34 * dt;
        ft.alpha -= 1.15 * dt;
        if (ft.alpha <= 0) sim.floatingTexts.splice(i, 1);
      }

      if (sim.status !== "playing") return;

      // 파워업 캡슐 낙하
      for (let i = sim.powerUps.length - 1; i >= 0; i--) {
        const cap = sim.powerUps[i];
        cap.y += cap.vy * dt;

        const caught =
          cap.x >= sim.paddleX - 14 &&
          cap.x <= sim.paddleX + sim.paddleW + 14 &&
          cap.y + 10 >= PADDLE_Y &&
          cap.y - 10 <= PADDLE_Y + PADDLE_H;

        if (caught) {
          applyPowerUp(cap.type, cap.x, PADDLE_Y);
          sim.powerUps.splice(i, 1);
          continue;
        }
        if (cap.y > LOGICAL_H + 20) {
          sim.powerUps.splice(i, 1);
        }
      }

      let hudDirty = false;
      const aliveBalls: Ball[] = [];

      for (const ball of sim.balls) {
        ball.trail.push({ x: ball.x, y: ball.y });
        if (ball.trail.length > 7) ball.trail.shift();

        ball.x += ball.vx * dt;
        ball.y += ball.vy * dt;

        // 좌우 벽 반사
        if (ball.x - BALL_R <= 0) {
          ball.x = BALL_R;
          ball.vx = Math.abs(ball.vx);
        } else if (ball.x + BALL_R >= LOGICAL_W) {
          ball.x = LOGICAL_W - BALL_R;
          ball.vx = -Math.abs(ball.vx);
        }

        // 상단 벽 반사
        if (ball.y - BALL_R <= 0) {
          ball.y = BALL_R;
          ball.vy = Math.abs(ball.vy);
        }

        // 패들 충돌
        if (
          ball.vy > 0 &&
          ball.y + BALL_R >= PADDLE_Y &&
          ball.y - BALL_R <= PADDLE_Y + PADDLE_H &&
          ball.x + BALL_R >= sim.paddleX &&
          ball.x - BALL_R <= sim.paddleX + sim.paddleW
        ) {
          const hitRel = Math.max(
            -0.92,
            Math.min(0.92, (ball.x - (sim.paddleX + sim.paddleW / 2)) / (sim.paddleW / 2))
          );
          const bounceAngle = hitRel * (Math.PI * 0.36); // 최대 약 65도
          const speed = sim.targetSpeed * (sim.slowTimer > 0 ? 0.72 : 1);
          ball.vx = Math.sin(bounceAngle) * speed;
          ball.vy = -Math.cos(bounceAngle) * speed;
          ball.y = PADDLE_Y - BALL_R - 0.5;
          sim.combo = 0;
          hudDirty = true;
          playSound("paddle");
        }

        // 벽돌 충돌 체크
        for (let bIdx = sim.bricks.length - 1; bIdx >= 0; bIdx--) {
          const brick = sim.bricks[bIdx];
          const closestX = Math.max(brick.x, Math.min(ball.x, brick.x + brick.w));
          const closestY = Math.max(brick.y, Math.min(ball.y, brick.y + brick.h));
          const dx = ball.x - closestX;
          const dy = ball.y - closestY;

          if (dx * dx + dy * dy <= BALL_R * BALL_R) {
            if (sim.fireTimer <= 0) {
              const overlapLeft = ball.x + BALL_R - brick.x;
              const overlapRight = brick.x + brick.w - (ball.x - BALL_R);
              const overlapTop = ball.y + BALL_R - brick.y;
              const overlapBottom = brick.y + brick.h - (ball.y - BALL_R);
              const minOverlapX = Math.min(overlapLeft, overlapRight);
              const minOverlapY = Math.min(overlapTop, overlapBottom);

              if (minOverlapX < minOverlapY) {
                ball.vx = -ball.vx;
                ball.x += overlapLeft < overlapRight ? -minOverlapX : minOverlapX;
              } else {
                ball.vy = -ball.vy;
                ball.y += overlapTop < overlapBottom ? -minOverlapY : minOverlapY;
              }

              // 수평 무한 루프 방지
              const speed = Math.hypot(ball.vx, ball.vy) || sim.targetSpeed;
              if (Math.abs(ball.vy) < speed * 0.24) {
                const signY = ball.vy >= 0 ? 1 : -1;
                const signX = ball.vx >= 0 ? 1 : -1;
                ball.vy = signY * speed * 0.24;
                ball.vx = signX * Math.sqrt(Math.max(0, speed * speed - ball.vy * ball.vy));
              }
            }

            brick.hp -= sim.fireTimer > 0 ? brick.hp : 1;
            sim.combo += 1;
            const comboBonus = Math.min(30, (sim.combo - 1) * 5);
            const gained = brick.points + comboBonus;
            sim.score += gained;
            hudDirty = true;

            if (brick.hp <= 0) {
              spawnParticles(brick.x + brick.w / 2, brick.y + brick.h / 2, brick.color, 10);
              sim.floatingTexts.push({
                x: brick.x + brick.w / 2,
                y: brick.y + brick.h / 2,
                text: sim.combo >= 4 ? `+${gained} 🔥x${sim.combo}` : `+${gained}`,
                color: "#FFFFFF",
                alpha: 1,
              });
              maybeDropPowerUp(brick);
              sim.bricks.splice(bIdx, 1);
            } else {
              spawnParticles(closestX, closestY, "#FFFFFF", 4);
            }

            playSound("brick");
            if (sim.fireTimer <= 0) break;
          }
        }

        if (ball.y - BALL_R <= LOGICAL_H + 12) {
          aliveBalls.push(ball);
        }
      }

      sim.balls = aliveBalls;

      // 스테이지 클리어 확인
      if (sim.bricks.length === 0) {
        if (sim.stage >= TOTAL_STAGES) {
          sim.status = "won";
        } else {
          sim.status = "stage_clear";
        }
        playSound("clear");
        syncHudFromSim();
        return;
      }

      // 공 모두 놓쳤을 때 라이프 차감
      if (sim.balls.length === 0) {
        sim.lives -= 1;
        sim.combo = 0;
        playSound("lose");
        if (sim.lives <= 0) {
          sim.status = "gameover";
        } else {
          sim.status = "ready";
          resetBallOnPaddle(sim);
        }
        syncHudFromSim();
        return;
      }

      hudTick += dt;
      if (hudDirty || hudTick >= 0.2) {
        hudTick = 0;
        syncHudFromSim();
      }
    };

    const renderScene = () => {
      const sim = simRef.current;
      const dpr = window.devicePixelRatio || 1;
      const targetW = Math.round(LOGICAL_W * dpr);
      const targetH = Math.round(LOGICAL_H * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // 딥 퍼플 나이트 배경 그라데이션
      const bgGrad = ctx.createLinearGradient(0, 0, 0, LOGICAL_H);
      bgGrad.addColorStop(0, "#241330");
      bgGrad.addColorStop(0.55, "#341C44");
      bgGrad.addColorStop(1, "#452658");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      // 은은한 도트 그리드 장식
      ctx.fillStyle = "rgba(229, 195, 209, 0.06)";
      for (let gx = 20; gx < LOGICAL_W; gx += 32) {
        for (let gy = 20; gy < LOGICAL_H; gy += 32) {
          ctx.fillRect(gx, gy, 1.5, 1.5);
        }
      }

      // 상단 캔버스 내 미니 상태 표시 (스테이지명 & 콤보)
      ctx.fillStyle = "rgba(247, 231, 238, 0.72)";
      ctx.font = "700 11px sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(
        `STAGE ${sim.stage}/${TOTAL_STAGES} · ${STAGE_TITLES[sim.stage] || "갤러리 스테이지"}`,
        16,
        24
      );
      if (sim.combo >= 2) {
        ctx.fillStyle = "#FDE047";
        ctx.textAlign = "right";
        ctx.fillText(`🔥 ${sim.combo} COMBO!`, LOGICAL_W - 16, 24);
      }

      // 벽돌 그리기
      for (const brick of sim.bricks) {
        ctx.save();
        ctx.shadowColor = brick.glow;
        ctx.shadowBlur = 8;
        ctx.fillStyle = brick.color;
        drawRoundedRect(ctx, brick.x, brick.y, brick.w, brick.h, 6);
        ctx.fill();
        ctx.restore();

        // 상단 광택 하이라이트
        ctx.fillStyle = "rgba(255, 255, 255, 0.28)";
        drawRoundedRect(ctx, brick.x + 2, brick.y + 2, brick.w - 4, 5, 3);
        ctx.fill();

        // 내구도(2~3HP) 테두리 및 남은 체력 표시
        if (brick.maxHp > 1) {
          ctx.strokeStyle =
            brick.hp === 1 ? "rgba(255,255,255,0.45)" : "rgba(255,255,255,0.88)";
          ctx.lineWidth = brick.hp >= 2 ? 2 : 1;
          drawRoundedRect(ctx, brick.x + 1, brick.y + 1, brick.w - 2, brick.h - 2, 5);
          ctx.stroke();

          if (brick.hp > 1) {
            ctx.fillStyle = "rgba(255,255,255,0.92)";
            ctx.font = "800 10px sans-serif";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(String(brick.hp), brick.x + brick.w / 2, brick.y + brick.h / 2 + 0.5);
          } else {
            // 금간 표현
            ctx.strokeStyle = "rgba(36, 19, 48, 0.55)";
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(brick.x + brick.w * 0.3, brick.y + 3);
            ctx.lineTo(brick.x + brick.w * 0.45, brick.y + brick.h * 0.55);
            ctx.lineTo(brick.x + brick.w * 0.62, brick.y + brick.h - 3);
            ctx.stroke();
          }
        }
      }

      // 떨어지는 파워업 캡슐
      for (const cap of sim.powerUps) {
        const meta = POWER_UP_META[cap.type];
        ctx.save();
        ctx.fillStyle = meta.bg;
        ctx.shadowColor = "rgba(0,0,0,0.35)";
        ctx.shadowBlur = 6;
        drawRoundedRect(ctx, cap.x - 16, cap.y - 10, 32, 20, 10);
        ctx.fill();
        ctx.strokeStyle = "rgba(255,255,255,0.85)";
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.restore();

        ctx.font = "12px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(meta.icon, cap.x, cap.y + 1);
      }

      // 파티클
      for (const p of sim.particles) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 패들
      ctx.save();
      const paddleGrad = ctx.createLinearGradient(
        sim.paddleX,
        PADDLE_Y,
        sim.paddleX + sim.paddleW,
        PADDLE_Y
      );
      if (sim.wideTimer > 0) {
        paddleGrad.addColorStop(0, "#7DD3FC");
        paddleGrad.addColorStop(0.5, "#F0F9FF");
        paddleGrad.addColorStop(1, "#38BDF8");
      } else {
        paddleGrad.addColorStop(0, "#E5C3D1");
        paddleGrad.addColorStop(0.5, "#FFF5F8");
        paddleGrad.addColorStop(1, "#D49EB7");
      }
      ctx.shadowColor = sim.wideTimer > 0 ? "rgba(56, 189, 248, 0.55)" : "rgba(229, 195, 209, 0.45)";
      ctx.shadowBlur = 12;
      ctx.fillStyle = paddleGrad;
      drawRoundedRect(ctx, sim.paddleX, PADDLE_Y, sim.paddleW, PADDLE_H, 7);
      ctx.fill();
      ctx.restore();

      // 공 & 잔상
      for (const ball of sim.balls) {
        const isFire = sim.fireTimer > 0;
        for (let t = 0; t < ball.trail.length; t++) {
          const pt = ball.trail[t];
          const ratio = (t + 1) / ball.trail.length;
          ctx.save();
          ctx.globalAlpha = ratio * 0.35;
          ctx.fillStyle = isFire ? "#FB923C" : "#F3DEE7";
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, BALL_R * ratio * 0.9, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        ctx.save();
        ctx.shadowColor = isFire ? "rgba(249, 115, 22, 0.9)" : "rgba(255, 255, 255, 0.85)";
        ctx.shadowBlur = isFire ? 16 : 10;
        const ballGrad = ctx.createRadialGradient(
          ball.x - 2,
          ball.y - 2,
          1,
          ball.x,
          ball.y,
          BALL_R
        );
        if (isFire) {
          ballGrad.addColorStop(0, "#FEF08A");
          ballGrad.addColorStop(0.55, "#F97316");
          ballGrad.addColorStop(1, "#DC2626");
        } else {
          ballGrad.addColorStop(0, "#FFFFFF");
          ballGrad.addColorStop(0.7, "#F7E7EE");
          ballGrad.addColorStop(1, "#C084FC");
        }
        ctx.fillStyle = ballGrad;
        ctx.beginPath();
        ctx.arc(ball.x, ball.y, BALL_R, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 플로팅 점수 텍스트
      for (const ft of sim.floatingTexts) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, ft.alpha);
        ctx.fillStyle = ft.color;
        ctx.font = "800 12px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(ft.text, ft.x, ft.y);
        ctx.restore();
      }

      // Ready 상태 점선 발사 가이드
      if (sim.status === "ready" && sim.balls[0]) {
        const b = sim.balls[0];
        ctx.save();
        ctx.strokeStyle = "rgba(229, 195, 209, 0.55)";
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(b.x, b.y - 10);
        ctx.lineTo(b.x, b.y - 54);
        ctx.stroke();
        ctx.restore();
      }
    };

    const frame = (now: number) => {
      const dt = Math.min(0.033, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      stepPhysics(dt);
      renderScene();
      animId = requestAnimationFrame(frame);
    };

    animId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(animId);
  }, [difficulty, playSound, resetBallOnPaddle, syncHudFromSim]);

  const updatePaddleFromClientX = (clientX: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0) return;

    const sim = simRef.current;
    if (sim.status !== "ready" && sim.status !== "playing") return;

    const localX = ((clientX - rect.left) / rect.width) * LOGICAL_W;
    sim.paddleX = Math.max(
      6,
      Math.min(LOGICAL_W - sim.paddleW - 6, localX - sim.paddleW / 2)
    );
    if (sim.status === "ready" && sim.balls[0]) {
      sim.balls[0].x = sim.paddleX + sim.paddleW / 2;
    }
  };

  return (
    <div className="space-y-4 max-w-3xl mx-auto">
      {/* 올클리어 시: 어두운 밤하늘 배경(z-40) -> 선명한 폭죽(z-50) -> 축하 카드(z-55) */}
      {status === "won" && (
        <>
          <div className="fixed inset-0 z-40 bg-[#140A20]/75 backdrop-blur-xs animate-in fade-in duration-300" />
          <FireworksOverlay zIndexClass="z-50" onRestart={() => startStage(1, difficulty, false)} />
          <div className="fixed inset-0 z-[55] flex items-center justify-center p-4 pointer-events-none">
            <div className="pointer-events-auto bg-white/95 backdrop-blur-xl rounded-3xl p-6 max-w-sm w-full shadow-[0_24px_64px_rgba(16,6,28,0.5)] border border-white/80 ring-1 ring-[#613F75]/15 space-y-3 text-center animate-in zoom-in-95 duration-200">
              <div className="text-4xl">🏆</div>
              <h3 className="text-xl font-black text-[#613F75]">모든 스테이지 완주!</h3>
              <p className="text-xs sm:text-sm text-[#4E2B5C]">
                환상적인 컨트롤로 COCO 벽돌깨기 4스테이지를 모두 정복했습니다!
              </p>
              <div className="bg-[#F7E7EE] rounded-2xl py-2.5 px-4 flex justify-around text-xs font-bold text-[#613F75]">
                <div>
                  <span className="block text-[10px] opacity-75">획득 점수</span>
                  <span className="text-base font-black text-[#3D234A]">
                    {score.toLocaleString()}
                  </span>
                </div>
                <div>
                  <span className="block text-[10px] opacity-75">최고 기록</span>
                  <span className="text-base font-black text-[#613F75]">
                    {bestScore.toLocaleString()}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => startStage(1, difficulty, false)}
                className="w-full py-2.5 rounded-full bg-[#613F75] text-[#E5C3D1] text-sm font-extrabold shadow-md hover:opacity-95 cursor-pointer"
              >
                🎉 처음부터 다시 도전하기
              </button>
            </div>
          </div>
        </>
      )}

      {/* 상단 상태 & 난이도 컨트롤 바 */}
      <div className="bg-[#F7E7EE] p-3.5 sm:p-4 rounded-2xl border border-[#613F75]/20 space-y-3 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 text-xs font-extrabold">
            <span className="px-2.5 py-1 rounded-full bg-[#613F75] text-[#E5C3D1]">
              스테이지 {stage}/{TOTAL_STAGES}
            </span>
            <span className="px-2.5 py-1 rounded-full bg-white text-[#3D234A] border border-[#613F75]/15">
              점수 {score.toLocaleString()}
            </span>
            <span className="px-2.5 py-1 rounded-full bg-white text-[#613F75] border border-[#613F75]/15">
              최고 {bestScore.toLocaleString()}
            </span>
            <span className="px-2 py-1 rounded-full bg-white text-rose-500 border border-[#613F75]/15">
              {"❤️".repeat(Math.max(0, lives)) || "💔"}
            </span>
            <span className="text-[11px] font-bold text-[#5D3A6C]">
              남은 벽돌 {remainingBricks}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(["easy", "medium", "hard"] as Difficulty[]).map((level) => {
              const isCur = difficulty === level;
              return (
                <button
                  key={level}
                  type="button"
                  onClick={() => handleDifficultySelect(level)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer transition-all ${
                    isCur
                      ? "bg-[#613F75] text-[#E5C3D1] shadow-xs"
                      : "bg-[#E5C3D1]/70 text-[#613F75] hover:bg-[#E5C3D1]"
                  }`}
                >
                  {DIFFICULTY_CONFIG[level].label}
                </button>
              );
            })}

            {(status === "playing" || status === "paused") && (
              <button
                type="button"
                onClick={togglePause}
                className="px-3 py-1 rounded-full text-[11px] font-bold bg-white text-[#613F75] border border-[#613F75]/20 hover:bg-[#E5C3D1]/40 cursor-pointer"
              >
                {status === "paused" ? "▶ 계속" : "⏸ 일시정지"}
              </button>
            )}

            <button
              type="button"
              onClick={() => setSoundEnabled((prev) => !prev)}
              aria-label={soundEnabled ? "효과음 끄기" : "효과음 켜기"}
              className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-white text-[#613F75] border border-[#613F75]/20 hover:bg-[#E5C3D1]/40 cursor-pointer"
            >
              {soundEnabled ? "🔊" : "🔇"}
            </button>

            <button
              type="button"
              onClick={() => startStage(1, difficulty, false)}
              className="px-3 py-1 rounded-full text-[11px] font-bold bg-[#613F75] text-[#E5C3D1] hover:opacity-90 cursor-pointer"
            >
              새 게임
            </button>
          </div>
        </div>

        {/* 활성화된 파워업 & 콤보 알림 바 */}
        {(activeBuffs.wide || activeBuffs.fire || activeBuffs.slow || combo >= 3) && (
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
            {activeBuffs.wide && (
              <span className="px-2.5 py-0.5 rounded-full bg-sky-100 text-sky-800 border border-sky-300">
                🧲 와이드 패들 적용 중
              </span>
            )}
            {activeBuffs.fire && (
              <span className="px-2.5 py-0.5 rounded-full bg-orange-100 text-orange-800 border border-orange-300">
                🔥 파이어볼 관통 중
              </span>
            )}
            {activeBuffs.slow && (
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300">
                🐢 슬로우 모션
              </span>
            )}
            {combo >= 3 && (
              <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-300">
                ✨ {combo} 연속 콤보 보너스!
              </span>
            )}
          </div>
        )}
      </div>

      {/* 게임 캔버스 보드 */}
      <div className="relative w-full max-w-[600px] mx-auto rounded-3xl overflow-hidden shadow-2xl border-4 border-[#613F75]/40 bg-[#241330] select-none touch-none">
        <canvas
          ref={canvasRef}
          onMouseMove={(e) => updatePaddleFromClientX(e.clientX)}
          onTouchStart={(e) => {
            if (e.touches[0]) updatePaddleFromClientX(e.touches[0].clientX);
          }}
          onTouchMove={(e) => {
            if (e.touches[0]) updatePaddleFromClientX(e.touches[0].clientX);
          }}
          onClick={() => {
            if (simRef.current.status === "ready") launchBall();
          }}
          className="w-full h-auto block aspect-[4/3] cursor-pointer"
        />

        {/* Ready 발사 안내 오버레이 */}
        {status === "ready" && (
          <div className="pointer-events-none absolute inset-x-0 bottom-16 flex flex-col items-center gap-1.5">
            <span className="px-4 py-1.5 rounded-full bg-black/55 backdrop-blur-xs text-[#F7E7EE] text-xs sm:text-sm font-extrabold shadow-lg border border-white/15">
              클릭 또는 Space 키를 눌러 공을 발사하세요 🚀
            </span>
          </div>
        )}

        {/* 일시정지 오버레이 */}
        {status === "paused" && (
          <div className="absolute inset-0 bg-black/55 backdrop-blur-xs flex flex-col items-center justify-center gap-3 p-4 text-center">
            <p className="text-xl font-black text-white">⏸ 일시정지</p>
            <button
              type="button"
              onClick={togglePause}
              className="px-6 py-2.5 rounded-full bg-[#E5C3D1] text-[#3D234A] text-sm font-extrabold shadow-lg hover:bg-white cursor-pointer"
            >
              ▶ 계속 플레이하기
            </button>
          </div>
        )}

        {/* 스테이지 클리어 / 게임 오버 오버레이 */}
        {(status === "stage_clear" || status === "gameover") && (
          <div className="absolute inset-0 z-20 bg-black/70 backdrop-blur-xs flex flex-col items-center justify-center p-4 sm:p-5 text-center">
            <div className="bg-[#FFF9FB] rounded-3xl p-5 sm:p-6 max-w-xs sm:max-w-sm w-full shadow-2xl border-2 border-[#E5C3D1] space-y-3 animate-in zoom-in-95 duration-200">
              <div className="text-3xl sm:text-4xl">
                {status === "stage_clear" ? "✨" : "💫"}
              </div>
              <h3 className="text-lg sm:text-xl font-black text-[#613F75]">
                {status === "stage_clear" ? `Stage ${stage} 클리어!` : "게임 오버"}
              </h3>
              <p className="text-xs sm:text-sm text-[#4E2B5C]">
                {status === "stage_clear"
                  ? "보너스 라이프 +1 획득! 다음 스테이지에 도전해 보세요."
                  : "아쉽게 모든 라이프를 사용했어요. 다시 도전해 보세요!"}
              </p>
              <div className="bg-[#F7E7EE] rounded-2xl py-2.5 px-4 flex justify-around text-xs font-bold text-[#613F75]">
                <div>
                  <span className="block text-[10px] opacity-75">획득 점수</span>
                  <span className="text-base font-black text-[#3D234A]">
                    {score.toLocaleString()}
                  </span>
                </div>
                <div>
                  <span className="block text-[10px] opacity-75">최고 기록</span>
                  <span className="text-base font-black text-[#613F75]">
                    {bestScore.toLocaleString()}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (status === "stage_clear") {
                    startStage(stage + 1, difficulty, true);
                  } else {
                    startStage(1, difficulty, false);
                  }
                }}
                className="w-full py-2.5 rounded-full bg-[#613F75] text-[#E5C3D1] text-sm font-extrabold shadow-md hover:opacity-95 cursor-pointer"
              >
                {status === "stage_clear"
                  ? `Stage ${stage + 1} 시작하기 →`
                  : "🎉 다시 도전하기"}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 모바일·터치용 간편 패들 조작 버튼 */}
      <div className="flex sm:hidden items-center justify-center gap-2 max-w-[340px] mx-auto">
        <button
          type="button"
          onTouchStart={() => {
            simRef.current.keys.left = true;
          }}
          onTouchEnd={() => {
            simRef.current.keys.left = false;
          }}
          onMouseDown={() => {
            simRef.current.keys.left = true;
          }}
          onMouseUp={() => {
            simRef.current.keys.left = false;
          }}
          onMouseLeave={() => {
            simRef.current.keys.left = false;
          }}
          className="flex-1 py-3 rounded-2xl bg-[#613F75] text-[#E5C3D1] text-base font-black active:scale-95 cursor-pointer select-none"
        >
          ◀ 왼쪽
        </button>
        {status === "ready" && (
          <button
            type="button"
            onClick={launchBall}
            className="px-4 py-3 rounded-2xl bg-[#E5C3D1] text-[#3D234A] text-sm font-black active:scale-95 cursor-pointer"
          >
            🚀 발사
          </button>
        )}
        <button
          type="button"
          onTouchStart={() => {
            simRef.current.keys.right = true;
          }}
          onTouchEnd={() => {
            simRef.current.keys.right = false;
          }}
          onMouseDown={() => {
            simRef.current.keys.right = true;
          }}
          onMouseUp={() => {
            simRef.current.keys.right = false;
          }}
          onMouseLeave={() => {
            simRef.current.keys.right = false;
          }}
          className="flex-1 py-3 rounded-2xl bg-[#613F75] text-[#E5C3D1] text-base font-black active:scale-95 cursor-pointer select-none"
        >
          오른쪽 ▶
        </button>
      </div>

      {/* 하단 조작 및 아이템 안내 */}
      <div className="bg-[#F7E7EE] p-3 rounded-2xl text-center text-xs font-bold text-[#613F75] border border-[#613F75]/20 shadow-xs space-y-1">
        <p>
          💡 <strong>마우스/터치 드래그</strong> 또는 <strong>← / → 방향키</strong>로 패들 이동 ·{" "}
          <strong>클릭 / Space</strong>로 발사
        </p>
        <p className="font-normal text-[11px] text-[#5D3A6C]">
          아이템 캡슐: 🧲 와이드 패들 · ⚡ 멀티볼 · 🔥 파이어볼 · 🐢 슬로우 · ❤️ 라이프 추가
        </p>
      </div>
    </div>
  );
}
