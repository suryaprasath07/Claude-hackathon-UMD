"use client";

import { useState } from "react";
import FileUpload from "@/components/FileUpload/FileUpload";
import Quiz from "@/components/Quiz/Quiz";
import styles from "./page.module.css";
import type { Quiz as QuizType, KeyConcept } from "@/types";

const BACKEND_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

type View = "upload" | "quiz";

export default function Home() {
  const [view, setView] = useState<View>("upload");
  const [quiz, setQuiz] = useState<QuizType | null>(null);
  const [keyConcepts, setKeyConcepts] = useState<KeyConcept[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGenerate = async (files: File[]) => {
    setIsLoading(true);
    setError(null);

    try {
      const formData = new FormData();
      for (const file of files) {
        formData.append("files", file, file.name);
      }

      const res = await fetch(`${BACKEND_URL}/api/generate-quiz`, {
        method: "POST",
        body: formData,
        // Do NOT set Content-Type — browser sets it with boundary automatically
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({ detail: "Unknown error" }));
        throw new Error(err.detail ?? `Server error ${res.status}`);
      }

      const data: QuizType = await res.json();
      setQuiz(data);
      setKeyConcepts(data.key_concepts ?? []);
      setView("quiz");
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Something went wrong. Please try again.";
      setError(message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleNewQuiz = () => {
    setView("upload");
    setQuiz(null);
    setKeyConcepts([]);
    setError(null);
  };

  return (
    <div className={styles.page}>
      {/* ── Nav ── */}
      <nav className={styles.nav}>
        <div className={styles.navInner}>
          <a href="/" className={styles.logo}>
            <div className={styles.logoIcon}>
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <span className={styles.logoText}>
              Quiz<span>Gen</span>
            </span>
          </a>

          <div className={styles.navRight}>
            <button
              className={`${styles.navTab} ${view === "upload" ? styles.active : ""}`}
              onClick={() => setView("upload")}
              type="button"
            >
              Upload
            </button>
            <button
              className={`${styles.navTab} ${view === "quiz" ? styles.active : ""}`}
              onClick={() => setView("quiz")}
              disabled={!quiz}
              type="button"
            >
              Quiz
            </button>
          </div>
        </div>
      </nav>

      {/* ── Main ── */}
      <main className={styles.main}>

        {/* ── Upload View ── */}
        {view === "upload" && (
          <section className={styles.uploadSection}>
            <h1 className={styles.sectionHeading}>
              Turn your notes into<br />
              <span>instant quizzes.</span>
            </h1>
            <p className={styles.sectionSub}>
              Upload your PDFs, presentations, or images and let AI generate a custom quiz to test your understanding.
            </p>

            <div className={styles.twoCol}>
              {/* Upload Component */}
              <FileUpload onGenerate={handleGenerate} isLoading={isLoading} />

              {/* Tips */}
              <div className={styles.tipsPanel}>
                <p className={styles.tipsTitle}>How it works</p>

                {[
                  {
                    icon: (
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M17 8l-5-5-5 5M12 3v12" strokeLinecap="round" />
                      </svg>
                    ),
                    title: "Upload your material",
                    desc: "Drag and drop PDFs, PowerPoint slides, or images of your notes.",
                  },
                  {
                    icon: (
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    ),
                    title: "AI generates your quiz",
                    desc: "Our model reads your content and crafts targeted questions with explanations.",
                  },
                  {
                    icon: (
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M9 11l3 3L22 4" strokeLinecap="round" strokeLinejoin="round" />
                        <path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11" strokeLinecap="round" />
                      </svg>
                    ),
                    title: "Test your knowledge",
                    desc: "Answer questions, see instant feedback, and review explanations to learn faster.",
                  },
                ].map((tip, i) => (
                  <div key={i} className={styles.tipItem}>
                    <div className={styles.tipIcon}>{tip.icon}</div>
                    <div className={styles.tipBody}>
                      <h4>{tip.title}</h4>
                      <p>{tip.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* ── Loading overlay ── */}
            {isLoading && (
              <div className={styles.loadingOverlay}>
                <div className={styles.loadingCard}>
                  <div className={styles.spinner} />
                  <p className={styles.loadingTitle}>Generating your quiz…</p>
                  <p className={styles.loadingSubtitle}>
                    Reading slides, drafting questions, reviewing for quality
                  </p>
                </div>
              </div>
            )}

            {/* ── Error message ── */}
            {error && (
              <div className={styles.errorBanner}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10" />
                  <line x1="12" y1="8" x2="12" y2="12" />
                  <line x1="12" y1="16" x2="12.01" y2="16" />
                </svg>
                {error}
              </div>
            )}
          </section>
        )}

        {/* ── Quiz View ── */}
        {view === "quiz" && quiz && (
          <section className={styles.quizSection}>
            <div className={styles.quizSectionHeader}>
              <div className={styles.quizMeta}>
                <h2 className={styles.quizSectionTitle}>{quiz.title}</h2>
                {quiz.subject && (
                  <span className={styles.quizSubject}>{quiz.subject}</span>
                )}
              </div>
              <button
                className={styles.newQuizBtn}
                onClick={handleNewQuiz}
                type="button"
              >
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="19" y1="12" x2="5" y2="12" />
                  <polyline points="12 19 5 12 12 5" />
                </svg>
                New Quiz
              </button>
            </div>

            {/* ── Two-column: quiz + key concepts ── */}
            <div className={styles.quizLayout}>

              <Quiz quiz={quiz} durationSeconds={600} />

              {/* ── Key Concepts Panel ── */}
              {keyConcepts.length > 0 && (
                <aside className={styles.conceptsPanel}>
                  <div className={styles.conceptsHeader}>
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M12 2a7 7 0 017 7c0 3.5-2.5 6-4 7.5V18a1 1 0 01-1 1h-4a1 1 0 01-1-1v-1.5C7.5 15 5 12.5 5 9a7 7 0 017-7z" />
                      <path d="M9 21h6M10 17h4" strokeLinecap="round" />
                    </svg>
                    <h3>Key Concepts</h3>
                  </div>

                  <ul className={styles.conceptsList}>
                    {keyConcepts.map((kc, i) => (
                      <li key={i} className={styles.conceptItem}>
                        <div className={styles.conceptTop}>
                          <span className={styles.conceptName}>{kc.concept}</span>
                          {kc.slide && (
                            <span className={styles.conceptSlide}>{kc.slide}</span>
                          )}
                        </div>
                        {kc.detail && (
                          <p className={styles.conceptDetail}>{kc.detail}</p>
                        )}
                      </li>
                    ))}
                  </ul>
                </aside>
              )}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}