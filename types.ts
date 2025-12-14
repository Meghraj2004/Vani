export enum AppMode {
  ADMIN = 'ADMIN',
  USER = 'USER',
  SESSION = 'SESSION',
  REPORT = 'REPORT'
}

export enum IndianLanguage {
  ENGLISH = 'English',
  HINDI = 'Hindi',
  MARATHI = 'Marathi',
  TAMIL = 'Tamil',
  TELUGU = 'Telugu',
  BENGALI = 'Bengali',
  KANNADA = 'Kannada',
  GUJARATI = 'Gujarati'
}

export interface AgentPersona {
  role: string;
  objective: string;
  language: IndianLanguage;
  script: string[];
  context: string;
}

export interface TranscriptItem {
  sender: 'user' | 'ai';
  text: string;
  timestamp: number;
}

export interface SessionReport {
  id: string;
  date: string;
  persona: AgentPersona;
  transcripts: TranscriptItem[];
  summary: string;
  score?: number;
  keyInsights: string[];
  status: 'Complete' | 'Incomplete';
}

export interface AudioVisualizerState {
  isRecording: boolean;
  volume: number;
}
