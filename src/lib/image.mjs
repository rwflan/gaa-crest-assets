import sharp from "sharp";
import { STANDARDS } from "./util.mjs";

const ALLOWED_FORMATS = new Set([
  "png",
  "jpeg",
  "gif",
  "webp",
  "svg",
  "tiff",
  "avif",
  "heif",
]);

const WORKING_MAX = 2048;

export class UnusableImageError extends Error {}

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export const inspectBuffer = async (buffer) => {
  let metadata;
  try {
    metadata = await sharp(buffer, { failOn: "none" }).metadata();
  } catch (error) {
    throw new UnusableImageError(`unreadable image: ${error.message}`);
  }
  const format = metadata.format;
  if (!format || !ALLOWED_FORMATS.has(format))
    throw new UnusableImageError(`unsupported format: ${format ?? "unknown"}`);
  const width = Number(metadata.width ?? 0);
  const height = Number(metadata.height ?? 0);
  if (!width || !height)
    throw new UnusableImageError(`image reports no dimensions (${format})`);
  return {
    format,
    width,
    height,
    bytes: buffer.byteLength,
    hasAlpha: Boolean(metadata.hasAlpha),
  };
};

const decodeToWorking = async (buffer, info) => {
  const pipeline = sharp(buffer, {
    failOn: "none",
    ...(info.format === "svg"
      ? {
          density: Math.round(
            72 *
              clamp(
                WORKING_MAX / Math.max(info.width || 512, info.height || 512),
                1,
                4,
              ),
          ),
        }
      : {}),
  })
    .rotate()
    .resize({
      width: WORKING_MAX,
      height: WORKING_MAX,
      fit: "inside",
      withoutEnlargement: true,
    })
    .ensureAlpha();

  const { data, info: raw } = await pipeline.raw().toBuffer({
    resolveWithObject: true,
  });
  return { data, width: raw.width, height: raw.height, channels: raw.channels };
};

/**
 * Remove flat colour connected to any opaque corner. This is the same
 * flood-fill contract as the service scraper: JPEG paper backgrounds and grey
 * card backgrounds disappear, while enclosed white detail (a shield's field,
 * lettering) stays. A component that would erase almost the whole image is
 * restored and the artwork is kept intact.
 */
const removeCornerBackground = (data, width, height) => {
  const total = width * height;
  const originalAlpha = new Uint8Array(total);
  for (let index = 0; index < total; index += 1)
    originalAlpha[index] = data[index * 4 + 3];

  const seeds = [0, width - 1, (height - 1) * width, width * height - 1];
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let removed = 0;

  for (const seed of seeds) {
    if (originalAlpha[seed] < 180) continue;
    const seedOffset = seed * 4;
    const background = {
      r: data[seedOffset],
      g: data[seedOffset + 1],
      b: data[seedOffset + 2],
    };
    visited.fill(0);
    let head = 0;
    let tail = 0;
    queue[tail++] = seed;
    visited[seed] = 1;
    const component = [];
    const belongs = (next) => {
      if (visited[next] || data[next * 4 + 3] === 0) return false;
      const distance = Math.sqrt(
        (data[next * 4] - background.r) ** 2 +
          (data[next * 4 + 1] - background.g) ** 2 +
          (data[next * 4 + 2] - background.b) ** 2,
      );
      return distance <= STANDARDS.backgroundTolerance;
    };
    const enqueue = (next) => {
      if (!belongs(next)) return;
      visited[next] = 1;
      queue[tail++] = next;
    };
    while (head < tail) {
      const index = queue[head++];
      component.push(index);
      data[index * 4 + 3] = 0;
      const x = index % width;
      const y = (index - x) / width;
      if (x > 0) enqueue(index - 1);
      if (x + 1 < width) enqueue(index + 1);
      if (y > 0) enqueue(index - width);
      if (y + 1 < height) enqueue(index + width);
    }
    if (component.length > total * 0.65) {
      for (const index of component) data[index * 4 + 3] = originalAlpha[index];
    } else {
      removed += component.length;
    }
  }
  return removed;
};

const measure = (data, width, height) => {
  let left = width;
  let top = height;
  let right = -1;
  let bottom = -1;
  let alphaMass = 0;
  let weightedX = 0;
  let weightedY = 0;
  let opaque = 0;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const alpha = data[(y * width + x) * 4 + 3];
      if (alpha <= 8) continue;
      opaque += 1;
      if (x < left) left = x;
      if (x > right) right = x;
      if (y < top) top = y;
      if (y > bottom) bottom = y;
      alphaMass += alpha;
      weightedX += x * alpha;
      weightedY += y * alpha;
    }
  }
  return { left, top, right, bottom, alphaMass, weightedX, weightedY, opaque };
};

const cropBuffer = async (data, width, height, box) => {
  const { left, top, width: boxWidth, height: boxHeight } = box;
  const cropped = await sharp(data, {
    raw: { width, height, channels: 4 },
  })
    .extract({ left, top, width: boxWidth, height: boxHeight })
    .png()
    .toBuffer();
  const { width: croppedWidth, height: croppedHeight } =
    await sharp(cropped).metadata();
  return { buffer: cropped, width: croppedWidth, height: croppedHeight };
};

const renderPng = (buffer) =>
  sharp(buffer)
    .png({ compressionLevel: 9, adaptiveFiltering: true })
    .toBuffer();

const compose = async ({
  cropped,
  targetWidth,
  targetHeight,
  canvasWidth,
  canvasHeight,
  left,
  top,
}) => {
  const resized = await sharp(cropped.buffer)
    .resize(targetWidth, targetHeight, {
      fit: "fill",
      kernel: "lanczos3",
    })
    .png()
    .toBuffer();
  const compositeLeft = clamp(
    Math.round(left),
    0,
    Math.max(0, canvasWidth - targetWidth),
  );
  const compositeTop = clamp(
    Math.round(top),
    0,
    Math.max(0, canvasHeight - targetHeight),
  );
  const canvas = sharp({
    create: {
      width: canvasWidth,
      height: canvasHeight,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  }).composite([{ input: resized, left: compositeLeft, top: compositeTop }]);
  return canvas
    .png({ compressionLevel: 9, adaptiveFiltering: true })
    .toBuffer();
};

/**
 * Normalise one crest into the portal asset and the 112 px forum derivative.
 * Both keep transparency and are re-encoded from pixels, so source metadata
 * and colour profiles do not travel with the published file.
 */
export const normaliseCrest = async (buffer) => {
  const source = await inspectBuffer(buffer);
  if (source.format !== "svg" && Math.max(source.width, source.height) < 48)
    throw new UnusableImageError(
      `source is too small (${source.width}x${source.height})`,
    );
  if (
    source.width > 0 &&
    source.height > 0 &&
    Math.max(source.width / source.height, source.height / source.width) > 6
  )
    throw new UnusableImageError(
      `source aspect ratio is not crest-like (${source.width}x${source.height})`,
    );

  const working = await decodeToWorking(buffer, source);
  if (source.format !== "svg")
    removeCornerBackground(working.data, working.width, working.height);
  const bounds = measure(working.data, working.width, working.height);
  if (bounds.right < bounds.left || bounds.bottom < bounds.top)
    throw new UnusableImageError("image is blank after removal");
  if (bounds.opaque / (working.width * working.height) < 0.0005)
    throw new UnusableImageError("image has almost no visible pixels");

  const geometricCenterX = (bounds.left + bounds.right) / 2;
  const geometricCenterY = (bounds.top + bounds.bottom) / 2;
  const opticalOffsetX =
    bounds.alphaMass > 0
      ? clamp(
          (geometricCenterX - bounds.weightedX / bounds.alphaMass) * 0.55,
          -8,
          8,
        )
      : 0;
  const opticalOffsetY =
    bounds.alphaMass > 0
      ? clamp(
          (geometricCenterY - bounds.weightedY / bounds.alphaMass) * 0.55,
          -8,
          8,
        )
      : 0;

  const padding = Math.max(
    2,
    Math.round(
      Math.max(bounds.right - bounds.left + 1, bounds.bottom - bounds.top + 1) *
        STANDARDS.marginRatio,
    ),
  );
  const left = Math.max(0, bounds.left - padding);
  const top = Math.max(0, bounds.top - padding);
  const right = Math.min(working.width - 1, bounds.right + padding);
  const bottom = Math.min(working.height - 1, bounds.bottom + padding);
  const cropped = await cropBuffer(
    working.data,
    working.width,
    working.height,
    {
      left,
      top,
      width: right - left + 1,
      height: bottom - top + 1,
    },
  );

  const longestSide = Math.max(cropped.width, cropped.height);
  const diagonal = Math.hypot(cropped.width, cropped.height);
  const opticalMargin = Math.max(
    2,
    Math.ceil(Math.max(Math.abs(opticalOffsetX), Math.abs(opticalOffsetY))),
  );

  const max = STANDARDS.crestMaxPixels;
  const crestScale = Math.min(1, (max - opticalMargin * 2) / longestSide);
  const crestWidth = Math.max(1, Math.round(cropped.width * crestScale));
  const crestHeight = Math.max(1, Math.round(cropped.height * crestScale));
  const crestCanvasWidth = Math.min(max, crestWidth + opticalMargin * 2);
  const crestCanvasHeight = Math.min(max, crestHeight + opticalMargin * 2);
  const crestBuffer = await compose({
    cropped,
    targetWidth: crestWidth,
    targetHeight: crestHeight,
    canvasWidth: crestCanvasWidth,
    canvasHeight: crestCanvasHeight,
    left: (crestCanvasWidth - crestWidth) / 2 + opticalOffsetX * crestScale,
    top: (crestCanvasHeight - crestHeight) / 2 + opticalOffsetY * crestScale,
  });

  const postCanvas = STANDARDS.postCanvasPixels;
  const postArt = STANDARDS.postArtPixels;
  const postScale = Math.min(
    1,
    (postCanvas - 2) / longestSide,
    (postArt * Math.SQRT2) / diagonal,
  );
  const postWidth = Math.max(1, Math.round(cropped.width * postScale));
  const postHeight = Math.max(1, Math.round(cropped.height * postScale));
  const postBuffer = await compose({
    cropped,
    targetWidth: postWidth,
    targetHeight: postHeight,
    canvasWidth: postCanvas,
    canvasHeight: postCanvas,
    left: (postCanvas - postWidth) / 2 + opticalOffsetX * postScale,
    top: (postCanvas - postHeight) / 2 + opticalOffsetY * postScale,
  });

  const crestMeta = await sharp(crestBuffer).metadata();
  const postMeta = await sharp(postBuffer).metadata();
  return {
    crest: {
      buffer: crestBuffer,
      width: crestMeta.width,
      height: crestMeta.height,
    },
    post: {
      buffer: postBuffer,
      width: postMeta.width,
      height: postMeta.height,
    },
    source,
  };
};
