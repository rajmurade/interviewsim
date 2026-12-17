// Mirrors the FastAPI response schemas. Keep field names identical.

export const JOB_ROLES = [
  'python',
  'frontend',
  'backend',
  'fullstack',
  'data_analyst',
  'data_scientist',
  'ml_engineer',
] as const
export type JobRole = (typeof JOB_ROLES)[number]

export const EXPERIENCE_LEVELS = ['beginner', 'intermediate', 'advanced'] as const
export type ExperienceLevel = (typeof EXPERIENCE_LEVELS)[number]

export const INTERVIEW_TYPES = [
  'technical',
  'hr',
  'behavioural',
  'coding',
  'mixed',
] as const
export type InterviewType = (typeof INTERVIEW_TYPES)[number]

export const DIFFICULTIES = ['easy', 'medium', 'hard', 'adaptive'] as const
export type Difficulty = (typeof DIFFICULTIES)[number]

export const DURATIONS = [10, 20, 30, 45] as const
export type Duration = (typeof DURATIONS)[number]

export const MODES = ['text', 'voice'] as const
export type Mode = (typeof MODES)[number]

export interface InterviewSession {
  session_id: number
  user_id: number | null
  job_role: string
  experience_level: string
  interview_type: string
  difficulty: string
  duration: number
  mode: string
  status: string
  started_at: string | null
  completed_at: string | null
}

export interface InterviewSessionCreate {
  job_role: JobRole
  experience_level: ExperienceLevel
  interview_type: InterviewType
  difficulty: Difficulty
  duration: Duration
  mode: Mode
}

export interface Health {
  status: string
  llm_configured: boolean
}

export interface User {
  user_id: number
  name: string
  email: string
  created_at: string
}

export interface AuthToken {
  access_token: string
  token_type: string
}

export interface QuestionPublic {
  question_id: number
  question_text: string
  topic: string
  difficulty: string
  category: string
}

export interface ResponseSubmitResult {
  response_id: number
}

export interface EvaluationScores {
  correctness: number
  understanding: number
  completeness: number
  reasoning: number
  practical_application: number
  communication: number
}

export interface Evaluation {
  evaluation_id: number
  response_id: number
  correctness_score: number
  understanding_score: number
  completeness_score: number
  reasoning_score: number
  practical_application_score: number
  communication_score: number
  correct_concepts: string[]
  missing_concepts: string[]
  incorrect_claims: string[]
  understanding_level: string
  next_action: string
  follow_up_question: string | null
  feedback: string
  /** POST only: the interviewer's spoken reaction. GET returns null. */
  interviewer_reply: string | null
  /** POST only: the model's next topic. GET returns null. */
  topic: string | null
}

export interface ReportOverall {
  total_score: number
  questions_answered: number
  questions_evaluated: number
  questions_planned: number
  completed: boolean
  summary: string
}

export interface ReportTechnical {
  correctness: number
  conceptual_understanding: number
  problem_solving: number
}

export interface ReportCommunication {
  communication: number
}

export interface ReportTopicDetail {
  topic: string
  answers: number
  avg: number
}

export interface ReportTopicAnalysis {
  details: ReportTopicDetail[]
  strong: string[]
  needs_revision: string[]
}

export interface ReportAnswerScores {
  correctness: number
  understanding: number
  completeness: number
  reasoning: number
  practical_application: number
  communication: number
}

export interface ReportAnswerLevel {
  question_text: string
  response_text: string | null
  feedback: string | null
  missing_concepts: string[]
  // Optional: not emitted by the report endpoint today, rendered when present.
  correct_concepts?: string[]
  incorrect_concepts?: string[]
  incorrect_claims?: string[]
  interviewer_reply?: string | null
  next_action: string | null
  scores: ReportAnswerScores | null
}

export interface Report {
  overall: ReportOverall
  technical: ReportTechnical
  communication: ReportCommunication
  topic_analysis: ReportTopicAnalysis
  answer_level: ReportAnswerLevel[]
  recommended_practice: string[]
  disclaimer: string
}

export interface PerformanceTotals {
  sessions: number
  completed: number
  in_progress: number
  answers: number
  evaluated: number
}

export interface PerformanceTopic {
  topic: string
  answers: number
  avg: number
}

export interface PerformanceSession {
  session_id: number
  interview_type: string
  difficulty: string
  status: string
  date: string | null
  answered: number
  planned: number
  evaluated: number
  average: number | null
}

export interface Performance {
  totals: PerformanceTotals
  overall_average: number | null
  topics: PerformanceTopic[]
  strong_topics: string[]
  weak_topics: string[]
  sessions: PerformanceSession[]
}
