"use client";

import { useSyncExternalStore } from "react";

const IN_APP = /WhatsApp|FBAN|FBAV|FB_IAB|Instagram|Line\/|Snapchat|TikTok/i;

function detect() {
  const ua = navigator.userAgent;
  return {
    insecure: !window.isSecureContext,
    inApp: IN_APP.test(ua) || !("PublicKeyCredential" in window),
    android: /Android/i.test(ua),
  };
}

const subscribe = () => () => {};
let snapshot: ReturnType<typeof detect> | null = null;
const getSnapshot = () => (snapshot ??= detect());
const getServerSnapshot = () => null;

export function InAppBrowserNotice() {
  const env = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  if (env?.insecure) {
    return (
      <div className="rounded-2xl border border-[#d8f3a8] bg-brand-soft p-4 text-sm">
        <p className="font-semibold text-brand-text">Face ID and fingerprint sign-in need a secure link</p>
        <p className="mt-1 text-muted">This test address uses http. Open the https version of OrbitPass to sign in.</p>
      </div>
    );
  }
  if (!env?.inApp) return null;

  const url = typeof window === "undefined" ? "" : window.location.href;
  const chromeIntent = url.replace(/^https?:\/\//, "intent://") + "#Intent;scheme=https;package=com.android.chrome;end";

  return (
    <div className="rounded-2xl border border-[#d8f3a8] bg-brand-soft p-4 text-sm">
      <p className="font-semibold text-brand-text">Open this page in your phone&apos;s browser</p>
      <p className="mt-1 text-muted">
        Face ID and fingerprint sign-in don&apos;t work inside WhatsApp or other in-app browsers. Tap the ⋮ menu and choose
        “Open in browser”.
      </p>
      {env.android && (
        <a href={chromeIntent} className="btn btn-brand mt-3 !min-h-[44px] text-sm">
          Open in Chrome
        </a>
      )}
    </div>
  );
}
