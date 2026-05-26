import client from "./client";

export interface Anchor {
  id: string;
  title: string;
  content: string;
  keywords: string[];
  emotional_tags: string[];
  created_at: string;
  updated_at: string;
}

export type AnchorCreate = Pick<Anchor, "title" | "content" | "keywords" | "emotional_tags">;
export type AnchorUpdate = Partial<AnchorCreate>;

export async function fetchAnchors(): Promise<Anchor[]> {
  const { data } = await client.get("/anchors");
  return data;
}

export async function fetchAnchor(id: string): Promise<Anchor> {
  const { data } = await client.get(`/anchors/${id}`);
  return data;
}

export async function createAnchor(payload: AnchorCreate): Promise<Anchor> {
  const { data } = await client.post("/anchors", payload);
  return data;
}

export async function updateAnchor(id: string, payload: AnchorUpdate): Promise<Anchor> {
  const { data } = await client.put(`/anchors/${id}`, payload);
  return data;
}

export async function deleteAnchor(id: string): Promise<void> {
  await client.delete(`/anchors/${id}`);
}
