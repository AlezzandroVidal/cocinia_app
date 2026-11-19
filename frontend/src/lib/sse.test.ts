import { parseSseBlock, readSse } from "./sse";

function streamOf(...parts: string[]) {
  return new Response(
    new ReadableStream({
      start(controller) {
        parts.forEach((part) => controller.enqueue(new TextEncoder().encode(part)));
        controller.close();
      },
    }),
  );
}

describe("sse", () => {
  it("interpreta un bloque", () => {
    expect(parseSseBlock('event: delta\ndata: {"text":"Hola"}')).toEqual({
      event: "delta",
      data: { text: "Hola" },
    });
  });

  it("une eventos que llegan partidos entre fragmentos", async () => {
    const events: unknown[] = [];
    await readSse(
      streamOf(
        'event: meta\ndata: {"conversation_id":"c1"}\n\nevent: del',
        'ta\ndata: {"text":"Hola"}\n\n',
      ),
      (e) => events.push(e),
    );
    expect(events).toEqual([
      { event: "meta", data: { conversation_id: "c1" } },
      { event: "delta", data: { text: "Hola" } },
    ]);
  });
});
