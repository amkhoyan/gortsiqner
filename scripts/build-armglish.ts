// Builds messages/hy-x-armglish.json from messages/hy.json via toArmglish().
// Run from the repo root after scripts/build-hy-messages.py:  bun scripts/build-armglish.ts
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { armglishMessages } from "../src/lib/armglish";

const dir = join(process.cwd(), "messages");
const hy = JSON.parse(readFileSync(join(dir, "hy.json"), "utf8"));
writeFileSync(join(dir, "hy-x-armglish.json"), JSON.stringify(armglishMessages(hy), null, 2) + "\n");
console.log("wrote messages/hy-x-armglish.json");
