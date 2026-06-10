import { useState } from "react";
import { OfflineBanner } from "./components/OfflineBanner";
import { BottomNav, type AppTab } from "./components/BottomNav";
import { PhotoTranslator } from "./components/PhotoTranslator";
import { Phrasebook } from "./components/Phrasebook";
import { VoiceTranslator } from "./components/VoiceTranslator";

const TAB_TITLES: Record<AppTab, string> = {
  voice: "语音翻译",
  photo: "拍照翻译",
  phrases: "应急短语"
};

export function App() {
  const [activeTab, setActiveTab] = useState<AppTab>("voice");

  return (
    <>
      <OfflineBanner />
      <main className="app-shell">
        <header className="app-header" aria-labelledby="app-title">
          <p className="eyebrow">Travel CN-ID</p>
          <h1 id="app-title">{TAB_TITLES[activeTab]}</h1>
        </header>

        {activeTab === "voice" ? <VoiceTranslator /> : null}
        {activeTab === "photo" ? <PhotoTranslator /> : null}
        {activeTab === "phrases" ? <Phrasebook /> : null}
      </main>
      <BottomNav activeTab={activeTab} onChange={setActiveTab} />
    </>
  );
}
