import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
process.env.SESSION_SECRET = "test-secret-at-least-16-chars";
const { seal, open } = await import("@/lib/secret-box");

describe("secret box", () => {
  it("round-trips and never stores the plain text", () => {
    const s = seal("my-gateway-pass");
    expect(s).not.toContain("my-gateway-pass");
    expect(open(s)).toBe("my-gateway-pass");
    expect(seal("x")).not.toBe(seal("x")); // random IV
  });
  it("rejects tampered or empty input", () => {
    const s = seal("abc");
    expect(open(s.slice(0, -2) + "AA")).toBeNull();
    expect(open(null)).toBeNull();
    expect(open("garbage")).toBeNull();
  });
});
