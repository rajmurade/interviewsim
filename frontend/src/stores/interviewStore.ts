import { create } from 'zustand'
import type { Evaluation, InterviewSession, QuestionPublic } from '../types/api'

interface InterviewState {
  session: InterviewSession | null
  currentQuestion: QuestionPublic | null
  lastEvaluation: Evaluation | null
  evaluationUnavailable: boolean
  answeredCount: number
  pending: boolean
  setSession: (session: InterviewSession | null) => void
  setCurrentQuestion: (question: QuestionPublic | null) => void
  setLastEvaluation: (evaluation: Evaluation | null) => void
  setEvaluationUnavailable: (unavailable: boolean) => void
  incrementAnswered: () => void
  seedAnsweredCount: (count: number) => void
  setPending: (pending: boolean) => void
  reset: () => void
}

const initialState = {
  session: null,
  currentQuestion: null,
  lastEvaluation: null,
  evaluationUnavailable: false,
  answeredCount: 0,
  pending: false,
}

export const useInterviewStore = create<InterviewState>((set) => ({
  ...initialState,
  setSession: (session) => set({ session }),
  setCurrentQuestion: (currentQuestion) => set({ currentQuestion }),
  setLastEvaluation: (lastEvaluation) => set({ lastEvaluation }),
  setEvaluationUnavailable: (evaluationUnavailable) => set({ evaluationUnavailable }),
  incrementAnswered: () => set((state) => ({ answeredCount: state.answeredCount + 1 })),
  seedAnsweredCount: (count) =>
    set((state) => ({ answeredCount: Math.max(state.answeredCount, count) })),
  setPending: (pending) => set({ pending }),
  reset: () => set(initialState),
}))
