import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [{ title: "Гонка — извилистая трасса" }, { name: "description", content: "Гоночная игра на извилистой дороге с трибунами" }] }),
  component: Index,
});

const W = 480, H = 720, ROAD = 200;
const center = (y: number) => W / 2 + Math.sin(y / 260) * 110 + Math.sin(y / 97) * 30;

function Index() {
  const ref = useRef<HTMLCanvasElement>(null);
  const [state, setState] = useState<"menu" | "play" | "over">("menu");
  const [score, setScore] = useState(0);

  useEffect(() => {
    if (state !== "play") return;
    const ctx = ref.current!.getContext("2d")!;
    const keys: Record<string, boolean> = {};
    const kd = (e: KeyboardEvent) => { keys[e.key] = true; if (e.key.startsWith("Arrow")) e.preventDefault(); };
    const ku = (e: KeyboardEvent) => { keys[e.key] = false; };
    addEventListener("keydown", kd); addEventListener("keyup", ku);
    let dist = 0, speed = 4, x = center(H - 120), raf = 0, t = 0;
    const rivals: { y: number; off: number; c: string }[] = [];
    const crowd = Array.from({ length: 400 }, () => ({ x: Math.random(), y: Math.random() * 2000, c: `hsl(${Math.random() * 360},70%,55%)` }));
    const car = (cx: number, cy: number, col: string) => {
      ctx.fillStyle = col; ctx.fillRect(cx - 14, cy - 24, 28, 48);
      ctx.fillStyle = "#222"; ctx.fillRect(cx - 10, cy - 14, 20, 12);
      ctx.fillRect(cx - 17, cy - 18, 4, 10); ctx.fillRect(cx + 13, cy - 18, 4, 10);
      ctx.fillRect(cx - 17, cy + 8, 4, 10); ctx.fillRect(cx + 13, cy + 8, 4, 10);
    };
    const loop = () => {
      t++;
      if (keys["ArrowUp"] || keys["w"]) speed = Math.min(14, speed + 0.08); else speed = Math.max(4, speed - 0.03);
      if (keys["ArrowDown"] || keys["s"]) speed = Math.max(2, speed - 0.2);
      if (keys["ArrowLeft"] || keys["a"]) x -= 5;
      if (keys["ArrowRight"] || keys["d"]) x += 5;
      dist += speed;
      const py = H - 120, wy = (sy: number) => dist + (H - sy);
      ctx.fillStyle = "#555"; ctx.fillRect(0, 0, W, H);
      for (const p of crowd) {
        const sy = ((p.y + dist * 0.98) % 2000) - 600; if (sy < -10 || sy > H) continue;
        const px = p.x < 0.5 ? p.x * 140 + 5 : W - 75 + (p.x - 0.5) * 140;
        ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(px, sy + Math.sin(t / 5 + p.y) * 1.5, 4, 0, 7); ctx.fill();
      }
      ctx.fillStyle = "#c33"; ctx.fillRect(78, 0, 4, H); ctx.fillRect(W - 82, 0, 4, H);
      ctx.fillStyle = "#3a7d2c"; ctx.fillRect(82, 0, W - 164, H);
      for (let sy = 0; sy < H; sy += 4) {
        const c = center(wy(sy));
        ctx.fillStyle = "#333"; ctx.fillRect(c - ROAD / 2, sy, ROAD, 4);
        ctx.fillStyle = Math.floor(wy(sy) / 40) % 2 ? "#e33" : "#fff";
        ctx.fillRect(c - ROAD / 2 - 8, sy, 8, 4); ctx.fillRect(c + ROAD / 2, sy, 8, 4);
        if (Math.floor(wy(sy) / 30) % 2) { ctx.fillStyle = "#ee5"; ctx.fillRect(c - 2, sy, 4, 4); }
      }
      if (Math.random() < 0.015 + dist / 2e6) rivals.push({ y: dist + H + 60, off: (Math.random() - 0.5) * (ROAD - 40), c: `hsl(${Math.random() * 360},80%,50%)` });
      let crash = false;
      for (let i = rivals.length - 1; i >= 0; i--) {
        const r = rivals[i]!; r.y += 3;
        const sy = H - (r.y - dist); if (sy > H + 60) { rivals.splice(i, 1); continue; }
        const rx = center(r.y) + r.off; car(rx, sy, r.c);
        if (Math.abs(rx - x) < 28 && Math.abs(sy - py) < 46) crash = true;
      }
      const c = center(wy(py));
      if (Math.abs(x - c) > ROAD / 2 - 10) speed = Math.max(2, speed - 0.4);
      if (Math.abs(x - c) > ROAD / 2 + 60) crash = true;
      car(x, py, "#1e6fff");
      const s = Math.floor(dist / 10);
      ctx.fillStyle = "#000a"; ctx.fillRect(10, 10, 190, 50);
      ctx.fillStyle = "#fff"; ctx.font = "bold 16px sans-serif";
      ctx.fillText(`Очки: ${s}`, 20, 30); ctx.fillText(`Скорость: ${Math.round(speed * 15)} км/ч`, 20, 50);
      if (crash) { setScore(s); setState("over"); return; }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); removeEventListener("keydown", kd); removeEventListener("keyup", ku); };
  }, [state]);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background p-4 text-foreground">
      <h1 className="text-4xl font-black tracking-tight">🏁 Гонка</h1>
      <div className="relative">
        <canvas ref={ref} width={W} height={H} className="max-h-[80vh] rounded-xl border-4 border-primary" />
        {state !== "play" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 rounded-xl bg-background/80 text-center">
            {state === "over" && <p className="text-2xl font-bold">Авария! Очки: {score}</p>}
            <p className="text-muted-foreground">Стрелки или WASD: ↑ газ, ↓ тормоз, ← → руль</p>
            <button onClick={() => setState("play")} className="rounded-lg bg-primary px-6 py-3 text-lg font-bold text-primary-foreground">
              {state === "over" ? "Ещё раз" : "Старт"}
            </button>
          </div>
        )}
      </div>
    </main>
  );
}
