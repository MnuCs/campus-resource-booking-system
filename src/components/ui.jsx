import { useCallback, useEffect, useState } from 'react';
import { api } from '../store.jsx';

export const Pill = ({ s, children }) => <span className={`pill ${s || ''}`}>{children || s}</span>;
export const Skel = ({ h = 60, n = 3 }) => Array.from({ length: n }, (_, i) => <div key={i} className="sk" style={{ height: h }} />);
export const ErrorState = ({ what, retry }) => (
  <p>Couldn’t load {what}. <button className="ghost sm" onClick={retry}>Retry</button></p>
);
export const Chips = ({ options, value, onChange }) => (
  <div className="chips">
    {options.map((o) => <button key={o} className={o === value ? 'on' : ''} onClick={() => onChange(o)}>{o}</button>)}
  </div>
);
export function Modal({ title, children, onClose }) {
  return (
    <div className="modal" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="mbox" role="dialog" aria-modal="true" aria-label={title}>
        <h2>{title}</h2>
        {children}
      </div>
    </div>
  );
}
// Loads data through the mock API, exposing loading / error / data states plus a retry.
export function useLoad(fn, deps, failRate = 0.05) {
  const [state, setState] = useState({ loading: true });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const run = useCallback(() => {
    setState({ loading: true });
    api(fn, 450, failRate).then((data) => setState({ data })).catch(() => setState({ error: true }));
  }, deps);
  useEffect(() => { run(); }, [run]);
  return [state, run];
}
