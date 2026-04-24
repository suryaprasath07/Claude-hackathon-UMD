"use client";

import { useState, useCallback } from "react";
import type { Quiz as QuizType, AnswerRecord } from "@/types";
import ScoreHeader from "./ScoreHeader";
import QuestionCard from "./QuestionCard";
import styles from "./Quiz.module.css";

// ── Types ─────────────────────────────────────────────────────────────────────
interface QuizProps {
  quiz: QuizType;
  /** Duration in seconds (default: 10 min) */
  durationSeconds?: number;
}

// ── Component ─────────────────────────────────────────────────────────────────
export default function Quiz({ quiz, durationSeconds = 600 }: QuizProps) {
  const [answers, setAnswers] = useState<Map<number, AnswerRecord>>(new Map());
  const [isComplete, setIsComplete] = useState(false);
  const [timerKey, setTimerKey] = useState(0); // bump to reset timer

  const score = Array.from(answers.values()).filter((a) => a.isCorrect).length;
  const answered = answers.size;
  const total = quiz.questions.length;

  const handleAnswer = useCallback(
    (questionId: number, selectedIndex: number, isCorrect: boolean) => {
      setAnswers((prev) => {
        const next = new Map(prev);
        next.set(questionId, { questionId, selectedIndex, isCorrect });

        // Mark complete when all questions are answered
        if (next.size === total) setIsComplete(true);

        return next;
      });
    },
    [total]
  );

  const handleRetry = () => {
    setAnswers(new Map());
    setIsComplete(false);
    setTimerKey((k) => k + 1);
  };

  const pct = total > 0 ? Math.round((score / total) * 100) : 0;

  const getCompletionMessage = () => {
    if (pct >= 90) return { emoji: "🏆", title: "Outstanding!", sub: "You've mastered this material." };
    if (pct >= 75) return { emoji: "🎯", title: "Great Work!", sub: "Solid understanding across the board." };
    if (pct >= 60) return { emoji: "📚", title: "Keep Going!", sub: "Review the explanations and try again." };
    return { emoji: "💪", title: "Don't Give Up!", sub: "Study the material and take another shot." };
  };

  const msg = getCompletionMessage();

  return (
    <div className={styles.quiz}>
      {/* ── Score Header ── */}
      <ScoreHeader
        key={timerKey}
        quiz={quiz}
        score={score}
        answered={answered}
        durationSeconds={durationSeconds}
        onTimeUp={() => setIsComplete(true)}
      />

      {/* ── Completion Banner ── */}
      {isComplete && (
        <div className={styles.completionBanner}>
          <span className={styles.completionEmoji}>{msg.emoji}</span>
          <h2 className={styles.completionTitle}>{msg.title}</h2>
          <p className={styles.completionSub}>
            You scored <strong>{score}/{total}</strong> ({pct}%) — {msg.sub}
          </p>
          <div className={styles.completionActions}>
            <button className={styles.retryBtn} onClick={handleRetry} type="button">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M3 12a9 9 0 019-9 9 9 0 016.36 2.64L21 9" strokeLinecap="round" />
                <path d="M21 3v6h-6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Try Again
            </button>
            <button className={styles.reviewBtn} onClick={() => setIsComplete(false)} type="button">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
              Review Answers
            </button>
          </div>
        </div>
      )}

      {/* ── Question Cards ── */}
      <div className={styles.questionList}>
        {quiz.questions.map((q, i) => {
          const record = answers.get(q.id) ?? null;
          return (
            <QuestionCard
              key={q.id}
              question={q}
              index={i}
              total={total}
              selectedIndex={record?.selectedIndex ?? null}
              isAnswered={record !== null}
              onAnswer={handleAnswer}
            />
          );
        })}
      </div>
    </div>
  );
}