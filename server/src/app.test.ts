import request from "supertest";
import { describe, expect, it } from "vitest";
import { app } from "./app";
import { env } from "./config/env";

describe("development CORS", () => {
  it("allows the Expo web development origin only", async () => {
    const allowed = await request(app)
      .options("/health")
      .set("Origin", "http://localhost:8081")
      .set("Access-Control-Request-Method", "GET");
    const denied = await request(app)
      .get("/health")
      .set("Origin", "http://example.test");

    expect(allowed.headers["access-control-allow-origin"]).toBe(
      "http://localhost:8081",
    );
    expect(denied.headers["access-control-allow-origin"]).toBeUndefined();
  });

  it("allows origins configured in WEB_ORIGINS", async () => {
    env.webOrigins.push("http://localhost:5173");
    try {
      const response = await request(app).get("/health").set("Origin", "http://localhost:5173");
      expect(response.headers["access-control-allow-origin"]).toBe("http://localhost:5173");
    } finally {
      env.webOrigins.pop();
    }
  });
});
