import type { LanguageDirection, SupportedLanguage } from "@travel-translator/shared";

export interface DirectionOption extends LanguageDirection {
  label: string;
}

export const DIRECTION_OPTIONS: DirectionOption[] = [
  { source: "zh-CN", target: "id-ID", label: "中文 → 印尼语" },
  { source: "id-ID", target: "zh-CN", label: "印尼语 → 中文" }
];

export const TARGET_LANGUAGE_OPTIONS: Array<{ value: SupportedLanguage; label: string }> = [
  { value: "id-ID", label: "翻译成印尼语" },
  { value: "zh-CN", label: "翻译成中文" }
];

export function getNextDirection(direction: LanguageDirection): DirectionOption {
  const currentIndex = DIRECTION_OPTIONS.findIndex(
    (item) => item.source === direction.source && item.target === direction.target
  );

  return DIRECTION_OPTIONS[(currentIndex + 1) % DIRECTION_OPTIONS.length];
}

export function getDirectionLabel(direction: LanguageDirection) {
  return (
    DIRECTION_OPTIONS.find(
      (item) => item.source === direction.source && item.target === direction.target
    )?.label ?? "中文 → 印尼语"
  );
}
