import { existsSync } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import { join, relative } from "node:path";
import sharp from "sharp";
import {
  clubsRoot,
  countiesRoot,
  crestRoot,
  fallbackRoot,
  registryFile,
  sha256,
  STANDARDS,
} from "./util.mjs";

const MAX_DUPLICATE_HASHES = 5;
const PNG_SIGNATURE = Buffer.from("89504e470d0a1a0a", "hex");

const walkPngs = async (root) => {
  const files = [];
  for (const entry of await readdir(root, { withFileTypes: true }).catch(
    () => [],
  )) {
    const full = join(root, entry.name);
    if (entry.isDirectory()) files.push(...(await walkPngs(full)));
    else if (entry.isFile() && entry.name.endsWith(".png")) files.push(full);
  }
  return files;
};

const servedPath = (full) =>
  `/crests/${relative(crestRoot, full).replaceAll("\\", "/")}`;

export const validate = async () => {
  const problems = [];
  const warnings = [];
  if (!existsSync(registryFile))
    return {
      problems: ["dist/crests/registry.json is missing"],
      warnings,
      counts: { clubs: 0, counties: 0, fallback: 0 },
      registry: { assets: [], counts: {} },
    };
  const registry = JSON.parse(await readFile(registryFile, "utf8"));

  const ids = new Set();
  const files = new Set();
  const hashes = new Map();
  for (const asset of registry.assets) {
    if (ids.has(asset.id)) problems.push(`duplicate id: ${asset.id}`);
    ids.add(asset.id);
    if (!asset.name || !asset.kind)
      problems.push(`incomplete asset: ${asset.id}`);
    if (!asset.sourceUrl) problems.push(`missing sourceUrl: ${asset.id}`);
    if (!asset.licence) problems.push(`missing licence: ${asset.id}`);
    if (!Array.isArray(asset.aliases) || !asset.aliases.length)
      problems.push(`missing aliases: ${asset.id}`);
    for (const file of [asset.file, asset.postFile]) {
      if (!file) {
        problems.push(`missing file path: ${asset.id}`);
        continue;
      }
      if (files.has(file)) problems.push(`duplicate file path: ${file}`);
      files.add(file);
      if (!file.startsWith("/crests/"))
        problems.push(`unexpected asset path: ${asset.id} -> ${file}`);
    }

    const derivatives = [
      {
        file: asset.file,
        bytes: asset.bytes,
        hash: asset.sha256,
        width: asset.width,
        height: asset.height,
        post: false,
      },
      {
        file: asset.postFile,
        bytes: asset.postBytes,
        hash: asset.postSha256,
        width: asset.postWidth,
        height: asset.postHeight,
        post: true,
      },
    ];
    for (const derivative of derivatives) {
      if (!derivative.file) continue;
      const full = join(crestRoot, derivative.file.replace("/crests/", ""));
      if (!existsSync(full)) {
        problems.push(`missing file: ${derivative.file} (${asset.id})`);
        continue;
      }
      const body = await readFile(full);
      if (!body.subarray(0, 8).equals(PNG_SIGNATURE))
        problems.push(`not a PNG: ${derivative.file}`);
      if (body.byteLength !== derivative.bytes)
        problems.push(`byte length drift: ${derivative.file}`);
      if (sha256(body) !== derivative.hash)
        problems.push(`checksum drift: ${derivative.file}`);
      const metadata = await sharp(body).metadata();
      if (
        metadata.width !== derivative.width ||
        metadata.height !== derivative.height
      )
        problems.push(
          `dimension drift: ${derivative.file} is ${metadata.width}x${metadata.height}, register says ${derivative.width}x${derivative.height}`,
        );
      if (
        !derivative.post &&
        (asset.width > STANDARDS.crestMaxPixels ||
          asset.height > STANDARDS.crestMaxPixels)
      )
        problems.push(
          `crest exceeds ${STANDARDS.crestMaxPixels}px: ${derivative.file}`,
        );
      if (
        derivative.post &&
        (asset.postWidth !== STANDARDS.postCanvasPixels ||
          asset.postHeight !== STANDARDS.postCanvasPixels)
      )
        problems.push(
          `forum derivative is not ${STANDARDS.postCanvasPixels}px square: ${derivative.file}`,
        );
      if (!metadata.hasAlpha)
        problems.push(`no alpha channel: ${derivative.file}`);
      if (!derivative.post) {
        if (!hashes.has(asset.sha256)) hashes.set(asset.sha256, []);
        hashes.get(asset.sha256).push(asset.id);
      }
    }
  }

  for (const [hash, owners] of hashes)
    if (owners.length > MAX_DUPLICATE_HASHES)
      problems.push(
        `same image used by ${owners.length} assets (${hash.slice(0, 12)}): ${owners.slice(0, 8).join(", ")}…`,
      );

  const registered = new Set(
    registry.assets
      .flatMap((asset) => [asset.file, asset.postFile])
      .filter(Boolean),
  );
  for (const root of [clubsRoot, countiesRoot, fallbackRoot])
    for (const full of await walkPngs(root)) {
      const served = servedPath(full);
      if (!registered.has(served))
        warnings.push(`unregistered file on disk: ${served}`);
    }

  const counts = {
    clubs: registry.assets.filter((asset) => asset.kind === "club").length,
    counties: registry.assets.filter((asset) => asset.kind === "county").length,
    fallback: registry.assets.filter((asset) => asset.kind === "fallback")
      .length,
  };
  for (const [key, value] of Object.entries(counts))
    if (registry.counts?.[key] !== value)
      problems.push(
        `count drift: registry says ${registry.counts?.[key]} ${key}, found ${value}`,
      );
  if (counts.fallback !== 1)
    problems.push(`expected 1 fallback, found ${counts.fallback}`);
  if (counts.counties < 32)
    problems.push(
      `expected at least 32 county crests, found ${counts.counties}`,
    );

  return { problems, warnings, counts, registry };
};
