import { copyFileSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";

const src = "contracts/types.ts";
const targets = ["api/src/shared/types/index.ts", "mobile/src/core/types.ts"];

for (const target of targets) {
  mkdirSync(dirname(target), { recursive: true });
  copyFileSync(src, target);
  console.log("→", target);
}
