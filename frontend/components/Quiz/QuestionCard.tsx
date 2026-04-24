"use client";

import type { QuizQuestion, OptionState } from "@/types";
import styles from "./QuestionCard.module.css";

// ── Constants ─────────────────────────────────────────────────────────────────
const OPTION_LETTERS = ["A", "B", "C", "D", "E"] as const;

// ── Types ─────────────────────────────────────────────────────────────────────
interface QuestionCardProps {
  question: QuizQuestion;
  index: number;
  total: number;
  selectedIndex: number | null;
  isAnswered: boolean;
  onAnswer: (questionId: number, selectedIndex: number, isCorrect: boolean) => void;
}

// ── Helpers ───────────────────────────────────────────────────────────────────
function getOptionState(
  optIndex: number,
  selectedIndex: number | null,
  correctIndex: number,
  isAnswered: boolean
): OptionState {
  if (!isAnswered) return "idle";
  if (optIndex === correctIndex) return "correct";
  if (optIndex === selectedIndex) return "wrong";
  return "missed";
}

function getStatusPillContent(selectedIndex: number | null, correctIndex: number) {
  if (selectedIndex === null) return null;
  return selectedIndex === correctIndex
    ? { label: "Correct", cls: styles.correct }
    : { label: "Incorrect", cls: styles.wrong };
}

// ── Icons ─────────────────────────────────────────────────────────────────────
function CheckIcon() {
  return (
    <svg
      className={styles.optionIcon}
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="#22c55e"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

function XIcon() {
  return (
    <svg
      className={styles.optionIcon}
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="#ef4444"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}

// ── Component ─────────────────────────────────────────────────────────────────
export default function QuestionCard({
  question,
  index,
  total,
  selectedIndex,
  isAnswered,
  onAnswer,
}: QuestionCardProps) {
  const pill = getStatusPillContent(selectedIndex, question.correct);

  const handleSelect = (optIndex: number) => {
    if (isAnswered) return;
    onAnswer(question.id, optIndex, optIndex === question.correct);
  };

  return (
    <article className={styles.card}>
      {/* ── Card Header ── */}
      <div className={styles.cardHeader}>
        <span className={styles.questionIndex}>
          Question <span>{index + 1}</span> / {total}
        </span>

        {pill ? (
          <span className={`${styles.statusPill} ${pill.cls}`}>
            {pill.label === "Correct" ? (
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                <polyline points="20 6 9 17 4 12" />
              </svg>
            ) : (
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            )}
            {pill.label}
          </span>
        ) : (
          <span className={`${styles.statusPill} ${styles.unanswered}`}>
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <circle cx="12" cy="12" r="10" />
              <path d="M12 8v4l2 2" strokeLinecap="round" />
            </svg>
            Unanswered
          </span>
        )}
      </div>

      {/* ── Question Text ── */}
      <p className={styles.questionText}>{question.question}</p>

      {/* ── Options ── */}
      <div className={styles.options} role="radiogroup" aria-label="Answer options">
        {question.options.map((optText, optIndex) => {
          const state = getOptionState(optIndex, selectedIndex, question.correct, isAnswered);

          return (
            <button
              key={optIndex}
              className={`${styles.option} ${isAnswered ? styles.answered : ""} ${
                state !== "idle" ? styles[state] : ""
              }`}
              onClick={() => handleSelect(optIndex)}
              disabled={isAnswered}
              role="radio"
              aria-checked={selectedIndex === optIndex}
              aria-label={`Option ${OPTION_LETTERS[optIndex]}: ${optText}`}
            >
              <span className={styles.optionLetter}>
                {OPTION_LETTERS[optIndex]}
              </span>
              <span className={styles.optionText}>{optText}</span>
              {state === "correct" && <CheckIcon />}
              {state === "wrong" && <XIcon />}
            </button>
          );
        })}
      </div>

      {/* ── Explanation ── */}
      {isAnswered && (
        <div className={styles.explanation} role="note">
          <svg
            className={styles.explanationIcon}
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
          <p>
            <strong>Explanation</strong>
            {question.explanation}
          </p>
        </div>
      )}
    </article>
  );
}