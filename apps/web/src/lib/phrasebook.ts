import phrasebookData from "../data/phrasebook.zh-id.json";

export const PHRASE_CATEGORIES = [
  "Medical",
  "Police / help",
  "Taxi / transport",
  "Hotel",
  "Food allergy",
  "Payment / price",
  "Immigration"
] as const;

export type PhraseCategory = (typeof PHRASE_CATEGORIES)[number];

export interface PhrasebookEntry {
  key: string;
  category: PhraseCategory;
  zh: string;
  id: string;
  pronunciationHint: string;
  keywords: string[];
}

export interface PhrasebookSearchOptions {
  query?: string;
  category?: PhraseCategory | "all";
}

export const CATEGORY_LABELS: Record<PhraseCategory, string> = {
  Medical: "医疗",
  "Police / help": "报警求助",
  "Taxi / transport": "交通",
  Hotel: "酒店",
  "Food allergy": "食物过敏",
  "Payment / price": "付款价格",
  Immigration: "入境"
};

export const phrasebookEntries = phrasebookData as PhrasebookEntry[];

function normalizeSearchText(value: string): string {
  return value.trim().toLocaleLowerCase();
}

function getEntrySearchText(entry: PhrasebookEntry): string {
  return normalizeSearchText(
    [
      entry.category,
      CATEGORY_LABELS[entry.category],
      entry.zh,
      entry.id,
      entry.pronunciationHint,
      ...entry.keywords
    ].join(" ")
  );
}

export function getPhraseCategories(entries: PhrasebookEntry[] = phrasebookEntries) {
  return PHRASE_CATEGORIES.filter((category) =>
    entries.some((entry) => entry.category === category)
  );
}

export function searchPhrasebook(
  entries: PhrasebookEntry[],
  options: PhrasebookSearchOptions
): PhrasebookEntry[] {
  const selectedCategory = options.category ?? "all";
  const terms = normalizeSearchText(options.query ?? "")
    .split(/\s+/)
    .filter(Boolean);

  return entries.filter((entry) => {
    if (selectedCategory !== "all" && entry.category !== selectedCategory) {
      return false;
    }

    if (terms.length === 0) {
      return true;
    }

    const searchText = getEntrySearchText(entry);
    return terms.every((term) => searchText.includes(term));
  });
}
