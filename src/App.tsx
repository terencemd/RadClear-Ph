import { useEffect, useState } from 'react';
import { AdminPortal } from './components/AdminPortal';
import { DicomGuideSection } from './components/DicomGuideSection';
import { EmergencyBanner } from './components/EmergencyBanner';
import { FaqSection } from './components/FaqSection';
import { FeesSection } from './components/FeesSection';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { HowItWorksSection } from './components/HowItWorksSection';
import { IntakeFlow } from './components/IntakeFlow';
import { B2BModal, SamplePdfModal, TrackCaseModal } from './components/Modals';
import { OfflineIndicator } from './components/PWAInstallButton';
import { SampleReportSection } from './components/SampleReportSection';
import {
  INITIAL_TRACKED_CASES,
  SERVICE_TIERS,
  TierKey,
  TrackedCaseRecord,
} from './data/radclearData';

function isAdminHash(): boolean {
  return window.location.hash.replace(/^#\/?/, '').toLowerCase() === 'admin';
}

export default function App() {
  const [adminView, setAdminView] = useState<boolean>(() => isAdminHash());
  const [intakeOpen, setIntakeOpen] = useState(false);
  const [selectedTier, setSelectedTier] = useState<TierKey>('tier2');
  const [selectedModalityId, setSelectedModalityId] = useState('t2-ct');

  const [sampleModalOpen, setSampleModalOpen] = useState(false);
  const [b2bModalOpen, setB2BModalOpen] = useState(false);
  const [trackModalOpen, setTrackModalOpen] = useState(false);
  const [trackInitialId, setTrackInitialId] = useState('RC-2026-8412');
  const [trackInitialEmail, setTrackInitialEmail] = useState('demo@radclear.ph');

  const [trackedCases, setTrackedCases] = useState<Record<string, TrackedCaseRecord>>(
    INITIAL_TRACKED_CASES
  );

  useEffect(() => {
    const onHashChange = () => setAdminView(isAdminHash());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const handleOpenAdmin = () => {
    window.location.hash = 'admin';
    setAdminView(true);
    window.scrollTo({ top: 0 });
  };

  const handleExitAdmin = () => {
    if (window.history.replaceState) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    } else {
      window.location.hash = '';
    }
    setAdminView(false);
  };

  const handleOpenIntake = (tier: TierKey, modalityId: string) => {
    setSelectedTier(tier);
    setSelectedModalityId(modalityId);
    setIntakeOpen(true);
  };

  const handleChangeTier = (tier: TierKey) => {
    setSelectedTier(tier);
    setSelectedModalityId(SERVICE_TIERS[tier].items[0].id);
  };

  const handleCaseCreated = (record: TrackedCaseRecord) => {
    setTrackedCases((prev) => ({
      [record.caseId]: record,
      ...prev,
    }));
  };

  const handleOpenTrackWithCase = (caseId: string, patientEmail: string) => {
    setTrackInitialId(caseId);
    setTrackInitialEmail(patientEmail);
    setTrackModalOpen(true);
  };

  if (adminView) {
    return (
      <div className="min-h-screen bg-paper text-ink antialiased selection:bg-ink selection:text-paper">
        <AdminPortal onExit={handleExitAdmin} />
        <OfflineIndicator />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-paper text-ink antialiased selection:bg-ink selection:text-paper">
      <EmergencyBanner />

      <Header
        onOpenTrack={() => {
          setTrackInitialId('RC-2026-8412');
          setTrackInitialEmail('demo@radclear.ph');
          setTrackModalOpen(true);
        }}
      />

      <main>
        <HeroSection
          onOpenIntake={handleOpenIntake}
          onOpenSampleModal={() => setSampleModalOpen(true)}
        />
        <SampleReportSection onOpenSampleModal={() => setSampleModalOpen(true)} />
        <FeesSection
          onSelectStudy={handleOpenIntake}
          onOpenB2B={() => setB2BModalOpen(true)}
        />
        <HowItWorksSection />
        <DicomGuideSection
          onOpenBlindUpload={() => handleOpenIntake('tier2', 't2-ct')}
        />
        <FaqSection />
      </main>

      <Footer onOpenAdmin={handleOpenAdmin} />

      <IntakeFlow
        isOpen={intakeOpen}
        tier={selectedTier}
        modalityId={selectedModalityId}
        onChangeTier={handleChangeTier}
        onChangeModality={setSelectedModalityId}
        onClose={() => setIntakeOpen(false)}
        onCaseCreated={handleCaseCreated}
        onOpenTrackWithCase={handleOpenTrackWithCase}
      />

      <SamplePdfModal
        isOpen={sampleModalOpen}
        onClose={() => setSampleModalOpen(false)}
      />

      <B2BModal
        isOpen={b2bModalOpen}
        onClose={() => setB2BModalOpen(false)}
      />

      <TrackCaseModal
        isOpen={trackModalOpen}
        initialCaseId={trackInitialId}
        initialEmail={trackInitialEmail}
        cases={trackedCases}
        onClose={() => setTrackModalOpen(false)}
        onOpenSamplePdf={() => setSampleModalOpen(true)}
      />

      <OfflineIndicator />
    </div>
  );
}
