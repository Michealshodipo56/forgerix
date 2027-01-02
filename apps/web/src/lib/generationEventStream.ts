/** Consume server-sent JSON events using a bearer-authenticated fetch response.
 * Using a stream also allows the shared API fetch interceptor to select the
 * correct backend; native EventSource bypasses that interceptor.
 */
export async function readGenerationEvents(
  response: Response,
  onEvent: (event: unknown) => void,
): Promise<void> {
  if (!response.ok || !response.body || !response.headers.get("content-type")?.includes("text/event-stream")) {
    throw new Error("Generation event stream unavailable.");
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let pending = "";
  let data: string[] = [];
  function consumeLine(line: string) {
    if (!line) {
      const payload = data.join("\n");
      data = [];
      if (payload) {
        try { onEvent(JSON.parse(payload)); } catch { /* ignore malformed events */ }
      }
    } else if (line.startsWith("data:")) {
      data.push(line.slice(5).replace(/^ /, ""));
    }
  }
  try {
    let ended = false;
    while (!ended) {
      const { done, value } = await reader.read();
      ended = done;
      pending += decoder.decode(value, { stream: !done });
      let newline: number;
      while ((newline = pending.indexOf("\n")) !== -1) {
        consumeLine(pending.slice(0, newline).replace(/\r$/, ""));
        pending = pending.slice(newline + 1);
      }
      if (done) break;
      // A malformed unbounded line should not consume client memory indefinitely.
      if (pending.length > 1_000_000 || data.join("\n").length > 1_000_000) {
        throw new Error("Generation event exceeded the stream limit.");
      }
    }
  } catch (error) {
    try { await reader.cancel(); } catch { /* stream may already be closed */ }
    throw error;
  } finally {
    reader.releaseLock();
  }
}
