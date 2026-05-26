import client from "./client";

export interface Question {
  question: string;
  dimension: string;
  guidance: string;
}

export interface EmotionDimension {
  name: string;
  intensity: number;
  description: string;
}

export interface EmotionResponse {
  keywords: string;
  guiding_questions: Question[];
  emotion_dimensions: EmotionDimension[];
}

export async function mineEmotion(keywords: string): Promise<EmotionResponse> {
  const { data } = await client.post("/emotion/mine", { keywords });
  return data;
}
