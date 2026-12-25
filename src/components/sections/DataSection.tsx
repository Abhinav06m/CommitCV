import { useRef } from 'react';
import HoldButton from '@/components/kokonutui/hold-button';
import { Section } from '../fields';

interface Props { onSave: () => void; onLoad: (file: File) => void; onReset: () => void }

export function DataSection({ onSave, onLoad, onReset }: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  return (
    <Section title="Your data" summary="Saved in this browser">
      <div className="section-sub">Everything is saved automatically on this device. Back it up to a file, restore it, or start over.</div>
      <div className="btn-row" style={{ alignItems: 'center' }}>
        <button type="button" className="ghost" onClick={onSave}>Save data</button>
        <button type="button" className="ghost" onClick={() => fileRef.current?.click()}>Load data</button>
        {/* Kokonut UI HoldButton: press and hold to confirm, so no pop-up is needed */}
        <HoldButton variant="red" holdDuration={1200} completeLabel="Cleared" onHoldComplete={() => window.setTimeout(onReset, 700)}>
          Hold to reset all
        </HoldButton>
        <input ref={fileRef} type="file" accept="application/json,.json" hidden aria-label="Load a saved data file" onChange={e => { const f = e.target.files?.[0]; if (f) onLoad(f); e.target.value = ''; }} />
      </div>
    </Section>
  );
}
