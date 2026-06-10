import { useEffect, useState } from "react";

export const OFFLINE_AI_MESSAGE = "当前离线：AI 翻译不可用，应急短语仍可使用";

function getOnlineState() {
  return typeof navigator === "undefined" ? true : navigator.onLine;
}

export function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState(getOnlineState);

  useEffect(() => {
    const updateOnlineState = () => setIsOnline(getOnlineState());

    window.addEventListener("online", updateOnlineState);
    window.addEventListener("offline", updateOnlineState);

    return () => {
      window.removeEventListener("online", updateOnlineState);
      window.removeEventListener("offline", updateOnlineState);
    };
  }, []);

  return isOnline;
}
