import client from "./client";

export interface WritingVersion {
  id: string;
  writing_id: string;
  content: string;
  version_number: number;
  change_summary: string;
  created_at: string;
}

export interface DiffResponse {
  version_a: WritingVersion;
  version_b: WritingVersion;
  diff_summary: string;
}

export async function fetchVersions(writingId: string): Promise<WritingVersion[]> {
  const { data } = await client.get(`/versions/writings/${writingId}`);
  return data;
}

export async function createVersion(writingId: string): Promise<WritingVersion> {
  const { data } = await client.post(`/versions/writings/${writingId}`);
  return data;
}

export async function diffVersions(aId: string, bId: string): Promise<DiffResponse> {
  const { data } = await client.get(`/versions/${aId}/diff/${bId}`);
  return data;
}

export async function rollbackToVersion(writingId: string, versionId: string): Promise<WritingVersion> {
  const { data } = await client.post(`/versions/writings/${writingId}/rollback/${versionId}`);
  return data;
}
