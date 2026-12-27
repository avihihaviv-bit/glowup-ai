"use client";
import type { FaceLandmarker as FL, FaceLandmarkerResult } from "@mediapipe/tasks-vision";

/**
 * MediaPipe Face Landmarker running fully in the browser (no photo leaves the device for this step).
 * It returns 478 2D landmarks plus a relative depth (z) estimated from a single image. That z is a model
 * estimate, not a depth-sensor measurement, and the UI labels it that way.
 */
let imageRunner: Promise<FL> | null = null;
let videoRunner: Promise<FL> | null = null;
let blendRunner: Promise<FL> | null = null;

/**
 * MediaPipe's WASM prints its own startup notes ("INFO: Created TensorFlow Lite XNNPACK delegate…") through
 * console.error, which shows up as an error. Drop only those lines; real errors pass through unchanged.
 */
let quieted = false;
function quietMediapipeInfo() {
  if (quieted || typeof console === "undefined") return;
  quieted = true;
  const orig = console.error.bind(console);
  console.error = (...args: unknown[]) => {
    if (typeof args[0] === "string" && /^INFO: (Created TensorFlow Lite|Initialized TensorFlow Lite)/.test(args[0])) return;
    orig(...args);
  };
}

async function create(mode: "IMAGE" | "VIDEO", blendshapes = false): Promise<FL> {
  quietMediapipeInfo();
  const { FaceLandmarker, FilesetResolver } = await import("@mediapipe/tasks-vision");
  const fileset = await FilesetResolver.forVisionTasks("/mediapipe/wasm");
  const opts = (delegate: "GPU" | "CPU") => ({
    baseOptions: { modelAssetPath: "/models/face_landmarker.task", delegate },
    runningMode: mode,
    numFaces: 1,
    outputFacialTransformationMatrixes: true,
    outputFaceBlendshapes: blendshapes,
  });
  try {
    return await FaceLandmarker.createFromOptions(fileset, opts("GPU"));
  } catch {
    return FaceLandmarker.createFromOptions(fileset, opts("CPU"));
  }
}

export function getImageLandmarker() {
  imageRunner ??= create("IMAGE").catch((e) => {
    imageRunner = null;
    throw e;
  });
  return imageRunner;
}

export function getVideoLandmarker() {
  videoRunner ??= create("VIDEO").catch((e) => {
    videoRunner = null;
    throw e;
  });
  return videoRunner;
}

/** Video landmarker that also returns expression scores (blendshapes), for the live exercise coach. */
export function getBlendLandmarker() {
  blendRunner ??= create("VIDEO", true).catch((e) => {
    blendRunner = null;
    throw e;
  });
  return blendRunner;
}

export async function getTesselation() {
  const { FaceLandmarker } = await import("@mediapipe/tasks-vision");
  return FaceLandmarker.FACE_LANDMARKS_TESSELATION;
}

export async function detectImage(blob: Blob): Promise<FaceLandmarkerResult | null> {
  const runner = await getImageLandmarker();
  const bmp = await createImageBitmap(blob);
  try {
    const res = runner.detect(bmp);
    return res.faceLandmarks.length ? res : null;
  } finally {
    bmp.close();
  }
}
