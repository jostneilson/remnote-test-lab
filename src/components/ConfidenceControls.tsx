import { useEffect, useState } from 'react';
import { usePlugin, useSessionStorageState } from '@remnote/plugin-sdk';
import { STATUS_KEY } from '../native/tracker';

export function ConfidenceControls({ cardId }: { cardId?: string }) {
    const plugin = usePlugin();
    const [status] = useSessionStorageState<any>(STATUS_KEY, null);
    const [saveError] = useSessionStorageState<string | null>('testlab-native-error', null);
    const [pending, setPending] = useState<string | null>(null);
    const [error, setError] = useState('');
    useEffect(() => { setPending(null); setError(''); }, [status?.presentationId, status?.confidence, saveError]);
    useEffect(() => {
        if (!pending) return;
        // A lost/misrouted message must never lock the native study controls indefinitely.
        const timer = setTimeout(() => {
            setPending(null);
            setError('Confidence was not confirmed. Select it again. If this continues, reload Test Lab.');
        }, 5000);
        return () => clearTimeout(timer);
    }, [pending, status?.presentationId]);
    if (!status || (cardId !== undefined && cardId !== status.cardId)) return null;
    return <section aria-label="Question confidence" style={{ padding: '10px 0', fontFamily: 'system-ui, sans-serif', color: 'inherit' }}>
        <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 8 }}>Before answering, how sure are you?</div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>{['confident', 'unsure', 'guessed'].map(value => {
            const selected = status.confidence === value;
            const palette = value === 'confident' ? { edge: '#34d399', fill: '#065f46', text: '#d1fae5' }
                : value === 'unsure' ? { edge: '#fbbf24', fill: '#78350f', text: '#fef3c7' }
                : { edge: '#c084fc', fill: '#581c87', text: '#f3e8ff' };
            return <button key={value} type="button" aria-pressed={selected} disabled={!!pending}
                style={{ padding: '8px 12px', minHeight: 38, borderRadius: 7, border: `2px solid ${palette.edge}`, background: selected ? palette.fill : 'transparent', color: selected ? palette.text : 'inherit', boxShadow: selected ? `0 0 0 2px ${palette.edge}55` : 'none', cursor: pending ? 'wait' : 'pointer', fontSize: 13, fontWeight: selected ? 700 : 500 }}
                onClick={async () => {
                    if (status.confidence === value) return;
                    setPending(value); setError('');
                    try { await plugin.messaging.broadcast({ type: 'testlab-native-confidence', cardId: status.cardId, presentationId: status.presentationId, confidence: value }); }
                    catch { setPending(null); setError('Could not save confidence. Try again before answering.'); }
                }}>{value[0].toUpperCase() + value.slice(1)}{selected ? ' ✓' : ''}</button>;
        })}</div>
        <div aria-live="polite" style={{ fontSize: 12, marginTop: 7, opacity: .8 }}>{pending ? 'Saving confidence…' : status.confidence ? 'Confidence saved for this question.' : 'Optional · no choice is recorded as unknown.'}</div>
        {saveError && <div role="alert" style={{ fontSize: 12 }}>Saving paused. Use Retry saving in the Current test sidebar before continuing.</div>}
        {error && <div role="alert" style={{ fontSize: 12 }}>{error}</div>}
    </section>;
}
