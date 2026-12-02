/**
 * LI.FI REST 클라이언트 (D0).
 * 견적은 li.quest HTTP API로 호출한다. D2 실행부터 @lifi/sdk 실행 헬퍼를 붙일 수 있다.
 */

import { getLifiApiKey, getLifiIntegrator } from "./config";

const LIFI_API_BASE = "https://li.quest/v1";

export function lifiHeaders(): HeadersInit {
  const headers: Record<string, string> = {
    Accept: "application/json",
    "Content-Type": "application/json",
    "x-lifi-integrator": getLifiIntegrator(),
  };
  const apiKey = getLifiApiKey();
  if (apiKey) headers["x-lifi-api-key"] = apiKey;
  return headers;
}

export async function lifiGet<T>(path: string, query?: Record<string, string | number | undefined>) {
  const url = new URL(path.startsWith("http") ? path : `${LIFI_API_BASE}${path}`);
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value === undefined || value === "") continue;
      url.searchParams.set(key, String(value));
    }
  }
  const response = await fetch(url, { method: "GET", headers: lifiHeaders(), cache: "no-store" });
  return parseLifiResponse<T>(response, `GET ${path}`);
}

export async function lifiPost<T>(path: string, payload: unknown) {
  const url = path.startsWith("http") ? path : `${LIFI_API_BASE}${path}`;
  const response = await fetch(url, {
    method: "POST",
    headers: lifiHeaders(),
    body: JSON.stringify(payload),
    cache: "no-store",
  });
  return parseLifiResponse<T>(response, `POST ${path}`);
}

async function parseLifiResponse<T>(response: Response, label: string) {
  const text = await response.text();
  let body: unknown = null;
  if (text) {
    try {
      body = JSON.parse(text);
    } catch {
      body = text;
    }
  }
  if (!response.ok) {
    const message =
      body && typeof body === "object" && body !== null && "message" in body
        ? String((body as { message: unknown }).message)
        : typeof body === "string" && body.trim()
          ? body.trim().slice(0, 300)
          : `LI.FI ${label} failed (${response.status})`;
    throw new Error(message);
  }
  return body as T;
}
