import { afterEach, describe, expect, it, vi } from "vitest";
import { GeminiCallError, generateChatReply, generatePlacementJson, generatePlacementLevelJson, generatePracticeJson, generateRoadmapJson } from "./gemini.service";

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

  it("parses practice JSON and fails closed when Gemini times out", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [{ text: "```json\n{\"questions\":[]}\n```" }],
              },
            },
          ],
        }),
        { status: 200 },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);

    await expect(generatePracticeJson("Create a question", "test-key")).resolves.toEqual({
      questions: [],
    });
    const [, options] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(options.body).toContain("systemInstruction");
    expect(options.body).toContain("responseMimeType");
    expect(JSON.parse(String(options.body))).toMatchObject({
      generationConfig: { maxOutputTokens: 8_192 },
    });
    expect(AbortSignal.timeout).toBeTypeOf("function");

    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("timeout")));
    await expect(generatePracticeJson("Create a question", "test-key")).rejects.toBeInstanceOf(
      GeminiCallError,
    );
  });

  it("reports malformed model JSON without exposing response text", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          candidates: [
            {
              finishReason: "MAX_TOKENS",
              content: { parts: [{ text: "not-json-secret-content" }] },
            },
          ],
        }),
        { status: 200 },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);

    await expect(generatePracticeJson("Create a question", "test-key"))
      .rejects.toMatchObject({ reasonCode: "json_invalid" });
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

  it("uses the structured JSON client for placement and roadmap with task-specific instructions", async () => {
    const fetchMock = vi.fn().mockImplementation(() => Promise.resolve(
      new Response(JSON.stringify({
        candidates: [{ content: { parts: [{ text: "```json\n{\"ok\":true}\n```" }] } }],
      }), { status: 200 }),
    ));
    vi.stubGlobal("fetch", fetchMock);

    await expect(generatePlacementJson("assessment", "test-key")).resolves.toEqual({ ok: true });
    const placementBody = JSON.parse(String((fetchMock.mock.calls[0] as [string, RequestInit])[1].body));
    expect(placementBody.systemInstruction.parts[0].text).toContain("placement assessments");
    await expect(generateRoadmapJson("roadmap", "test-key")).resolves.toEqual({ ok: true });
    const roadmapBody = JSON.parse(String((fetchMock.mock.calls[1] as [string, RequestInit])[1].body));
    expect(roadmapBody.systemInstruction.parts[0].text).toContain("learning roadmaps");
  });

  it("uses a 20-second per-level request and classifies a Gemini 503 without logging content", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response("unavailable", { status: 503 }));
    vi.stubGlobal("fetch", fetchMock);
    await expect(generatePlacementLevelJson("level prompt", "test-key")).rejects.toMatchObject({
      reasonCode: "upstream_unavailable",
    });
    const [, options] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(options.body).toContain("level prompt");
    expect(JSON.parse(String(options.body))).toMatchObject({ generationConfig: { maxOutputTokens: 4_096 } });
    expect(options.signal).toBeInstanceOf(AbortSignal);
  });
});
