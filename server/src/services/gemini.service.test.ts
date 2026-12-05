import { afterEach, describe, expect, it, vi } from "vitest";
import { generateChatReply } from "./gemini.service";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("generateChatReply", () => {
  it("returns a friendly message without making a request when no key is configured", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const reply = await generateChatReply("Help me study", undefined);

    expect(reply).toContain("not configured");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("sends the message using the server-side API key and extracts the reply", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          candidates: [{ content: { parts: [{ text: "  Keep practicing.  " }] } }],
        }),
        { status: 200 },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);

    const reply = await generateChatReply("Help me study", "server-key");
    const [, options] = fetchMock.mock.calls[0] as [
      string,
      RequestInit,
    ];

    expect(reply).toBe("Keep practicing.");
    expect(options.headers).toMatchObject({ "x-goog-api-key": "server-key" });
    expect(options.body).toContain("Help me study");
    expect(options.body).toContain("systemInstruction");
    expect(options.body).toContain("Chỉ hỗ trợ học tiếng Anh");
  });

  it("surfaces upstream errors as a service failure", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response("unavailable", { status: 503 })),
    );

    await expect(generateChatReply("Help me study", "server-key")).rejects.toMatchObject({
      statusCode: 502,
    });
  });
});
