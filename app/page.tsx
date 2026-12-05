"use client";

import { useEffect, useState } from "react";
import { BANK, LEVELS, type Level } from "./questions";

type Item = {
  level: Level;
  q: string;
  ans: string;
  opts: string[];
  fact: string;
  fixed?: boolean;
};

const POINTS = 5;
const SECS = 15;

const ITEMS: Record<string, Item[]> = {};

for (const c of Object.keys(BANK)) {
  ITEMS[c] = BANK[c].map((r): Item => ({
    level: r[0],
    q: r[1],
    ans: r[2],
    opts: [r[2], r[3], r[4], r[5]],
    fact: r[6],
  }));
}

const CATS = Object.keys(ITEMS);
const ALL = CATS.flatMap((c) => ITEMS[c]);

function seeded(seed: string) {
  let h = 1779033703 ^ seed.length;

  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }

  let a = h >>> 0;

  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(a: T[], rnd: () => number = Math.random): T[] {
  const b = [...a];

  for (let k = b.length - 1; k > 0; k--) {
    const j = Math.floor(rnd() * (k + 1));
    [b[k], b[j]] = [b[j], b[k]];
  }

  return b;
}

// Liberian flag
const STRIPE = 100 / 11;
const CANTON = STRIPE * 6;

const STAR = Array.from({ length: 10 }, (_, k) => {
  const a = ((-90 + k * 36) * Math.PI) / 180;
  const r = k % 2 ? 7.3 : 19;

  return (
    (CANTON / 2 + r * Math.cos(a)).toFixed(2) +
    "," +
    (CANTON / 2 + r * Math.sin(a)).toFixed(2)
  );
}).join(" ");

function LiberiaFlag() {
  return (
    <svg
      viewBox="0 0 190 100"
      className="h-9 w-auto shrink-0 rounded-sm ring-1 ring-white/20"
      role="img"
      aria-label="Flag of Liberia"
    >
      {Array.from({ length: 11 }, (_, n) => (
        <rect
          key={n}
          x="0"
          y={n * STRIPE}
          width="190"
          height={STRIPE + 0.2}
          fill={n % 2 === 0 ? "#BF0A30" : "#FFFFFF"}
        />
      ))}

      <rect x="0" y="0" width={CANTON} height={CANTON} fill="#002868" />
      <polygon points={STAR} fill="#FFFFFF" />
    </svg>
  );
}

const INTROS = [
  ["Ah ask you small:", "Eh, you know this one?", "Easy one, my people:"],
  ["Listen small:", "Tell me this one:", "Let we see:"],
  ["This one hard-hard, oh:", "Think good now:", "Now we dey on top:"],
];

export default function Page() {
  const [view, setView] = useState<"home" | "level" | "quiz" | "result">("home");
  const [mode, setMode] = useState<"cat" | "daily">("cat");
  const [cat, setCat] = useState("");
  const [lvlName, setLvlName] = useState("");
  const [items, setItems] = useState<Item[]>([]);
  const [opts, setOpts] = useState<string[][]>([]);
  const [i, setI] = useState(0);
  const [marks, setMarks] = useState<("ok" | "no")[]>([]);
  const [picked, setPicked] = useState<string | null>(null);
  const [best, setBest] = useState<Record<string, number>>({});
  const [timed, setTimed] = useState(false);
  const [left, setLeft] = useState(SECS);
  const [today, setToday] = useState("");
  const [daily, setDaily] = useState<{ date: string; points: number } | null>(null);

  useEffect(() => {
    setToday(new Date().toLocaleDateString("en-CA"));

    try {
      setBest(JSON.parse(localStorage.getItem("lib3-best") || "{}"));
      setDaily(JSON.parse(localStorage.getItem("lib3-daily") || "null"));
    } catch {}
  }, []);

  const right = marks.filter((m) => m === "ok").length;
  const wrong = marks.length - right;
  const points = (right - wrong) * POINTS;

  let streak = 0;

  for (let k = marks.length - 1; k >= 0 && marks[k] === "ok"; k--) {
    streak++;
  }

  const dailyDone = daily !== null && daily.date === today;

  function begin(
    pool: Item[],
    name: string,
    m: "cat" | "daily",
    rnd: () => number = Math.random
  ) {
    const chosen = m === "daily" ? pool : shuffle(pool);

    setMode(m);
    setLvlName(name);
    setItems(chosen);
    setOpts(chosen.map((it) => (it.fixed ? it.opts : shuffle(it.opts, rnd))));
    setI(0);
    setMarks([]);
    setPicked(null);
    setLeft(SECS);
    setView("quiz");
  }

  function startLevel(level: Level | "all") {
    const pool =
      level === "all"
        ? ITEMS[cat]
        : ITEMS[cat].filter((q) => q.level === level);

    begin(
      pool,
      level === "all" ? "All levels" : LEVELS[level],
      "cat"
    );
  }

  function startDaily() {
    if (!today) return;

    const pool = shuffle(ALL, seeded(today)).slice(0, 10);

    setCat("Daily Challenge");
    begin(pool, "Daily", "daily", seeded(today + "-options"));
  }

  function answer(a: string) {
    if (picked !== null) return;

    setPicked(a);
    setMarks((previous) => [
      ...previous,
      a === items[i].ans ? "ok" : "no",
    ]);
  }

  function next() {
    if (i + 1 < items.length) {
      setI(i + 1);
      setPicked(null);
      setLeft(SECS);
      return;
    }

    try {
      if (mode === "daily") {
        const d = { date: today, points };

        setDaily(d);
        localStorage.setItem("lib3-daily", JSON.stringify(d));
      } else {
        const key = cat + " | " + lvlName;

        if (best[key] === undefined || points > best[key]) {
          const nb = { ...best, [key]: points };

          setBest(nb);
          localStorage.setItem("lib3-best", JSON.stringify(nb));
        }
      }
    } catch {}

    setView("result");
  }

  useEffect(() => {
    if (view !== "quiz" || !timed || picked !== null) return;

    if (left <= 0) {
      answer("__timeout__");
      return;
    }

    const t = setTimeout(() => setLeft((l) => l - 1), 1000);

    return () => clearTimeout(t);
  }, [view, timed, picked, left]);

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (view !== "quiz" || picked !== null || !opts[i]) return;

      const n = parseInt(e.key, 10);

      if (n >= 1 && n <= opts[i].length) {
        answer(opts[i][n - 1]);
      }
    };

    window.addEventListener("keydown", h);

    return () => window.removeEventListener("keydown", h);
  }, [view, picked, i, opts, marks]);

  function share() {
    const what =
      mode === "daily" ? "the Daily Challenge" : cat + " (" + lvlName + ")";

    const message = `Lib3via: I get ${points} points on ${what}, ${right}/${items.length} right. Let we see if you can beat me! ${window.location.origin}`;

    window.open(
      "https://wa.me/?text=" + encodeURIComponent(message),
      "_blank"
    );
  }

  const focus =
    "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";

  const card =
    "group min-h-[105px] w-full rounded-2xl border border-[#29415e] bg-[#0d203b] p-5 text-left transition-all duration-200 hover:-translate-y-1 hover:border-[#BF0A30] hover:bg-[#122b49] " +
    focus;

  const primary =
    "min-h-[64px] w-full rounded-2xl bg-[#BF0A30] px-6 py-4 text-lg font-extrabold text-white shadow-lg shadow-red-950/30 transition-all hover:bg-[#a00828] active:scale-[0.98] " +
    focus;

  const ghost =
    "mt-3 min-h-[58px] w-full rounded-2xl border border-[#29415e] bg-[#0d203b] px-5 py-4 text-base font-bold text-white transition-colors hover:border-white " +
    focus;

  const dim = "text-[#b8c7dc]";

  const bar = (
    <div className="mb-7 flex h-3.5 w-full gap-1" aria-hidden="true">
      {items.map((_, k) => (
        <i
          key={k}
          className={
            "min-w-0 flex-1 rounded-full transition-colors " +
            (marks[k] === "ok"
              ? "bg-[#007A4D]"
              : marks[k] === "no"
                ? "bg-[#BF0A30]"
                : k === i && view === "quiz"
                  ? "bg-white"
                  : "bg-[#29415e]")
          }
        />
      ))}
    </div>
  );

  const logo = (
    <div className="flex items-center gap-3">
      <LiberiaFlag />
      <div>
        <div className="text-3xl font-black tracking-tight text-white sm:text-4xl">
          Lib<span className="text-[#BF0A30]">3</span>via
        </div>
        <div className="text-[10px] font-bold uppercase tracking-[0.25em] text-[#8da4c1]">
          Liberia in every question
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-dvh w-full overflow-x-hidden bg-[#071426] font-sans text-[16px] leading-relaxed text-white">
      <header className="border-b border-[#1d3557] bg-[#091a30]">
        <div className="mx-auto flex w-full max-w-7xl items-center justify-between px-5 py-5 sm:px-8 lg:px-12">
          {logo}
          <div className="hidden rounded-full border border-[#29415e] px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#b8c7dc] sm:block">
            🇱🇷 The Liberian Trivia Experience
          </div>
        </div>
      </header>

      <main className="mx-auto min-h-[calc(100dvh-90px)] w-full max-w-7xl px-4 py-7 sm:px-8 sm:py-10 lg:px-12 lg:py-12">

        {view === "home" && (
          <div className="mx-auto max-w-5xl">
            <section className="relative mb-8 overflow-hidden rounded-3xl border border-[#29415e] bg-gradient-to-br from-[#102b4b] via-[#0d203b] to-[#071426] p-6 sm:p-10 lg:p-14">
              <div className="absolute -right-12 -top-16 h-64 w-64 rounded-full bg-[#BF0A30]/10 blur-3xl" />
              <div className="relative">
                <badge className="mb-5 inline-flex rounded-full border border-[#BF0A30]/40 bg-[#BF0A30]/10 px-4 py-2 text-xs font-bold uppercase tracking-widest text-white">
                  🇱🇷 Made for Liberia
                </badge>

                <h1 className="max-w-4xl text-4xl font-black leading-[1.1] tracking-tight sm:text-5xl lg:text-7xl">
                  Whole day you love Liberia,
                  <span className="text-[#ed405d]"> kan prove it here!</span>
                </h1>

                <p className="mt-6 max-w-2xl text-base text-[#b8c7dc] sm:text-lg">
                  Test what you know about Liberia. Challenge yourself, earn
                  points, and show everybody how much you know.
                </p>

                <div className="mt-7 flex flex-wrap gap-3">
                  <span className="rounded-full bg-[#007A4D]/20 px-4 py-2 text-sm font-bold text-[#80d7b0]">
                    +{POINTS} for correct answers
                  </span>
                  <span className="rounded-full bg-[#BF0A30]/20 px-4 py-2 text-sm font-bold text-[#ff9eae]">
                    −{POINTS} for wrong answers
                  </span>
                </div>
              </div>
            </section>

            <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#ed405d]">
                  Choose your challenge
                </p>
                <h2 className="mt-1 text-2xl font-black sm:text-3xl">
                  Where should we start?
                </h2>
              </div>
              <p className={"text-sm " + dim}>{CATS.length} categories</p>
            </div>

            <button
              onClick={startDaily}
              disabled={dailyDone || !today}
              className="mb-5 flex min-h-[120px] w-full items-center justify-between gap-4 rounded-2xl border border-[#BF0A30]/60 bg-gradient-to-r from-[#501426] to-[#28172d] p-6 text-left transition-all hover:border-[#ff6b82] hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60 sm:p-8"
            >
              <div>
                <span className="mb-2 block text-xs font-bold uppercase tracking-widest text-[#ff9eae]">
                  Your daily test
                </span>
                <b className="block text-2xl font-black sm:text-3xl">
                  Daily Challenge
                </b>
                <span className="mt-1 block text-sm text-[#e4c6ce]">
                  {dailyDone
                    ? `Today: ${daily?.points} pts. A new set arrives tomorrow.`
                    : "10 questions. Same challenge for everyone today."}
                </span>
              </div>
              <span className="text-4xl" aria-hidden="true">🏆</span>
            </button>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {CATS.map((c, n) => {
                const icons = ["🎵", "🏛️", "🍲", "📚", "🌍", "🇱🇷"];
                return (
                  <button
                    key={c}
                    onClick={() => {
                      setCat(c);
                      setView("level");
                    }}
                    className={card}
                  >
                    <div className="mb-4 flex items-center justify-between">
                      <span className="text-3xl">{icons[n % icons.length]}</span>
                      <span className="text-xl text-[#8da4c1] transition-transform group-hover:translate-x-1">
                        →
                      </span>
                    </div>
                    <b className="block text-xl font-extrabold">{c}</b>
                    <span className={"mt-1 block text-sm " + dim}>
                      {ITEMS[c].length} questions
                    </span>
                  </button>
                );
              })}
            </div>

            <section className="mt-6 rounded-2xl border border-[#29415e] bg-[#0d203b] p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <b className="block text-lg">Timed mode</b>
                  <span className={"text-sm " + dim}>
                    {SECS} seconds to answer each question
                  </span>
                </div>
                <button
                  onClick={() => setTimed(!timed)}
                  aria-pressed={timed}
                  className={
                    "min-w-28 rounded-full px-6 py-3 text-sm font-extrabold transition-colors " +
                    (timed
                      ? "bg-[#007A4D] text-white"
                      : "border border-[#45617f] bg-[#071426] text-[#b8c7dc]")
                  }
                >
                  {timed ? "ON ✓" : "OFF"}
                </button>
              </div>
            </section>
          </div>
        )}

        {view === "level" && (
          <div className="mx-auto max-w-4xl">
            <button
              onClick={() => setView("home")}
              className="mb-7 text-sm font-bold text-[#b8c7dc] hover:text-white"
            >
              ← Back to categories
            </button>

            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#ed405d]">
              Select your difficulty
            </p>
            <h1 className="mt-2 text-4xl font-black sm:text-5xl">{cat}</h1>
            <p className={"mb-8 mt-3 text-lg " + dim}>
              Pick your level. Let we go!
            </p>

            <div className="grid gap-4 sm:grid-cols-2">
              {LEVELS.map((l, n) => (
                <button
                  key={l}
                  onClick={() => startLevel(n as Level)}
                  className={card}
                >
                  <span className="mb-3 block text-2xl">
                    {["🟢", "🟡", "🔴"][n] || "⭐"}
                  </span>
                  <b className="block text-2xl font-black">{l}</b>
                  <span className={"mt-2 block text-sm " + dim}>
                    {ITEMS[cat].filter((q) => q.level === n).length} questions
                    {" · "}Best {best[cat + " | " + l] ?? "–"} pts
                  </span>
                </button>
              ))}

              <button
                onClick={() => startLevel("all")}
                className={card + " border-[#BF0A30]/60 sm:col-span-2"}
              >
                <span className="mb-2 block text-2xl">🔥</span>
                <b className="block text-2xl font-black">All levels</b>
                <span className={"mt-2 block text-sm " + dim}>
                  {ITEMS[cat].length} questions
                  {" · "}Best {best[cat + " | All levels"] ?? "–"} pts
                </span>
              </button>
            </div>
          </div>
        )}

        {view === "quiz" && items[i] && (
          <div className="mx-auto flex min-h-[calc(100dvh-180px)] max-w-5xl flex-col">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#ed405d]">
                  {mode === "daily" ? "Daily Challenge" : cat}
                </p>
                <p className={"mt-1 text-sm " + dim}>
                  {mode === "daily" ? "Daily round" : lvlName}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <span className="rounded-xl border border-[#29415e] bg-[#0d203b] px-4 py-2 text-sm font-bold">
                  {i + 1} / {items.length}
                </span>
                <span className="rounded-xl border border-[#29415e] bg-[#0d203b] px-4 py-2 text-sm font-bold">
                  ⭐ {points} pts
                </span>
                {timed && picked === null && (
                  <span className="rounded-xl border border-[#BF0A30]/50 bg-[#BF0A30]/15 px-4 py-2 text-sm font-bold text-[#ff9eae]">
                    ⏱ {left}s
                  </span>
                )}
              </div>
            </div>

            {bar}

            <div className="flex flex-1 flex-col">
              <div className="mb-3 flex items-center justify-between gap-3">
                <p className={"text-sm font-bold " + dim}>
                  {INTROS[items[i].level][i % 3]}
                </p>
                {streak >= 2 && (
                  <span className="rounded-full bg-[#007A4D]/20 px-3 py-1 text-xs font-bold text-[#80d7b0]">
                    🔥 {streak} streak
                  </span>
                )}
              </div>

              <section className="mb-6 rounded-3xl border border-[#29415e] bg-gradient-to-br from-[#102b4b] to-[#0d203b] p-6 shadow-xl sm:p-10 lg:p-12">
                <p className="mb-4 text-xs font-bold uppercase tracking-[0.2em] text-[#ed405d]">
                  Your question
                </p>
                <h2 className="break-words text-[clamp(1.75rem,4.5vw,3.25rem)] font-black leading-[1.2] tracking-tight">
                  {items[i].q}
                </h2>
              </section>

              <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {opts[i].map((o, n) => {
                  const state =
                    picked === null
                      ? "border-[#29415e] bg-[#0d203b] hover:border-[#BF0A30] hover:bg-[#122b49]"
                      : o === items[i].ans
                        ? "border-[#007A4D] bg-[#123b30]"
                        : o === picked
                          ? "border-[#BF0A30] bg-[#3a1424]"
                          : "border-[#29415e] bg-[#0d203b] opacity-50";

                  return (
                    <button
                      key={o}
                      onClick={() => answer(o)}
                      disabled={picked !== null}
                      className={
                        "flex min-h-[82px] w-full items-center gap-4 rounded-2xl border-2 px-5 py-5 text-left text-base font-bold leading-relaxed transition-all sm:min-h-[100px] sm:px-7 sm:text-lg " +
                        state +
                        " " +
                        focus
                      }
                    >
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#29415e] text-sm font-black text-white">
                        {String.fromCharCode(65 + n)}
                      </span>
                      <span className="break-words">{o}</span>
                      {picked !== null && o === items[i].ans && (
                        <span className="ml-auto text-xl text-[#80d7b0]">✓</span>
                      )}
                    </button>
                  );
                })}
              </div>

              <div role="status" aria-live="polite">
                {picked !== null && (
                  <div className="rounded-2xl border border-[#29415e] bg-[#0d203b] p-5 sm:p-7">
                    <p
                      className={
                        "mb-3 text-lg font-black " +
                        (picked === items[i].ans
                          ? "text-[#80d7b0]"
                          : "text-[#ff9eae]")
                      }
                    >
                      {picked === items[i].ans
                        ? "Da true! +" + POINTS + " points."
                        : picked === "__timeout__"
                          ? "Time fini. −" + POINTS + " points."
                          : "Ah-ah, no so. −" + POINTS + " points."}
                    </p>

                    <p className={"mb-5 text-base leading-relaxed " + dim}>
                      {items[i].fact}
                    </p>

                    <button onClick={next} autoFocus className={primary}>
                      {i + 1 < items.length
                        ? "Next question →"
                        : "See my score →"}
                    </button>
                  </div>
                )}
              </div>

              <button
                onClick={() =>
                  setView(mode === "daily" ? "home" : "level")
                }
                className="mt-6 self-start rounded-lg px-2 py-2 text-sm font-bold text-[#8da4c1] underline underline-offset-4 hover:text-white"
              >
                Quit this round
              </button>
            </div>
          </div>
        )}

        {view === "result" && (
          <div className="mx-auto max-w-3xl">
            {bar}

            <section className="rounded-3xl border border-[#29415e] bg-gradient-to-br from-[#102b4b] to-[#071426] p-7 text-center sm:p-12">
              <span className="text-5xl">🏆</span>
              <p className="mt-5 text-xs font-bold uppercase tracking-[0.2em] text-[#ed405d]">
                {mode === "daily" ? "Daily Challenge" : cat + " · " + lvlName}
              </p>

              <h1 className="mt-3 text-4xl font-black sm:text-5xl">
                Round complete!
              </h1>

              <div className="my-7 text-7xl font-black tracking-tight text-[#ed405d] sm:text-8xl">
                {points}
              </div>

              <p className="text-lg font-bold">Points out of {items.length * POINTS}</p>

              <p className="mx-auto mt-5 max-w-xl text-xl font-extrabold">
                {right / items.length >= 0.8
                  ? "You know your Liberia, my people!"
                  : right / items.length >= 0.5
                    ? "Not bad, small-small you getting there."
                    : "No worry, small-small. Play again."}
              </p>

              <div className="mt-8 grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-[#007A4D]/15 p-5">
                  <p className="text-3xl font-black text-[#80d7b0]">{right}</p>
                  <p className="mt-1 text-xs font-bold uppercase tracking-wider text-[#b8c7dc]">
                    Correct
                  </p>
                  <p className="mt-1 text-sm text-[#80d7b0]">+{right * POINTS} pts</p>
                </div>
                <div className="rounded-2xl bg-[#BF0A30]/15 p-5">
                  <p className="text-3xl font-black text-[#ff9eae]">{wrong}</p>
                  <p className="mt-1 text-xs font-bold uppercase tracking-wider text-[#b8c7dc]">
                    Wrong
                  </p>
                  <p className="mt-1 text-sm text-[#ff9eae]">−{wrong * POINTS} pts</p>
                </div>
              </div>
            </section>

            <button onClick={share} className={primary + " mt-6"}>
              Share on WhatsApp ↗
            </button>

            {mode === "cat" && (
              <button
                onClick={() =>
                  startLevel(
                    lvlName === "All levels"
                      ? "all"
                      : (LEVELS.indexOf(
                          lvlName as (typeof LEVELS)[number]
                        ) as Level)
                  )
                }
                className={ghost}
              >
                Play {lvlName} again
              </button>
            )}

            {mode === "cat" && (
              <button onClick={() => setView("level")} className={ghost}>
                Choose another level
              </button>
            )}

            <button onClick={() => setView("home")} className={ghost}>
              Back to home
            </button>
          </div>
        )}
      </main>

      <footer className="border-t border-[#1d3557] px-5 py-7 text-center">
        <p className="text-sm font-bold text-[#8da4c1]">
          Made with 🇱🇷 for Liberia and the world.
        </p>
        <p className="mt-1 text-xs text-[#617995]">Lib3via · Test your Liberia knowledge.</p>
      </footer>
    </div>
  );
}