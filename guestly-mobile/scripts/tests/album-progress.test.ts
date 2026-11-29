// Run: node --experimental-strip-types scripts/tests/album-progress.test.ts
// The upload progress crash of app 1.5.0 and 1.6.0 (Nov 29 2026): expo-file-system
// handed bytesSent/totalBytes over as BigInt and `p - last` threw
// "Cannot convert 0 to BigInt". The ring now goes through uploadFraction.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { byteCount, uploadFraction } from "../../src/features/album/grid.ts";

// The exact crash: BigInt counts, then arithmetic with a plain 0.
assert.throws(() => { const p = 512n / 1024n; return (p as unknown as number) - 0; }, TypeError);
const p = uploadFraction(512n, 1024n);
assert.equal(typeof p, "number");
assert.equal(p, 0.5);
assert.doesNotThrow(() => p - 0);

// Numbers, mixed types, edges.
assert.equal(uploadFraction(256, 1024), 0.25);
assert.equal(uploadFraction(256n, 1024), 0.25);
assert.equal(uploadFraction(256, 1024n), 0.25);
assert.equal(uploadFraction(0n, 0n), 0);
assert.equal(uploadFraction(10, 0), 0);
assert.equal(uploadFraction(2048, 1024), 1);
assert.equal(uploadFraction(undefined, undefined), 0);
assert.equal(uploadFraction(NaN, 100), 0);
assert.equal(uploadFraction("512", "1024"), 0.5);

assert.equal(byteCount(3_000_000n), 3_000_000);
assert.equal(byteCount(-5), 0);
assert.equal(byteCount(null), 0);
assert.equal(JSON.stringify({ bytes: byteCount(5n) }), '{"bytes":5}');

// Guard: no app code may do arithmetic on a native progress or size field directly.
const here = path.dirname(fileURLToPath(import.meta.url));
const src = path.join(here, "../../src");
const offenders: string[] = [];
const walk = (d: string) => {
  for (const f of fs.readdirSync(d, { withFileTypes: true })) {
    const full = path.join(d, f.name);
    if (f.isDirectory()) walk(full);
    else if (/\.(ts|tsx)$/.test(f.name)) {
      const text = fs.readFileSync(full, "utf8");
      text.split("\n").forEach((line, i) => {
        if (/\b(bytesSent|totalBytes|bytesWritten|totalBytesWritten|totalBytesExpectedToWrite)\b\s*[-+*/<>]/.test(line) ||
            /[-+*/]\s*\b(bytesSent|totalBytes|bytesWritten|totalBytesWritten)\b/.test(line) ||
            /\.size\s*\?\?/.test(line)) {
          offenders.push(`${path.relative(src, full)}:${i + 1}: ${line.trim()}`);
        }
      });
    }
  }
};
walk(src);
assert.deepEqual(offenders, [], `native counts used without byteCount/uploadFraction:\n${offenders.join("\n")}`);

console.log("album-progress: ok");
