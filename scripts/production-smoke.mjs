const frontendUrl =
  process.env.PRODUCTION_WEB_URL || "https://forgerix.vercel.app";
const primaryApiUrl =
  process.env.PRODUCTION_API_URL || "https://forgerix-api.145-241-223-113.nip.io";
const fallbackApiUrl = process.env.PRODUCTION_FALLBACK_API_URL || "";
const attempts = Number(process.env.SMOKE_ATTEMPTS || 20);
const delayMs = Number(process.env.SMOKE_DELAY_MS || 15_000);

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function fetchWithTimeout(url, timeoutMs = 15_000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      redirect: "follow",
      signal: controller.signal,
      headers: { "user-agent": "PromptForge production smoke check" },
    });
  } finally {
    clearTimeout(timer);
  }
}

async function waitForHealthy(name, url, validate) {
  let lastError;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      const response = await fetchWithTimeout(url);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      await validate(response);
      console.log(`${name} is healthy: ${url}`);
      return;
    } catch (error) {
      lastError = error;
      console.warn(
        `${name} check ${attempt}/${attempts} failed: ${error.message}`,
      );
      if (attempt < attempts) await sleep(delayMs);
    }
  }
  throw new Error(
    `${name} did not become healthy: ${lastError?.message || "unknown error"}`,
  );
}

await waitForHealthy("Frontend", frontendUrl, async (response) => {
  const html = await response.text();
  if (!html.includes("PromptForge"))
    throw new Error("expected application marker was absent");
});

await waitForHealthy(
  "Primary API",
  `${primaryApiUrl.replace(/\/$/, "")}/health`,
  async (response) => {
    const body = await response.json();
    if (body.status !== "healthy")
      throw new Error(`reported status ${body.status || "unknown"}`);
    if (body.services?.database?.status !== "healthy")
      throw new Error("database is unhealthy");
    if (body.services?.redis?.status !== "healthy")
      throw new Error("redis is unhealthy");
  },
);

if (fallbackApiUrl) {
  await waitForHealthy(
    "Fallback API",
    `${fallbackApiUrl.replace(/\/$/, "")}/health`,
    async (response) => {
      const body = await response.json();
      if (body.status !== "healthy")
        throw new Error(`reported status ${body.status || "unknown"}`);
    },
  );
}
