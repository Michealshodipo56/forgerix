/** Production uses one EvoMap model only — no alternates. */
export const SOLE_MODEL_ID = "evomap-deepseek-v4-flash";
export const SOLE_MODEL_NAME = "DeepSeek V4 Flash";

export function resolveSoleModel(_model?: string | null): string {
  return SOLE_MODEL_ID;
}

export function soleModelList(): Array<{ id: string; name: string }> {
  return [{ id: SOLE_MODEL_ID, name: SOLE_MODEL_NAME }];
}
