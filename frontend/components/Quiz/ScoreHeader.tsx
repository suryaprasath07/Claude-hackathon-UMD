"use client";

import { useEffect, useState } from "react";
import type { Quiz } from "@/types";
import styles from "./ScoreHeader.module.css";

// ── Types ─────────────────────────────────────────────────────────────────────
interface GradeInfo {
  letter: string;
  color: string;
}

interface ScoreHeaderProps {
  quiz: Quiz;
  score: number;
  answered: number;
  /** Duration in seconds (default: 10 min) */
  durationSeconds?: number;
  /** Called when the timer reaches zero */
  onTimeUp?: () => void;
}

// ── Helpers ───────────────────────────────────────────────────────────────────
function getGrade(pct: number, answered: number, total: number): GradeInfo {
  if (answered < total) return { letter: "—", color: "#64748b" };
  if (pct >= 90) return { letter: "A", color: "#22c55e" };
  if (pct >= 75) return { letter: "B", color: "#84cc16" };
  if (pct >= 60) return { letter: "C", color: "#f59e0b" };
  return { letter: "F", color: "#ef4444" };
}

function formatTime(seconds: number): string {
  const m = String(Math.floor(seconds / 60)).padStart(2, "0");
  const s = String(seconds % 60).padStart(2, "0");
  return `${m}:${s}`;
}

// ── Component ─────────────────────────────────────────────────────────────────
export default function ScoreHeader({
  quiz,
  score,
  answered,
  durationSeconds = 600,
  onTimeUp,
}: ScoreHeaderProps) {
  const total = quiz.questions.length;
  const pct = total > 0 ? Math.round((score / total) * 100) : 0;
  const answeredPct = total > 0 ? (answered / total) * 100 : 0;
  const grade = getGrade(pct, answered, total);

  const [timeLeft, setTimeLeft] = useState(durationSeconds);

  useEffect(() => {
    if (timeLeft <= 0) {
      onTimeUp?.();
      return;
    }
    const id = setInterval(() => setTimeLeft((t) => t - 1), 1000);
    return () => clearInterval(id);
  }, [timeLeft, onTimeUp]);

  const timerUrgent = timeLeft <= 60;

  return (
    <header className={styles.header}>
      {/* ── Top Row ── */}
      <div className={styles.topRow}>
        {/* Meta */}
        <div className={styles.meta}>
          <div className={styles.quizBadge}>
            <svg width="8" height="8" viewBox="0 0 8 8" fill="currentColor">
              <circle cx="4" cy="4" r="4" />
            </svg>
            Quiz in progress
          </div>
          <h1 className={styles.quizTitle}>{quiz.title}</h1>
          <p className={styles.quizSubject}>{quiz.subject}</p>
        </div>

        {/* Stat Cards */}
        <div className={styles.stats}>
          {/* Grade */}
          <div
            className={`${styles.statCard} ${styles.gradeCard}`}
            style={{ "--grade-color": grade.color } as React.CSSProperties}
          >
            <span className={`${styles.statValue} ${styles.gradeLetter}`}>
              {grade.letter}
            </span>
            <span className={styles.statLabel}>Grade</span>
          </div>

          {/* Score */}
          <div className={styles.statCard}>
            <span className={styles.statValue}>
              {score}
              <span className={styles.statDenom}>/{total}</span>
            </span>
            <span className={styles.statLabel}>Score</span>
          </div>

          {/* Accuracy */}
          <div className={styles.statCard}>
            <span className={styles.statValue}>
              {answered < total ? "—" : `${pct}%`}
            </span>
            <span className={styles.statLabel}>Accuracy</span>
          </div>

          {/* Timer */}
          <div
            className={`${styles.statCard} ${styles.timerCard} ${
              timerUrgent ? styles.timerUrgent : ""
            }`}
          >
            <span className={styles.statValue}>{formatTime(timeLeft)}</span>
            <span className={styles.statLabel}>Time Left</span>
          </div>
        </div>
      </div>

      {/* ── Progress Bar ── */}
      <div className={styles.progressRow}>
        <div className={styles.progressTrack}>
          <div
            className={styles.progressFill}
            style={{ width: `${answeredPct}%` }}
            role="progressbar"
            aria-valuenow={answered}
            aria-valuemin={0}
            aria-valuemax={total}
          />
        </div>
        <span className={styles.progressLabel}>
          <strong>{answered}</strong> of {total} answered
        </span>
      </div>
    </header>
  );
}