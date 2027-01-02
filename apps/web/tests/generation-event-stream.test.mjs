import assert from "node:assert/strict";
import { test } from "node:test";
import { readGenerationEvents } from "../src/lib/generationEventStream.ts";

test("parses split UTF-8, CRLF, multiline JSON, malformed and terminal events", async () => {
  const bytes = new TextEncoder().encode(': hello\r\ndata: {"status":\r\ndata: "running","message":"café"}\r\n\r\ndata: invalid\n\ndata: {"status":"completed"}\n\n');
  const response = new Response(new ReadableStream({
    start(controller) {
      for (let i = 0; i < bytes.length; i += 3) controller.enqueue(bytes.slice(i, i + 3));
      controller.close();
    },
  }), { headers: { "Content-Type": "text/event-stream; charset=utf-8" } });
  const events = [];
  await readGenerationEvents(response, value => events.push(value));
  assert.deepEqual(events, [{ status: "running", message: "café" }, { status: "completed" }]);
});

test("rejects unauthorized or non-stream responses", async () => {
  await assert.rejects(readGenerationEvents(new Response("{}", { status: 401 }), () => {}));
  await assert.rejects(readGenerationEvents(new Response("{}"), () => {}));
});
