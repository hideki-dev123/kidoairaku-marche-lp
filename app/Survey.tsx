"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import Image from "./StaticImage";
import "./Survey.css";

// From noticing a feeling to taking a step. These are paired rates, not individual scores.
const changes = [
  { feeling: "自分の感情がわかる", before: 14, after: 100, hue: "rose" },
  { feeling: "自分の気持ちを大切にできる", before: 0, after: 71, hue: "orange" },
  { feeling: "自分を受け入れられる", before: 29, after: 86, hue: "leaf" },
  { feeling: "素直に自己表現できる", before: 14, after: 57, hue: "aqua" },
  { feeling: "人と心でつながっている", before: 14, after: 86, hue: "blue" },
  { feeling: "一歩踏み出せそう", before: 0, after: 71, hue: "violet" },
];
const average = { before: 2.60, after: 3.98 };

function Change({ before, after, score = false }: { before: number; after: number; score?: boolean }) {
  const unit = score ? "点" : "%";
  const from = before.toFixed(score ? 2 : 0);
  const to = after.toFixed(score ? 2 : 0);
  return (
    <>
      <span className="sr-only">参加前{from}{unit}、参加後{to}{unit}</span>
      <span className="survey-values" aria-hidden="true">
        <span>{from}{!score && <small>%</small>}</span>
        <svg viewBox="0 0 50 18" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
          <path d="M2 11 Q22 14 47 7 M37 2 L48 7 L40 15" />
        </svg>
        <strong>
          <span data-count={to} data-from={from}>{to}</span>
          {!score && <small>%</small>}
        </strong>
      </span>
    </>
  );
}

// The server renders the final readings. Only animate the decorative copy on entry.
function useSurveyMotion() {
  const section = useRef<HTMLElement>(null);

  // The intro measures its true height on mount. Align a direct link only
  // after that first measurement, including when reduced motion skips the film.
  useEffect(() => {
    const root = section.current;
    if (!root?.matches(":target")) return;
    const frame = requestAnimationFrame(() => {
      if (root.matches(":target")) root.scrollIntoView({ block: "start", behavior: "instant" });
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    const root = section.current;
    if (!root || !("IntersectionObserver" in window)) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (motion.matches) return;

    const frames = new Set<number>();
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const row = entry.target as HTMLElement;
        observer.unobserve(row);
        const count = row.querySelector<HTMLElement>("[data-count]");
        if (!count) continue;
        const from = Number(count.dataset.from);
        const to = Number(count.dataset.count);
        const precision = count.dataset.count?.includes(".") ? 2 : 0;
        const start = performance.now();
        let frame = 0;

        const draw = (now: number) => {
          frames.delete(frame);
          const time = Math.min(1, Math.max(0, (now - start) / 950));
          const progress = 1 - (1 - time) ** 3;
          row.style.setProperty("--survey-progress", String(progress));
          count.textContent = (from + (to - from) * progress).toFixed(precision);
          if (time < 1) {
            frame = requestAnimationFrame(draw);
            frames.add(frame);
          }
        };
        draw(start);
        row.classList.add("survey-entered");
      }
    }, { rootMargin: "0px 0px -72px 0px", threshold: 0.05 });

    root.querySelectorAll("[data-change]").forEach(row => observer.observe(row));
    root.classList.add("survey-ready");
    const finish = () => {
      observer.disconnect();
      frames.forEach(frame => cancelAnimationFrame(frame));
      frames.clear();
      root.classList.remove("survey-ready");
      root.querySelectorAll<HTMLElement>("[data-change]").forEach(row => {
        row.style.removeProperty("--survey-progress");
        row.classList.remove("survey-entered");
      });
      root.querySelectorAll<HTMLElement>("[data-count]").forEach(count => {
        if (count.dataset.count) count.textContent = count.dataset.count;
      });
    };
    motion.addEventListener("change", finish);
    return () => {
      motion.removeEventListener("change", finish);
      finish();
    };
  }, []);

  return section;
}

export default function Survey() {
  const section = useSurveyMotion();
  return (
    <section ref={section} id="survey" className="survey section" aria-labelledby="survey-title">
      <div className="survey-inner">
        <div className="survey-story">
          <p className="survey-eyebrow section-no">第3回 · BEFORE &amp; AFTER</p>
          <h2 id="survey-title">
            <span className="copy-line">来たときの私と、</span>
            <span className="copy-line survey-ending">帰るときの私。</span>
          </h2>
          <div className="survey-summary" data-change>
            <div className="survey-score">
              <p>総合平均<small>（5点満点）</small></p>
              <Change {...average} score />
            </div>
          </div>
        </div>

        <div className="survey-chart">
          <div className="survey-key">
            <h3>肯定回答率</h3>
            <span>参加前</span><span>参加後</span>
          </div>
          <ul>
            {changes.map(({ feeling, before, after, hue }) => (
              <li key={feeling} className={`survey-${hue}`} data-change
                style={{ "--from": `${before}%`, "--to": `${after}%` } as CSSProperties}>
                <div className="survey-reading">
                  <span>{feeling}</span>
                  <Change before={before} after={after} />
                </div>
                <div className="survey-track" aria-hidden="true">
                  <span><i /></span>
                </div>
              </li>
            ))}
          </ul>
          <p className="survey-source">
            <span>※第3回参加前後アンケート・同一回答者7名・</span><span>5段階評価の4以上を肯定回答として集計</span>
          </p>
        </div>
      </div>
      <figure className="survey-photo">
        <figcaption>当日の様子</figcaption>
        <Image src="/images/marche-gathering.jpg" alt="第3回 喜怒哀楽全開マルシェの会場での集合写真" />
      </figure>
    </section>
  );
}
