export interface QuizOption {
  id: number;
  text: string;
}

export interface QuizQuestion {
  id: number;
  question: string;
  options: string[];
  correct: number; // index of correct option
  explanation: string;
}

// Added: matches backend QuizResponse.key_concepts
export interface KeyConcept {
  slide: string | null;
  concept: string;
  detail: string | null;
}

export interface Quiz {
  title: string;
  subject: string;
  questions: QuizQuestion[];
  key_concepts?: KeyConcept[]; // optional — not used by Quiz.tsx, just page.tsx
}

export interface AnswerRecord {
  questionId: number;
  selectedIndex: number;
  isCorrect: boolean;
}

export type OptionState = "idle" | "correct" | "wrong" | "missed";

export interface FileEntry {
  id: string;
  file: File;
  preview: string | null;
}

export type AcceptedMimeType =
  | "application/pdf"
  | "application/vnd.ms-powerpoint"
  | "application/vnd.openxmlformats-officedocument.presentationml.presentation"
  | "image/jpeg"
  | "image/png"
  | "image/webp";

export interface FileTypeInfo {
  label: string;
  ext: string;
}