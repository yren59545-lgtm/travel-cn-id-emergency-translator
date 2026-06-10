export type AppTab = "voice" | "photo" | "phrases";

interface BottomNavProps {
  activeTab: AppTab;
  onChange: (tab: AppTab) => void;
}

const NAV_ITEMS: Array<{ tab: AppTab; label: string; icon: string }> = [
  { tab: "voice", label: "语音", icon: "语" },
  { tab: "photo", label: "拍照", icon: "照" },
  { tab: "phrases", label: "短语", icon: "短" }
];

export function BottomNav({ activeTab, onChange }: BottomNavProps) {
  return (
    <nav className="bottom-nav" aria-label="主要功能">
      {NAV_ITEMS.map((item) => (
        <button
          type="button"
          key={item.tab}
          className={activeTab === item.tab ? "bottom-nav-item active" : "bottom-nav-item"}
          onClick={() => onChange(item.tab)}
          aria-current={activeTab === item.tab ? "page" : undefined}
        >
          <span aria-hidden="true">{item.icon}</span>
          <span>{item.label}</span>
        </button>
      ))}
    </nav>
  );
}
