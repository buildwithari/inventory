import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { creditLine } from "./stock-photos";

describe("creditLine", () => {
  it("names the photographer and licence", () => {
    expect(creditLine({ creator: "clamshack", license: "by-nc-sa", license_version: "2.0" })).toBe("Photo: clamshack, CC BY-NC-SA 2.0");
    expect(creditLine({ creator: "", license: "cc0" })).toBe("Photo: unknown, public domain");
  });
});
