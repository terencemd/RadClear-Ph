import { PWAInstallButton } from './PWAInstallButton';

interface HeaderProps {
  onOpenTrack: () => void;
}

export function Header({ onOpenTrack }: HeaderProps) {
  return (
    <header className="sticky top-0 z-40 bg-paper/95 backdrop-blur-sm border-b border-rule">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-8 h-14 flex items-center justify-between gap-4 sm:gap-8">
        <a
          href="#top"
          className="flex items-center gap-2.5 text-sm font-medium text-ink shrink-0 whitespace-nowrap"
          aria-label="RadClear PH Home"
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#DF9E23"
            strokeWidth="1.8"
            className="shrink-0"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="4" fill="#DF9E23" stroke="none" />
            <line x1="12" y1="2" x2="12" y2="5.5" />
            <line x1="12" y1="18.5" x2="12" y2="22" />
            <line x1="2" y1="12" x2="5.5" y2="12" />
            <line x1="18.5" y1="12" x2="22" y2="12" />
            <line x1="4.9" y1="4.9" x2="7.4" y2="7.4" />
            <line x1="16.6" y1="16.6" x2="19.1" y2="19.1" />
            <line x1="19.1" y1="4.9" x2="16.6" y2="7.4" />
            <line x1="7.4" y1="16.6" x2="4.9" y2="19.1" />
          </svg>
          <span className="hidden sm:inline">
            Online radiology in <strong className="font-semibold">the Philippines</strong>
          </span>
          <span className="sm:hidden font-semibold tracking-wider text-xs uppercase">
            RadClear PH
          </span>
        </a>

        <nav className="hidden md:flex items-center gap-6 text-sm text-ink">
          <a
            href="#how-it-works"
            className="whitespace-nowrap shrink-0 hover:text-muted transition-colors"
          >
            How it works
          </a>
          <a
            href="#fees"
            className="whitespace-nowrap shrink-0 hover:text-muted transition-colors"
          >
            Fees
          </a>
          <a
            href="#clinics"
            className="whitespace-nowrap shrink-0 hover:text-muted transition-colors"
          >
            For clinics
          </a>
          <a
            href="#dicom-guide"
            className="whitespace-nowrap shrink-0 hover:text-muted transition-colors"
          >
            DICOM guide
          </a>
          <a
            href="#faq"
            className="whitespace-nowrap shrink-0 hover:text-muted transition-colors"
          >
            FAQ
          </a>
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <PWAInstallButton />
          <button
            type="button"
            onClick={onOpenTrack}
            className="text-sm font-medium text-ink hover:text-amber-signal transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Track my case</span>
            <span className="font-mono text-xs" aria-hidden="true">
              ↗
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
