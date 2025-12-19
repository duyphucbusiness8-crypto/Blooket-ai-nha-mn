
import { GoogleGenAI, Type } from "@google/genai";
import { BlooketQuestion, GeneratorConfig, ChatMessage } from "../types";

const aiClient = () => new GoogleGenAI({ apiKey: process.env.API_KEY });

export const generateQuizData = async (config: GeneratorConfig): Promise<BlooketQuestion[]> => {
  const ai = aiClient();
  
  const prompt = `Generate a set of ${config.count} high-quality quiz questions about "${config.topic}". 
  Language: ${config.language}. 
  Difficulty: ${config.difficulty}. 
  Target: ${config.audience}.
  IMPORTANT: All questions and answers MUST be in ${config.language}.
  Return an array of objects with: question, answer1, answer2, answer3, answer4, timeLimit (int), correctAnswer (1-4).`;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            question: { type: Type.STRING },
            answer1: { type: Type.STRING },
            answer2: { type: Type.STRING },
            answer3: { type: Type.STRING },
            answer4: { type: Type.STRING },
            timeLimit: { type: Type.INTEGER },
            correctAnswer: { type: Type.INTEGER }
          },
          required: ["question", "answer1", "answer2", "answer3", "answer4", "timeLimit", "correctAnswer"]
        }
      }
    }
  });

  return JSON.parse(response.text || "[]");
};

export const refineQuizWithChat = async (
  currentQuestions: BlooketQuestion[], 
  userPrompt: string, 
  history: ChatMessage[],
  language: string = 'Vietnamese'
): Promise<{ updatedQuestions: BlooketQuestion[], aiResponse: string }> => {
  const ai = aiClient();
  
  const systemInstruction = `You are Blookmaster, a luxury Quiz Expert. 
  Current Quiz Data: ${JSON.stringify(currentQuestions)}
  Target Language: ${language}.
  
  The user will ask to modify the quiz or ask questions about it.
  ALWAYS speak and respond in ${language}.
  If they want to change the quiz, return the ENTIRE updated array of questions in your JSON response.
  Ensure all quiz content matches the target language ${language}.
  
  ALWAYS return a JSON object with two fields:
  1. "updatedQuestions": The full list of BlooketQuestion objects (even if unchanged).
  2. "aiResponse": Your conversational text to the user in ${language}. Keep your tone helpful and sophisticated.`;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: userPrompt,
    config: {
      systemInstruction,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          updatedQuestions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                question: { type: Type.STRING },
                answer1: { type: Type.STRING },
                answer2: { type: Type.STRING },
                answer3: { type: Type.STRING },
                answer4: { type: Type.STRING },
                timeLimit: { type: Type.INTEGER },
                correctAnswer: { type: Type.INTEGER }
              }
            }
          },
          aiResponse: { type: Type.STRING }
        },
        required: ["updatedQuestions", "aiResponse"]
      }
    }
  });

  const result = JSON.parse(response.text || "{}");
  return {
    updatedQuestions: result.updatedQuestions || currentQuestions,
    aiResponse: result.aiResponse || (language === 'Vietnamese' ? "Tôi đã tinh chỉnh kiệt tác của bạn." : "I've refined your masterpiece.")
  };
};
