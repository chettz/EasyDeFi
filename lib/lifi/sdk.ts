/**
 * @lifi/sdk 클라이언트 (D0 설치·초기화).
 * 견적은 REST(`client.ts`)를 쓰고, D2 실행 단계에서 SDK execute를 붙인다.
 */

import { createClient } from "@lifi/sdk";
import { getLifiApiKey, getLifiIntegrator } from "./config";

let client: ReturnType<typeof createClient> | null = null;

export function getLifiSdkClient() {
  if (client) return client;
  client = createClient({
    integrator: getLifiIntegrator(),
    apiKey: getLifiApiKey() || undefined,
  });
  return client;
}
