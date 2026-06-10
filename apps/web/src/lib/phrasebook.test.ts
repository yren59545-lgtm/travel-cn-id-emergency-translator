import { describe, expect, it } from "vitest";
import {
  getPhraseCategories,
  PHRASE_CATEGORIES,
  phrasebookEntries,
  searchPhrasebook
} from "./phrasebook";

describe("phrasebook search", () => {
  it("includes every required category", () => {
    expect(getPhraseCategories()).toEqual(PHRASE_CATEGORIES);
  });

  it("returns all phrases when no search or category is selected", () => {
    expect(searchPhrasebook(phrasebookEntries, {})).toHaveLength(phrasebookEntries.length);
  });

  it("filters by category", () => {
    const medical = searchPhrasebook(phrasebookEntries, { category: "Medical" });
    expect(medical.length).toBeGreaterThan(0);
    expect(medical.every((entry) => entry.category === "Medical")).toBe(true);
  });

  it("searches Chinese, Indonesian, pronunciation, and keywords", () => {
    expect(searchPhrasebook(phrasebookEntries, { query: "医院" })[0]?.key).toBe(
      "medical-hospital"
    );
    expect(searchPhrasebook(phrasebookEntries, { query: "taksi" })[0]?.key).toBe(
      "transport-taxi"
    );
    expect(searchPhrasebook(phrasebookEntries, { query: "allergy" }).length).toBeGreaterThan(1);
    expect(searchPhrasebook(phrasebookEntries, { query: "ru-mah sa-kit" })[0]?.key).toBe(
      "medical-hospital"
    );
  });

  it("combines query and category filters", () => {
    const result = searchPhrasebook(phrasebookEntries, {
      category: "Taxi / transport",
      query: "airport"
    });

    expect(result).toHaveLength(1);
    expect(result[0].key).toBe("transport-airport");
  });
});
