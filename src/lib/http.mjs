import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { downloadCache } from "./util.mjs";

const userAgent =
  "gaa-crest-assets/1.0 (crest archive; https://github.com/rwflan/gaa-crest-assets)";
const MIN_INTERVAL_MS = 300;
const MAX_INTERVAL_MS = 0;

let lastRequestAt = 0;
let active = 0;
const waiting = [];
const maxConcurrency = 3;

const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

const schedule = async () => {
  if (active >= maxConcurrency) {
    await new Promise((resolve) => waiting.push(resolve));
  }
  active += 1;
  const now = Date.now();
  const wait = Math.max(0, lastRequestAt + MIN_INTERVAL_MS - now);
  lastRequestAt = now + wait;
  if (wait > 0) await sleep(wait);
};

const release = () => {
  active -= 1;
  waiting.shift()?.();
};

const cachePath = (url) =>
  join(downloadCache, createHash("sha1").update(url).digest("hex") + ".bin");

export const fetchBuffer = async (
  url,
  { force = false, attempts = 4, timeoutMs = 30_000 } = {},
) => {
  await mkdir(downloadCache, { recursive: true });
  const cached = cachePath(url);
  if (!force && existsSync(cached)) return readFile(cached);

  let lastError;
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    await schedule();
    try {
      const response = await fetch(url, {
        headers: {
          "user-agent": userAgent,
          accept: "image/*,text/html,application/xhtml+xml,*/*;q=0.8",
          "accept-language": "en-IE,en;q=0.9",
        },
        redirect: "follow",
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (response.status === 429 || response.status >= 500) {
        lastError = new Error(
          `${response.status} ${response.statusText} for ${url}`,
        );
        const retryAfter = Number(response.headers.get("retry-after"));
        await sleep(
          Number.isFinite(retryAfter) && retryAfter > 0
            ? Math.min(retryAfter * 1000, 30_000)
            : 1_500 * (attempt + 1),
        );
        continue;
      }
      if (!response.ok)
        throw new Error(`${response.status} ${response.statusText} for ${url}`);
      const buffer = Buffer.from(await response.arrayBuffer());
      await writeFile(cached, buffer);
      return buffer;
    } catch (error) {
      lastError = error;
      await sleep(1_000 * (attempt + 1));
    } finally {
      release();
    }
  }
  throw lastError instanceof Error ? lastError : new Error(String(lastError));
};

export const fetchText = async (url, options) =>
  (await fetchBuffer(url, options)).toString("utf8");
