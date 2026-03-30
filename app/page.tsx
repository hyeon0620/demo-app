"use client";

import { useRef, useEffect, useState, useCallback } from "react";

const GRID = 20;
const TICK_MS = 120;

type Pos = { x: number; y: number };
type Dir = Pos;

export default function Home() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [score, setScore] = useState(0);
  const [message, setMessage] = useState("");
  const [gameState, setGameState] = useState<"idle" | "running" | "over">("idle");
  const [isMobile, setIsMobile] = useState(false);

  const stateRef = useRef({
    snake: [] as Pos[],
    dir: { x: 1, y: 0 } as Dir,
    nextDir: { x: 1, y: 0 } as Dir,
    food: { x: 0, y: 0 } as Pos,
    score: 0,
    cols: 20,
    rows: 20,
    timerId: 0,
    running: false,
  });

  const resize = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const maxW = Math.min(window.innerWidth - 24, 400);
    const maxH = Math.min(window.innerHeight * 0.5, 400);
    const size = Math.floor(Math.min(maxW, maxH) / GRID) * GRID;
    canvas.width = size;
    canvas.height = size;
    stateRef.current.cols = size / GRID;
    stateRef.current.rows = size / GRID;
  }, []);

  const placeFood = useCallback(() => {
    const s = stateRef.current;
    let pos: Pos;
    do {
      pos = {
        x: Math.floor(Math.random() * s.cols),
        y: Math.floor(Math.random() * s.rows),
      };
    } while (s.snake.some((seg) => seg.x === pos.x && seg.y === pos.y));
    s.food = pos;
  }, []);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const s = stateRef.current;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = "#1a1a2e";
    for (let i = 0; i < s.cols; i++) {
      for (let j = 0; j < s.rows; j++) {
        ctx.strokeRect(i * GRID, j * GRID, GRID, GRID);
      }
    }
    ctx.fillStyle = "#f44";
    ctx.beginPath();
    ctx.arc(
      s.food.x * GRID + GRID / 2,
      s.food.y * GRID + GRID / 2,
      GRID / 2 - 2,
      0,
      Math.PI * 2
    );
    ctx.fill();
    s.snake.forEach((seg, i) => {
      ctx.fillStyle = i === 0 ? "#0f0" : "#0c0";
      ctx.fillRect(seg.x * GRID + 1, seg.y * GRID + 1, GRID - 2, GRID - 2);
    });
  }, []);

  const init = useCallback(() => {
    resize();
    const s = stateRef.current;
    const mid = Math.floor(s.cols / 2);
    const midY = Math.floor(s.rows / 2);
    s.snake = [
      { x: mid, y: midY },
      { x: mid - 1, y: midY },
      { x: mid - 2, y: midY },
    ];
    s.dir = { x: 1, y: 0 };
    s.nextDir = { x: 1, y: 0 };
    s.score = 0;
    setScore(0);
    placeFood();
    draw();
  }, [resize, placeFood, draw]);

  const endGame = useCallback(() => {
    const s = stateRef.current;
    s.running = false;
    clearInterval(s.timerId);
    setGameState("over");
    setMessage(`Game Over! Score: ${s.score}`);
  }, []);

  const tick = useCallback(() => {
    const s = stateRef.current;
    s.dir = { ...s.nextDir };
    const head = { x: s.snake[0].x + s.dir.x, y: s.snake[0].y + s.dir.y };
    if (head.x < 0 || head.x >= s.cols || head.y < 0 || head.y >= s.rows) {
      endGame();
      return;
    }
    if (s.snake.some((seg) => seg.x === head.x && seg.y === head.y)) {
      endGame();
      return;
    }
    s.snake.unshift(head);
    if (head.x === s.food.x && head.y === s.food.y) {
      s.score++;
      setScore(s.score);
      placeFood();
    } else {
      s.snake.pop();
    }
    draw();
  }, [endGame, placeFood, draw]);

  const startGame = useCallback(() => {
    const s = stateRef.current;
    if (!s.running) {
      init();
      s.running = true;
      setGameState("running");
      setMessage("");
      s.timerId = window.setInterval(tick, TICK_MS);
    }
  }, [init, tick]);

  const changeDir = useCallback((direction: string) => {
    const s = stateRef.current;
    switch (direction) {
      case "up":    if (s.dir.y !== 1)  s.nextDir = { x: 0, y: -1 }; break;
      case "down":  if (s.dir.y !== -1) s.nextDir = { x: 0, y: 1 };  break;
      case "left":  if (s.dir.x !== 1)  s.nextDir = { x: -1, y: 0 }; break;
      case "right": if (s.dir.x !== -1) s.nextDir = { x: 1, y: 0 };  break;
    }
  }, []);

  useEffect(() => {
    const mobile = window.matchMedia("(pointer: coarse)").matches;
    setIsMobile(mobile);
    setMessage(mobile ? "タップで開始" : "スペースキーで開始 / 矢印キーで操作");
    init();

    const handleKey = (e: KeyboardEvent) => {
      switch (e.key) {
        case "ArrowUp":    changeDir("up"); break;
        case "ArrowDown":  changeDir("down"); break;
        case "ArrowLeft":  changeDir("left"); break;
        case "ArrowRight": changeDir("right"); break;
        case " ":
          e.preventDefault();
          if (!stateRef.current.running) startGame();
          break;
      }
    };

    const handleResize = () => {
      if (!stateRef.current.running) init();
    };

    window.addEventListener("keydown", handleKey);
    window.addEventListener("resize", handleResize);
    return () => {
      clearInterval(stateRef.current.timerId);
      window.removeEventListener("keydown", handleKey);
      window.removeEventListener("resize", handleResize);
    };
  }, [init, changeDir, startGame]);

  const touchStart = useRef({ x: 0, y: 0 });

  return (
    <div
      style={{
        background: "#1a1a2e",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        height: "100dvh",
        fontFamily: "system-ui, sans-serif",
        color: "#eee",
        overflow: "hidden",
        touchAction: "none",
        userSelect: "none",
      }}
    >
      <h1 style={{ marginBottom: 6, fontSize: "1.4rem", color: "#0f0" }}>
        Snake Game
      </h1>
      <p style={{ marginBottom: 8, fontSize: "1.1rem" }}>Score: {score}</p>
      <canvas
        ref={canvasRef}
        style={{
          border: "2px solid #0f0",
          borderRadius: 4,
          background: "#0d0d1a",
        }}
        onTouchStart={(e) => {
          e.preventDefault();
          if (!stateRef.current.running) {
            startGame();
            return;
          }
          touchStart.current = {
            x: e.touches[0].clientX,
            y: e.touches[0].clientY,
          };
        }}
        onTouchMove={(e) => e.preventDefault()}
        onTouchEnd={(e) => {
          e.preventDefault();
          if (!e.changedTouches.length) return;
          const dx = e.changedTouches[0].clientX - touchStart.current.x;
          const dy = e.changedTouches[0].clientY - touchStart.current.y;
          if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
          if (Math.abs(dx) > Math.abs(dy)) {
            changeDir(dx > 0 ? "right" : "left");
          } else {
            changeDir(dy > 0 ? "down" : "up");
          }
        }}
      />
      <p
        style={{
          marginTop: 10,
          fontSize: "1rem",
          minHeight: "1.5em",
          color: "#aaa",
          textAlign: "center",
        }}
      >
        {message}
      </p>

      {isMobile && <div
        style={{
          marginTop: 16,
          position: "relative",
          width: 160,
          height: 160,
        }}
      >
        {(["up", "down", "left", "right"] as const).map((dir) => {
          const pos = {
            up:    { top: 0, left: 54 },
            down:  { bottom: 0, left: 54 },
            left:  { top: 54, left: 0 },
            right: { top: 54, right: 0 },
          }[dir];
          const arrow = { up: "\u25B2", down: "\u25BC", left: "\u25C0", right: "\u25B6" }[dir];
          return (
            <button
              key={dir}
              onTouchStart={(e) => {
                e.preventDefault();
                if (!stateRef.current.running) { startGame(); return; }
                changeDir(dir);
              }}
              onClick={() => {
                if (!stateRef.current.running) { startGame(); return; }
                changeDir(dir);
              }}
              style={{
                position: "absolute",
                width: 52,
                height: 52,
                border: "2px solid #0f0",
                borderRadius: 10,
                background: "rgba(0,255,0,0.1)",
                color: "#0f0",
                fontSize: "1.5rem",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
                ...pos,
              } as React.CSSProperties}
            >
              {arrow}
            </button>
          );
        })}
      </div>}

      <p
        style={{
          position: "fixed",
          bottom: 16,
          fontSize: "0.75rem",
          color: "#555",
        }}
      >
        Vercel にデプロイされています
      </p>
    </div>
  );
}
