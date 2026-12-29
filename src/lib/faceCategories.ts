/** Kept apart from schemas.ts so the browser can use the list without loading the validation library. */
export const FACE_CATEGORIES = [
  "faceShape", "proportions", "symmetry", "jawline", "chin", "cheekbones", "brows",
  "eyeArea", "underEye", "nose", "lips", "skin", "facialPosture", "photoQuality",
] as const;
