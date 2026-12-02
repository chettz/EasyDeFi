/**
 * TypeScript 5.9는 @noble/curves의 declaration map / src를 따라가며
 * Uint8Array 제네릭 오류를 낸다. map·src만 제거해 타입체크가 .d.ts에 머물게 한다.
 */
import { readdirSync, rmSync, unlinkSync, statSync } from "node:fs";
import { join } from "node:path";

const root = join(process.cwd(), "node_modules");

function isNobleCurvesPath(path) {
  return path.includes("@noble/curves") || path.includes("@noble+curves");
}

function walk(dir) {
  let entries;
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === ".git") continue;
      if (entry.name === "src" && isNobleCurvesPath(path)) {
        try {
          rmSync(path, { recursive: true, force: true });
        } catch {
          // ignore
        }
        continue;
      }
      walk(path);
      continue;
    }
    if (!isNobleCurvesPath(path)) continue;
    if (entry.name.endsWith(".d.ts.map") || entry.name.endsWith(".js.map")) {
      try {
        unlinkSync(path);
      } catch {
        // ignore
      }
    }
  }
}

try {
  if (statSync(root).isDirectory()) walk(root);
} catch {
  // node_modules 없으면 스킵
}
