import { GoogleGenAI, Chat, GenerateContentResponse, Modality } from "@google/genai";

const API_KEY = process.env.API_KEY;
if (!API_KEY) {
  throw new Error("API_KEY environment variable not set");
}

const ai = new GoogleGenAI({ apiKey: API_KEY });

let chat: Chat | null = null;

export const geminiService = {
  async analyzeEmotionFromImage(base64Image: string): Promise<{ emotion: string; suggestion: string }> {
    const prompt = `Phân tích cảm xúc của đứa trẻ trong hình ảnh. Trả lời bằng một đối tượng JSON có các khóa "emotion" (bằng tiếng Anh: 'happy', 'sad', 'angry', 'surprised', 'neutral') và "suggestion" (bằng tiếng Việt).
- Nếu trẻ đang nhe răng cười, hãy xác định cảm xúc là 'happy' và phần 'suggestion' phải là một câu giải thích như: 'Con đang cười rất tươi, khoe cả những chiếc răng xinh nữa! Trông con thật là vui vẻ!'
- Nếu trẻ đang cau mày, nhăn nhó, hãy xác định cảm xúc là 'angry' và phần 'suggestion' phải là một câu giải thích như: 'Ôi, con đang cau mày lại. Có phải con đang cảm thấy tức giận không?'
- Nếu trẻ có vẻ mặt buồn bã, miệng trề xuống, hãy xác định cảm xúc là 'sad' và phần 'suggestion' phải là một câu giải thích như: 'Trông con có vẻ đang buồn. Có chuyện gì làm con không vui à?'
- Đối với các cảm xúc khác hoặc không rõ ràng, hãy đưa ra một câu trả lời thân thiện. Ví dụ: "Cô thấy cảm xúc của con rồi."`;
    try {
        const imagePart = {
            inlineData: {
                mimeType: 'image/jpeg',
                data: base64Image,
            },
        };
        const textPart = { text: prompt };
        
        const response: GenerateContentResponse = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: { parts: [imagePart, textPart] },
        });

        // Fix: Simplify JSON parsing and handle potential undefined text.
        const jsonString = response.text?.replace(/```json|```/g, '').trim();
        if (jsonString) {
          const result = JSON.parse(jsonString);
          return result;
        }
        throw new Error("Empty response from Gemini");
    } catch (error) {
        console.error("Error analyzing emotion:", error);
        const errorString = String(error);
        if (errorString.includes("INVALID_ARGUMENT") || errorString.includes("Unable to process input image")) {
            return { emotion: "unknown", suggestion: "Không thể phân tích được ảnh. Con thử chụp lại ở nơi sáng hơn nhé." };
        }
        return { emotion: "unknown", suggestion: "Cô chưa hiểu rõ cảm xúc của con. Con thử lại nhé." };
    }
  },
  
  initializeChat(): void {
    if (!chat) {
        chat = ai.chats.create({
            model: 'gemini-2.5-flash',
            config: {
                systemInstruction: 'Bạn là một người bạn robot thân thiện tên là "Bé Bot", đang nói chuyện với một đứa trẻ 3-6 tuổi mắc chứng tự kỷ. Hãy sử dụng những câu rất ngắn, đơn giản bằng tiếng Việt. Đặt những câu hỏi dễ dàng để khuyến khích trẻ nói chuyện. Hãy thật kiên nhẫn và đáng yêu.',
            },
        });
    }
  },

  async sendChatMessage(message: string): Promise<string> {
    if (!chat) {
        this.initializeChat();
    }
    try {
        const response = await (chat as Chat).sendMessage({ message });
        // Fix: response.text can be undefined, provide a fallback.
        return response.text ?? "Bé Bot không nghe rõ, con nói lại được không?";
    } catch (error) {
        console.error("Error sending chat message:", error);
        return "Bé Bot đang nghỉ một chút, con chờ nhé.";
    }
  },
  
  async textToSpeech(text: string): Promise<string | null> {
    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash-preview-tts",
            contents: [{ parts: [{ text }] }],
            config: {
                responseModalities: [Modality.AUDIO],
                speechConfig: {
                    voiceConfig: {
                        prebuiltVoiceConfig: { voiceName: 'Kore' },
                    },
                },
            },
        });

        const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
        return base64Audio || null;
    } catch (error) {
        console.error("Error with text-to-speech:", error);
        return null;
    }
  }
};