/** Production uses one EvoMap model only — no alternates. */
export const SOLE_MODEL_ID = "evomap-deepseek-v4-flash";
export const SOLE_MODEL_NAME = "DeepSeek V4 Flash";

/** Use the caller's model when set; otherwise fall back to DeepSeek V4 Flash. */
export function resolveSoleModel(model?: string | null): string {
  const trimmed = model?.trim();
  return trimmed || SOLE_MODEL_ID;
}

export function soleModelList(): Array<{ id: string; name: string }> {
  return [{ id: SOLE_MODEL_ID, name: SOLE_MODEL_NAME }];
}
