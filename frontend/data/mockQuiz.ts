import type { Quiz } from "@/types";

export const MOCK_QUIZ: Quiz = {
  title: "Introduction to Machine Learning",
  subject: "Artificial Intelligence · Chapter 3",
  questions: [
    {
      id: 1,
      question: "What does 'supervised learning' mean in machine learning?",
      options: [
        "The model learns without any labels",
        "The model learns from labeled training data",
        "The model is supervised by a human at all times",
        "The model creates its own labels autonomously",
      ],
      correct: 1,
      explanation:
        "Supervised learning uses labeled datasets to train algorithms that classify data or predict outcomes accurately.",
    },
    {
      id: 2,
      question: "Which of the following is NOT a recognized type of machine learning?",
      options: [
        "Supervised Learning",
        "Unsupervised Learning",
        "Reinforcement Learning",
        "Instructed Learning",
      ],
      correct: 3,
      explanation:
        "'Instructed Learning' is not a recognized type. The three main paradigms are supervised, unsupervised, and reinforcement learning.",
    },
    {
      id: 3,
      question: "What is overfitting in the context of machine learning?",
      options: [
        "The model performs well on both training and test sets",
        "The model is too simple to capture underlying patterns",
        "The model memorizes training noise and generalizes poorly",
        "The model trains for too few epochs",
      ],
      correct: 2,
      explanation:
        "Overfitting occurs when a model learns the training data—including its noise—so well that it fails on unseen examples.",
    },
    {
      id: 4,
      question: "Which algorithm is commonly used for classification tasks?",
      options: [
        "Linear Regression",
        "K-Means Clustering",
        "Random Forest",
        "Principal Component Analysis",
      ],
      correct: 2,
      explanation:
        "Random Forest is an ensemble classifier that builds multiple decision trees and merges their results for more accurate and stable predictions.",
    },
    {
      id: 5,
      question: "What is the role of a loss function during neural network training?",
      options: [
        "It defines the network's architecture",
        "It measures the difference between predictions and actual values",
        "It determines the number of hidden layers",
        "It stores the trained model weights",
      ],
      correct: 1,
      explanation:
        "A loss function quantifies how far the model's predictions are from the true labels, guiding weight updates during optimization.",
    },
    {
      id: 6,
      question: "What does gradient descent optimize during model training?",
      options: [
        "The number of training examples used",
        "The model's loss by iteratively adjusting weights",
        "The overall dataset size",
        "The choice of activation functions",
      ],
      correct: 1,
      explanation:
        "Gradient descent minimizes the loss function by updating model weights step by step in the direction opposite to the gradient.",
    },
  ],
};