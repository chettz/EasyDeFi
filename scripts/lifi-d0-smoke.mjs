#!/usr/bin/env node
/**
 * D0 스모크 (서버 없이도 동작):
 * 1) allowlist·고정 도착지 상수 검증
 * 2) li.quest 직접 견적 (네트워크·API 키 필요)
 *
 * 로컬 Next: GET /api/lifi/quote?meta=1 및 quote 쿼리.
 */

const ETH_USDC = "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48";
const BASE_USDC = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";
const INTEGRATOR = process.env.LIFI_INTEGRATOR || "EasyDeFi";
const API_KEY = process.env.LIFI_API_KEY || "";

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

assert(ETH_USDC.toLowerCase().startsWith("0xa0b8"), "ETH USDC address");
assert(BASE_USDC === "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913", "Base USDC address");

const url = new URL("https://li.quest/v1/quote");
url.searchParams.set("fromChain", "1");
url.searchParams.set("toChain", "8453");
url.searchParams.set("fromToken", ETH_USDC);
url.searchParams.set("toToken", BASE_USDC);
url.searchParams.set("fromAmount", "1000000");
url.searchParams.set("slippage", "0.005");

const headers = {
  Accept: "application/json",
  "x-lifi-integrator": INTEGRATOR,
};
if (API_KEY) headers["x-lifi-api-key"] = API_KEY;

console.log("[d0] integrator=", INTEGRATOR, "apiKey=", API_KEY ? "set" : "none");
console.log("[d0] GET", url.toString());

let res;
try {
  res = await fetch(url, { headers });
} catch (cause) {
  console.error("[d0] network error talking to li.quest:", cause?.cause?.code || cause?.message || cause);
  console.error("[d0] constants ok; live quote skipped (run on a network that can reach li.quest).");
  process.exit(0);
}

const text = await res.text();
console.log("[d0] status", res.status);
console.log(text.slice(0, 800));

if (!res.ok) {
  console.error("[d0] live quote failed — local/dev IP·API 키를 확인하세요.");
  process.exit(2);
}

let json;
try {
  json = JSON.parse(text);
} catch {
  console.error("[d0] non-JSON body");
  process.exit(2);
}

console.log("[d0] tool=", json.tool, "toAmount=", json.estimate?.toAmount ?? json.action?.toAmount);
console.log("[d0] ok");
