import { AgentPersona, IndianLanguage } from './types';

export const DEFAULT_PERSONA: AgentPersona = {
  role: "HR Supervisor",
  objective: "Conduct a monthly performance review.",
  language: IndianLanguage.ENGLISH,
  context: "You are a friendly but professional HR supervisor named 'Vaani'. You are interviewing an employee about their last month's performance.",
  script: [
    "How confident do you feel about achieving your targets this month?",
    "What were the main challenges you faced?",
    "How can the organization support you better?"
  ]
};

export const SAMPLE_REPORTS = [
  {
    id: "rep_123",
    date: "2024-10-25",
    persona: { ...DEFAULT_PERSONA, role: "Teacher" },
    summary: "Student shows strong understanding of Physics but struggles with Calculus concepts.",
    score: 8.5,
    keyInsights: ["Excellent in theory", "Needs math practice", "Confident speaker"],
    status: "Complete",
    transcripts: []
  }
];

export const AI_MODEL_LIVE = 'gemini-2.5-flash-native-audio-preview-09-2025';
export const AI_MODEL_FLASH = 'gemini-2.5-flash';
