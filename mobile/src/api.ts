const API_URL = process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:8000";

export type IngestResponse = { chunks_ingested: number };
export type QueryResponse = { answer: string };

async function parseOrThrow<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`${res.status} ${res.statusText}: ${body}`);
  }
  return res.json() as Promise<T>;
}

export function ingest(text: string, source: string): Promise<IngestResponse> {
  return fetch(`${API_URL}/ingest`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text, source }),
  }).then((res) => parseOrThrow<IngestResponse>(res));
}

export function query(question: string): Promise<QueryResponse> {
  return fetch(`${API_URL}/query`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question }),
  }).then((res) => parseOrThrow<QueryResponse>(res));
}
