import { useMemo, useState } from "react";
import {
  CATEGORY_LABELS,
  getPhraseCategories,
  type PhraseCategory,
  phrasebookEntries,
  searchPhrasebook
} from "../lib/phrasebook";

export function Phrasebook() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<PhraseCategory | "all">("all");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const categories = getPhraseCategories();
  const filteredEntries = useMemo(
    () => searchPhrasebook(phrasebookEntries, { query, category }),
    [category, query]
  );

  async function copyPhrase(entryKey: string, zh: string, id: string) {
    if (!navigator.clipboard) {
      setCopiedKey(null);
      return;
    }

    await navigator.clipboard.writeText(`${zh}\n${id}`);
    setCopiedKey(entryKey);
    window.setTimeout(() => setCopiedKey(null), 1600);
  }

  return (
    <section className="phrasebook" aria-labelledby="phrasebook-title">
      <div className="section-heading">
        <div>
          <h2 id="phrasebook-title">离线短语库</h2>
          <p>{filteredEntries.length} 条</p>
        </div>
      </div>

      <div className="phrasebook-controls">
        <label>
          <span>分类</span>
          <select
            value={category}
            onChange={(event) => setCategory(event.target.value as PhraseCategory | "all")}
          >
            <option value="all">全部</option>
            {categories.map((item) => (
              <option key={item} value={item}>
                {CATEGORY_LABELS[item]}
              </option>
            ))}
          </select>
        </label>

        <label>
          <span>搜索</span>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="医院、taksi、allergy"
            autoComplete="off"
          />
        </label>
      </div>

      <div className="phrase-list" aria-live="polite">
        {filteredEntries.map((entry) => (
          <article className="phrase-card" key={entry.key}>
            <div className="phrase-card-header">
              <span>{CATEGORY_LABELS[entry.category]}</span>
              <button type="button" onClick={() => copyPhrase(entry.key, entry.zh, entry.id)}>
                {copiedKey === entry.key ? "已复制" : "复制"}
              </button>
            </div>

            <div className="phrase-text">
              <p className="phrase-zh">{entry.zh}</p>
              <p className="phrase-id">{entry.id}</p>
              <p className="phrase-pronunciation">{entry.pronunciationHint}</p>
            </div>
          </article>
        ))}

        {filteredEntries.length === 0 ? (
          <p className="empty-state">没有找到匹配短语。</p>
        ) : null}
      </div>
    </section>
  );
}
