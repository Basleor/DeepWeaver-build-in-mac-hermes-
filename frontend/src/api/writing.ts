import client from "./client";

export interface Writing {
  id: string;
  title: string;
  content: string;
  anchor_ids: string[];
  created_at: string;
  updated_at: string;
}

export interface Suggestion {
  type: string;
  original: string;
  suggested: string;
  reason: string;
}

export interface ContaminationFlag {
  text: string;
  source_hint: string;
  confidence: number;
}

export interface GuardResponse {
  originality_score: number;
  suggestions: Suggestion[];
  contamination_flags: ContaminationFlag[];
}

export type WritingCreate = Pick<Writing, "title" | "content" | "anchor_ids">;
export type WritingUpdate = Partial<WritingCreate>;

export async function fetchWritings(): Promise<Writing[]> {
  const { data } = await client.get("/writing");
  return data;
}

export async function fetchWriting(id: string): Promise<Writing> {
  const { data } = await client.get(`/writing/${id}`);
  return data;
}

export async function createWriting(payload: WritingCreate): Promise<Writing> {
  const { data } = await client.post("/writing", payload);
  return data;
}

export async function updateWriting(id: string, payload: WritingUpdate): Promise<Writing> {
  const { data } = await client.put(`/writing/${id}`, payload);
  return data;
}

export async function deleteWriting(id: string): Promise<void> {
  await client.delete(`/writing/${id}`);
}

export async function guardWriting(content: string, anchor_ids: string[] = []): Promise<GuardResponse> {
  const { data } = await client.post("/writing/guard", { content, anchor_ids });
  return data;
}
