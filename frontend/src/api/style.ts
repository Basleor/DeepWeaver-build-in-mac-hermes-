import client from "./client";

export interface VocabularyPreference {
  word: string;
  frequency: string;
  category: string;
}

export interface SentencePattern {
  pattern: string;
  description: string;
  usage_frequency: string;
}

export interface RhetoricalDevice {
  device: string;
  description: string;
  examples: string[];
}

export interface EmotionalSpectrum {
  dominant_emotion: string;
  secondary_emotions: string[];
  emotional_range: string;
}

export interface EvolutionPoint {
  period: string;
  observation: string;
}

export interface StyleReport {
  vocabulary_preferences: VocabularyPreference[];
  sentence_patterns: SentencePattern[];
  rhetorical_devices: RhetoricalDevice[];
  emotional_spectrum: EmotionalSpectrum;
  evolution_timeline: EvolutionPoint[];
  overall_style_summary: string;
}

export async function analyzeStyle(): Promise<StyleReport> {
  const { data } = await client.get("/style/analyze");
  return data;
}
