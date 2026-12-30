import { describe, expect, it } from "vitest";
import { greetingFor } from "./greeting";

describe("greetingFor", () => {
  it("follows the time of day", () => {
    expect(greetingFor(7)).toBe("Good morning, sunshine");
    expect(greetingFor(13)).toBe("Good afternoon, dear");
    expect(greetingFor(19)).toBe("Good evening, love");
    expect(greetingFor(23)).toBe("Midnight snack, darling?");
    expect(greetingFor(2)).toBe("Midnight snack, darling?");
  });
});
