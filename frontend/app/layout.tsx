import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "QuizGen — AI-Powered Study Tool",
  description: "Upload your study materials and generate quizzes instantly.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}