export interface ChatMessage {
  id: string;
  sender: 'user' | 'coach';
  text: string;
  timestamp: string; // ISO string
  suggestedQuestions?: string[];
  actionLink?: {
    tab: 'dashboard' | 'activities' | 'recovery' | 'planner' | 'goal' | 'coach' | 'gear';
    label: string;
  };
}
