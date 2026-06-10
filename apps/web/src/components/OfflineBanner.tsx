import { OFFLINE_AI_MESSAGE, useOnlineStatus } from "../lib/useOnlineStatus";

export function OfflineBanner() {
  const isOnline = useOnlineStatus();

  if (isOnline) {
    return null;
  }

  return (
    <div className="offline-banner" role="status">
      {OFFLINE_AI_MESSAGE}
    </div>
  );
}
