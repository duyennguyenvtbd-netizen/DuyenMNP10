
export enum ActivityType {
  Picture = 'Giao tiếp hình ảnh',
  Emotion = 'Nhận diện cảm xúc',
  Speech = 'Luyện nói',
  Conversation = 'Hội thoại',
}

export interface ProgressEntry {
  type: ActivityType;
  value: string;
  timestamp: Date;
}

export interface ChatMessage {
    sender: 'user' | 'bot';
    text: string;
}
