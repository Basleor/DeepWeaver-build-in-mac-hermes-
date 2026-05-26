import client from "./client";

export interface Framework {
  name: string;
  description: string;
  structure: string;
  tone: string;
  suitability: string;
}

export interface FrameworkResponse {
  idea: string;
  frameworks: Framework[];
}

export async function generateFrameworks(idea: string): Promise<FrameworkResponse> {
  const { data } = await client.post("/frameworks/generate", { idea });
  return data;
}
