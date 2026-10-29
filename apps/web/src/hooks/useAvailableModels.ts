"use client";

import { useCallback, useEffect, useState } from "react";

import { type AvailableModel, modelsApi, type ModelsResult } from "@/lib/api/models";

const MODELS_CACHE_KEY = "promptforge_available_model_catalog";

function readCachedModels(): AvailableModel[] {
  if (typeof window === "undefined") return [];
  try {
    const parsed = JSON.parse(localStorage.getItem(MODELS_CACHE_KEY) || "[]") as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (model): model is AvailableModel =>
        Boolean(
          model &&
            typeof model === "object" &&
            typeof (model as AvailableModel).id === "string" &&
            typeof (model as AvailableModel).name === "string",
        ),
    );
  } catch {
    return [];
  }
}

function cacheModels(models: AvailableModel[]) {
  try {
    localStorage.setItem(MODELS_CACHE_KEY, JSON.stringify(models));
    // Remove the old string-only cache that could leave other pages showing
    // the historical single-model catalog.
    localStorage.removeItem("promptforge_available_models");
  } catch {
    /* Browser storage is an optional loading optimization. */
  }
}

export function useAvailableModels(enabled = true) {
  const [models, setModels] = useState<AvailableModel[]>([]);
  const [provider, setProvider] = useState("unknown");
  const [source, setSource] = useState<ModelsResult["source"]>();
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!enabled) return;
    setLoading(true);
    setError(null);
    try {
      const result = await modelsApi.getGeneral();
      const catalog = result.models ?? [];
      setModels(catalog);
      setProvider(result.provider);
      setSource(result.source);
      cacheModels(catalog);
      if (catalog.length === 0 && result.message) setError(result.message);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Could not load available models.",
      );
    } finally {
      setLoading(false);
    }
  }, [enabled]);

  useEffect(() => {
    if (!enabled) {
      setModels([]);
      setLoading(false);
      return;
    }
    const cached = readCachedModels();
    if (cached.length > 0) setModels(cached);
    void refresh();
  }, [enabled, refresh]);

  return { models, provider, source, loading, error, refresh };
}
