export function EmergencyBanner() {
  return (
    <div className="bg-rule text-paper text-center px-4 py-2 font-mono text-[11px] tracking-wide">
      <span className="text-amber-signal font-semibold uppercase mr-1.5">
        NOT FOR EMERGENCIES —
      </span>
      If you have chest pain, stroke symptoms, severe trauma, or acute shortness of breath, proceed to the nearest Emergency Room immediately.
    </div>
  );
}
