"use client";

import { useEffect, useRef } from "react";

interface Particle {
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  vx: number;
  vy: number;
  alpha: number;
  color: string;
  radius: number;
  decay: number;
  twinkle: boolean;
}

interface Rocket {
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  targetY: number;
  vx: number;
  vy: number;
  color: string;
}

const FIREWORK_COLORS = [
  "#FFE066", // 샴페인 골드
  "#FF6B8B", // 로즈 핑크
  "#C084FC", // 라벤더 바이올렛
  "#38BDF8", // 스카이 블루
  "#34D399", // 민트 에메랄드
  "#FB7185", // 코랄
  "#FDE047", // 브라이트 골드
  "#F472B6", // 체리 블라썸
  "#FFFFFF", // 순백 스파클
];

export default function FireworksOverlay({
  onRestart,
  zIndexClass = "z-50",
}: {
  onRestart?: () => void;
  zIndexClass?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    void onRestart;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId: number;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resizeCanvas = () => {
      if (!canvas) return;
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);

    const particles: Particle[] = [];
    const rockets: Rocket[] = [];

    const createExplosion = (x: number, y: number, primaryColor: string) => {
      const secondaryColor =
        FIREWORK_COLORS[Math.floor(Math.random() * FIREWORK_COLORS.length)];
      const count = 68 + Math.floor(Math.random() * 24);

      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.18;
        const speed = 2.4 + Math.random() * 5.2;
        particles.push({
          x,
          y,
          prevX: x,
          prevY: y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          alpha: 1,
          color:
            i % 4 === 0
              ? "#FFFFFF"
              : i % 3 === 0
              ? secondaryColor
              : primaryColor,
          radius: 1.5 + Math.random() * 1.8,
          decay: 0.011 + Math.random() * 0.008,
          twinkle: Math.random() > 0.55,
        });
      }
    };

    const launchRocket = (preferredSide?: "left" | "right" | "top") => {
      const margin = Math.min(80, width * 0.1);
      let x = margin + Math.random() * Math.max(40, width - margin * 2);
      if (preferredSide === "left") {
        x = margin + Math.random() * (width * 0.28);
      } else if (preferredSide === "right") {
        x = width * 0.72 + Math.random() * Math.max(40, width * 0.28 - margin);
      }

      const targetY =
        preferredSide === "top"
          ? height * (0.1 + Math.random() * 0.16)
          : height * (0.12 + Math.random() * 0.34);

      const color =
        FIREWORK_COLORS[Math.floor(Math.random() * FIREWORK_COLORS.length)];

      rockets.push({
        x,
        y: height + 10,
        prevX: x,
        prevY: height + 10,
        targetY,
        vx: (Math.random() - 0.5) * 1.6,
        vy: -(10.5 + Math.random() * 4.5),
        color,
      });
    };

    // 초기 다발 불꽃: 중앙 카드 양옆과 상단 하늘을 중심으로 화려하게 발사
    const initialSides: ("left" | "right" | "top")[] = [
      "left",
      "right",
      "top",
      "left",
      "right",
    ];
    const timeouts: ReturnType<typeof setTimeout>[] = [];
    initialSides.forEach((side, idx) => {
      timeouts.push(setTimeout(() => launchRocket(side), idx * 180));
    });

    const interval = setInterval(() => {
      const sides: ("left" | "right" | "top")[] = ["left", "right", "top"];
      const side = sides[Math.floor(Math.random() * sides.length)];
      launchRocket(side);
    }, 480);

    const loop = () => {
      ctx.globalCompositeOperation = "destination-out";
      ctx.fillStyle = "rgba(0, 0, 0, 0.24)";
      ctx.fillRect(0, 0, width, height);

      ctx.globalCompositeOperation = "source-over";

      // 로켓 상승 궤적
      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.prevX = r.x;
        r.prevY = r.y;
        r.x += r.vx;
        r.y += r.vy;
        r.vy *= 0.985;

        ctx.save();
        ctx.strokeStyle = r.color;
        ctx.lineWidth = 2.4;
        ctx.lineCap = "round";
        ctx.shadowBlur = 10;
        ctx.shadowColor = r.color;
        ctx.beginPath();
        ctx.moveTo(r.prevX, r.prevY);
        ctx.lineTo(r.x, r.y);
        ctx.stroke();

        ctx.fillStyle = "#FFFFFF";
        ctx.beginPath();
        ctx.arc(r.x, r.y, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        if (r.y <= r.targetY || r.vy >= -1.5) {
          createExplosion(r.x, r.y, r.color);
          rockets.splice(i, 1);
        }
      }

      // 선명한 불꽃 꼬리 & 반짝이 파티클
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.prevX = p.x;
        p.prevY = p.y;
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.065;
        p.vx *= 0.975;
        p.alpha -= p.decay;

        if (p.alpha <= 0.02) {
          particles.splice(i, 1);
          continue;
        }

        const displayAlpha = p.twinkle
          ? p.alpha * (0.6 + 0.4 * Math.sin(p.alpha * 38))
          : p.alpha;

        ctx.save();
        ctx.globalAlpha = Math.max(0, displayAlpha);
        ctx.strokeStyle = p.color;
        ctx.lineWidth = p.radius * 1.15;
        ctx.lineCap = "round";
        ctx.shadowBlur = 10;
        ctx.shadowColor = p.color;
        ctx.beginPath();
        ctx.moveTo(p.prevX, p.prevY);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();

        ctx.fillStyle = "#FFFFFF";
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius * 0.48, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      animId = requestAnimationFrame(loop);
    };

    loop();

    return () => {
      timeouts.forEach(clearTimeout);
      clearInterval(interval);
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", resizeCanvas);
    };
  }, [onRestart]);

  return (
    <canvas
      ref={canvasRef}
      className={`fixed inset-0 pointer-events-none ${zIndexClass} w-full h-full`}
    />
  );
}
