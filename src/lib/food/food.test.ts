import { describe, expect, it } from "vitest";
import { addDays, daysBetween, relativeDay, todayIn, describeUseBy } from "./dates";
import { findItem, sameName } from "./names";
import { formatNumber, formatQty, levelLabel } from "./quantity";
import { defaultUseBy, guessLocation, guessMeasure, openedUseBy, shelfDays } from "./shelf-life";
import { normalizeUnit, unitLabel } from "./units";

describe("dates", () => {
  it("adds days across months and years", () => {
    expect(addDays("2026-12-30", 3)).toBe("2027-01-02");
    expect(daysBetween("2026-12-30", "2027-01-02")).toBe(3);
  });
  it("uses the given time zone for today", () => {
    const late = new Date("2026-12-30T20:00:00Z");
    expect(todayIn("Asia/Kolkata", late)).toBe("2026-12-31");
    expect(todayIn("America/New_York", late)).toBe("2026-12-30");
    expect(todayIn("Not/AZone", late)).toBe("2026-12-30");
  });
  it("describes days", () => {
    expect(relativeDay("2026-12-31", "2026-12-30")).toBe("tomorrow");
    expect(relativeDay("2026-12-28", "2026-12-30")).toBe("2 days ago");
  });
  it("describes use-by dates", () => {
    expect(describeUseBy("2026-12-30", "2026-12-30")).toBe("Use today");
    expect(describeUseBy("2027-01-03", "2026-12-30")).toBe("Use within 4 days");
    expect(describeUseBy("2027-01-15", "2026-12-30")).toBe("Use by 15 Jan");
    expect(describeUseBy("2026-12-27", "2026-12-30")).toBe("Use-by was 3 days ago");
  });
});

describe("quantities", () => {
  it("shows fractions", () => {
    expect(formatNumber(1.5)).toBe("1½");
    expect(formatNumber(0.25)).toBe("¼");
    expect(formatNumber(6)).toBe("6");
    expect(formatNumber(2.4)).toBe("2.4");
  });
  it("uses singular for one or less", () => {
    expect(formatQty(1, "count", "packets")).toBe("1 packet");
    expect(formatQty(0.5, "count", "packets")).toBe("½ packet");
    expect(formatQty(3, "count", "bunches")).toBe("3 bunches");
    expect(unitLabel("cups", 2)).toBe("cups");
  });
  it("shows levels", () => {
    expect(formatQty(1, "level", "level")).toBe("Full");
    expect(levelLabel(0.5)).toBe("Half");
    expect(levelLabel(0.25)).toBe("Low");
    expect(levelLabel(0)).toBe("Out");
  });
  it("normalizes units", () => {
    expect(normalizeUnit("pkt")).toBe("packets");
    expect(normalizeUnit("Packet")).toBe("packets");
    expect(normalizeUnit("kgs")).toBe("kg");
    expect(normalizeUnit("onions")).toBeNull();
  });
});

describe("names", () => {
  it("ignores case and simple plurals", () => {
    expect(sameName("Eggs", "egg")).toBe(true);
    expect(sameName("tomatoes", "Tomato")).toBe(true);
    expect(sameName("green chillies", "green chilli")).toBe(true);
    expect(sameName("rice", "rice flour")).toBe(false);
  });
  it("matches aliases", () => {
    const items = [{ name: "Curd", aliases: ["yogurt", "dahi"] }];
    expect(findItem(items, "Yogurt")?.name).toBe("Curd");
    expect(findItem(items, "milk")).toBeUndefined();
  });
});

describe("shelf life", () => {
  it("guesses where food lives and how it is measured", () => {
    expect(guessLocation("Milk")).toBe("fridge");
    expect(guessLocation("Basmati rice")).toBe("shelf");
    expect(guessLocation("Frozen peas")).toBe("freezer");
    expect(guessLocation("Peanut butter")).toBe("shelf");
    expect(guessLocation("dragonfruit")).toBe("fridge");
    expect(guessMeasure("Turmeric")).toBe("level");
    expect(guessMeasure("Coriander powder")).toBe("level");
    expect(guessMeasure("Mustard oil")).toBe("level");
    expect(guessMeasure("Coriander")).toBe("count");
    expect(guessMeasure("Eggs")).toBe("count");
  });
  it("depends on location", () => {
    expect(shelfDays("Paneer", "fridge")).toBe(5);
    expect(shelfDays("Paneer", "freezer")).toBe(60);
    expect(shelfDays("Tomatoes", "shelf")).toBe(5);
    expect(shelfDays("Mystery", "shelf")).toBe(30);
    expect(defaultUseBy("Milk", "fridge", "2026-12-30")).toBe("2027-01-04");
  });
  it("Opened shortens the date but never lengthens it", () => {
    expect(openedUseBy("Paneer", "fridge", "2026-12-30", "2027-01-04")).toBe("2027-01-01");
    expect(openedUseBy("Paneer", "fridge", "2026-12-30", "2026-12-31")).toBe("2026-12-31");
    expect(openedUseBy("Paneer", "freezer", "2026-12-30", "2027-02-01")).toBe("2027-02-01");
    expect(openedUseBy("Mystery", "fridge", "2026-12-30", null)).toBe("2027-01-03");
  });
});
