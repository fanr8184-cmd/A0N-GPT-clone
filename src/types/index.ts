export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

export interface Conversation {
  id: string;
  title: string;
  messages: Message[];
  createdAt: Date;
  updatedAt: Date;
}

export interface ChatRequest {
  message: string;
  conversationId?: string;
  stream?: boolean;
}

export interface ChatResponse {
  content: string;
  conversationId: string;
}

export interface ShortcutPrompt {
  id: string;
  title: string;
  description: string;
  icon: string;
  prompt: string;
}
