
export interface BlooketQuestion {
  question: string;
  answer1: string;
  answer2: string;
  answer3: string;
  answer4: string;
  timeLimit: number;
  correctAnswer: number;
}

export interface GeneratorConfig {
  topic: string;
  count: number;
  difficulty: 'easy' | 'medium' | 'hard';
  audience: string;
  language: 'Vietnamese' | 'English';
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}

export type AppTheme = 'imperial' | 'neko' | 'material' | 'midnight' | 'custom';
