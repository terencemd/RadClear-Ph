import { useEffect, useState } from 'react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  useEffect(() => {
    if (!showIOSGuide) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowIOSGuide(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showIOSGuide]);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className="px-2 sm:px-2.5 py-1 border border-ink bg-paper text-ink font-mono text-[10px] sm:text-[11px] hover:bg-ink hover:text-paper transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        Install App ↓
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="px-2 sm:px-2.5 py-1 border border-ink bg-paper text-ink font-mono text-[10px] sm:text-[11px] hover:bg-ink hover:text-paper transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Install App ↓
        </button>

        {showIOSGuide && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Install RadClear PH on iPhone or iPad"
            className="fixed inset-0 z-50 bg-ink/40 flex items-center justify-center p-4"
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowIOSGuide(false);
            }}
          >
            <div className="bg-surface border border-rule w-full max-w-sm p-6 space-y-4">
              <div className="flex items-start justify-between gap-4 border-b border-hairline pb-3">
                <div>
                  <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-amber-signal font-semibold">
                    iOS Home Screen App
                  </div>
                  <h3 className="font-sans font-bold text-lg text-ink mt-0.5">
                    Install RadClear PH
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="w-8 h-8 border border-rule text-ink hover:bg-tint font-mono text-xs cursor-pointer"
                  aria-label="Close install guide"
                >
                  ✕
                </button>
              </div>

              <ol className="space-y-2.5 text-sm text-ink leading-relaxed">
                <li>
                  <span className="font-mono text-xs text-muted mr-1.5">01.</span>
                  Open this page in <strong>Safari</strong> and tap the{' '}
                  <strong>Share</strong> button at the bottom toolbar.
                </li>
                <li>
                  <span className="font-mono text-xs text-muted mr-1.5">02.</span>
                  Scroll down and tap <strong>Add to Home Screen</strong>.
                </li>
                <li>
                  <span className="font-mono text-xs text-muted mr-1.5">03.</span>
                  Tap <strong>Add</strong> to launch RadClear PH full-screen from your home screen.
                </li>
              </ol>

              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full py-2.5 bg-ink text-paper text-xs font-medium hover:bg-ink/85 transition-colors cursor-pointer"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-4 left-4 z-50 border border-ink bg-paper px-3 py-2 font-mono text-[11px] text-ink flex items-center gap-2"
    >
      <span className="w-2 h-2 bg-amber-signal shrink-0" aria-hidden="true" />
      <span>Offline Mode — Cached view active</span>
    </div>
  );
}
