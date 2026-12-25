import { useId, useState, type ReactNode } from 'react';

interface FieldProps {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  placeholder?: string;
  autoComplete?: string;
  name?: string;
}

export function Field({ label, value, onChange, type = 'text', ...rest }: FieldProps) {
  const id = useId();
  return (
    <>
      <label htmlFor={id}>{label}</label>
      <input id={id} type={type} value={value} onChange={e => onChange(e.target.value)} {...rest} />
    </>
  );
}

interface TextAreaProps {
  label?: string;
  ariaLabel?: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  minHeight?: number;
}

export function TextAreaField({ label, ariaLabel, value, onChange, placeholder, minHeight }: TextAreaProps) {
  const id = useId();
  return (
    <>
      {label && <label htmlFor={id}>{label}</label>}
      <textarea id={id} aria-label={label ? undefined : ariaLabel} value={value} placeholder={placeholder} style={minHeight ? { minHeight } : undefined} onChange={e => onChange(e.target.value)} />
    </>
  );
}

interface SelectProps { label: string; value: string; onChange: (v: string) => void; options: { value: string; label: string }[] }

export function SelectField({ label, value, onChange, options }: SelectProps) {
  const id = useId();
  return (
    <>
      <label htmlFor={id}>{label}</label>
      <select id={id} value={value} onChange={e => onChange(e.target.value)}>
        {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </>
  );
}

/** Button that runs an async AI action and shows its error underneath. */
export function AiButton({ children, onRun }: { children: string; onRun: () => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  return (
    <span className="ai-wrap">
      <button
        type="button"
        className="ai"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setError('');
          try { await onRun(); } catch (err) { setError(err instanceof Error ? err.message : String(err)); } finally { setBusy(false); }
        }}
      >
        {busy ? 'Thinking…' : children}
      </button>
      {error && <p className="ai-error" role="alert">{error}</p>}
    </span>
  );
}

export function Section({ title, summary, defaultOpen = false, children }: { title: string; summary?: string; defaultOpen?: boolean; children: ReactNode }) {
  return (
    <details className="sec" open={defaultOpen}>
      <summary>
        <span className="sec-title">{title}</span>
        <span className="sec-sum">{summary}</span>
        <span className="sec-chev" aria-hidden="true">›</span>
      </summary>
      <div className="sec-body">{children}</div>
    </details>
  );
}
