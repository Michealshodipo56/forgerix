"use client";

import { useCallback, useEffect, useState } from "react";

import { type AvailableModel, modelsApi, type ModelsResult } from "@/lib/api/models";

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
      if (catalog.length === 0 && result.message) setError(result.message);
    } catch (requestError) {
      setModels([]);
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
    void refresh();
  }, [enabled, refresh]);

  return { models, provider, source, loading, error, refresh };
}
