import type { LanguageDirection } from "@travel-translator/shared";
import { DIRECTION_OPTIONS } from "../lib/languages";

interface LanguageDirectionToggleProps {
  value: LanguageDirection;
  disabled?: boolean;
  onChange: (direction: LanguageDirection) => void;
}

export function LanguageDirectionToggle({
  value,
  disabled = false,
  onChange
}: LanguageDirectionToggleProps) {
  return (
    <div className="segmented-control" role="group" aria-label="语言方向">
      {DIRECTION_OPTIONS.map((option) => {
        const isActive = option.source === value.source && option.target === value.target;

        return (
          <button
            type="button"
            key={`${option.source}-${option.target}`}
            className={isActive ? "segment active" : "segment"}
            disabled={disabled}
            onClick={() => onChange(option)}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
