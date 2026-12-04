import { useEffect, useState } from 'react';
import { renderWidget, usePlugin, useSessionStorageState } from '@remnote/plugin-sdk';
import { ConfidenceControls } from '../components/ConfidenceControls';
import { DASHBOARD_KEY, STATUS_KEY, Review } from '../native/tracker';
const rating = (score: number | null) => score === 1 ? 'Good' : score === 1.5 ? 'Easy' : score === 0 ? 'Forgot' : score === .5 ? 'Hard' : 'Unknown';
function Sidebar() {
    const plugin = usePlugin();
    const [actionPending, setActionPending] = useState<{requestId: string; sourceId: string} | null>(null);
    const [retryAction, setRetryAction] = useState<{requestId: string; sourceId: string} | null>(null);
    const [actionError, setActionError] = useState('');
    const [view] = useSessionStorageState<any>(DASHBOARD_KEY, null);
    const [status] = useSessionStorageState<any>(STATUS_KEY, null);
    const [error] = useSessionStorageState<string | null>('testlab-native-error', null);
    const summary = view?.summary;
    useEffect(() => {
        if (actionPending && summary?.id !== actionPending.sourceId) { setActionPending(null); setRetryAction(null); setActionError(''); }
    }, [summary?.id, actionPending]);
    useEffect(() => {
        if (!actionPending) return;
        const timer = setTimeout(() => { setActionPending(null); setActionError('New attempt was not confirmed. Retry with the same button; existing records stay safe.'); }, 5000);
        return () => clearTimeout(timer);
    }, [actionPending]);
    const seen = new Set<string>();
    return <main style={{ fontFamily: 'system-ui, sans-serif', color: 'inherit', padding: 14, fontSize: 13, lineHeight: 1.5 }}>
        <div style={{ fontSize: 11, opacity: .65 }}>TEST LAB · 0.4.0</div>
        <h2 style={{ fontSize: 18, margin: '4px 0 12px' }}>{summary?.title || 'Current test'}</h2>
        {!summary ? <p>Open a tracked test document and use RemNote’s normal <strong>Practice all / from beginning</strong>. Your score and answers will appear here.</p> : <>
            <div style={{ fontSize: 12, marginBottom: 8, opacity: .8 }}>{summary.attemptNumber ? `Attempt ${summary.attemptNumber}` : summary.numberingBasis === 'not-counted' ? 'No new attempt counted' : 'Existing attempt'}{summary.resumeCount ? ` · Resumed ${summary.resumeCount} ${summary.resumeCount === 1 ? 'time' : 'times'}` : ''}</div>
            <div style={{ padding: 12, border: '1px solid #8886', borderRadius: 8 }}>
                <strong style={{ fontSize: 22 }}>{summary.firstPassCorrect} correct</strong>
                <div>First pass · {summary.reviewedDistinct} of {summary.expectedCardIds.length} questions reviewed</div>
                <div>{summary.firstPassWrong} wrong · {summary.firstPassPartial || 0} hard · {summary.unknown} unknown</div>
                <div style={{ marginTop: 6, opacity: .75 }}>{summary.status === 'ended' ? 'Ended' : summary.status === 'paused' ? 'Paused · resumes when you return' : 'In progress'} · {summary.coverage === 'unavailable' ? 'No native cards recognized — coverage unavailable' : summary.coverage === 'excluded' ? 'All recognized cards were already disabled' : summary.unreviewedCardIds.length ? `${summary.unreviewedCardIds.length} unreviewed` : 'All questions reviewed'} · {summary.totalReviews} reviews including repeats</div>
                {!!summary.excludedDisabledCardIds.length && <div>{summary.excludedDisabledCardIds.length} previously disabled cards excluded</div>}
            </div>
            {status?.attemptId === summary.id && <ConfidenceControls />}
            <p aria-live="polite" style={{ fontSize: 12 }}>{error ? 'Saving paused — your pending records are kept on this device.' : view.reviews.some((r: any) => !r.saved) ? 'Saving results…' : 'Saved automatically to ordinary RemNote notes.'}</p>
            {error && <div role="alert"><p>{error}</p><button onClick={() => plugin.messaging.broadcast({ type: 'testlab-native-retry' })}>Retry saving</button></div>}
            {view.noteId && <button style={{ marginBottom: 14 }} onClick={() => plugin.window.openRem(view.noteId)}>Open saved attempt</button>}
            <div style={{ marginBottom: 14 }}>
                <button type="button" disabled={!!actionPending} style={{ padding: '7px 10px', border: '1px solid #8888', borderRadius: 6, background: 'transparent', color: 'inherit', cursor: 'pointer' }} onClick={async () => {
                    const request = retryAction && retryAction.sourceId === summary.id ? retryAction : { sourceId: summary.id, requestId: `${Date.now()}-${Math.random().toString(36).slice(2)}` };
                    setActionPending(request); setRetryAction(request); setActionError('');
                    try { await plugin.messaging.broadcast({type: 'testlab-native-new-attempt', documentId: summary.documentId, requestId: request.requestId}); }
                    catch { setActionPending(null); setActionError('Could not start a new attempt. Your existing results are safe.'); }
                }}>{actionPending ? 'Starting…' : 'Start new attempt'}</button>
                <div style={{ fontSize: 11, opacity: .7, marginTop: 5 }}>Returning normally resumes unfinished work. This button starts a fresh score using enabled cards. For all cards, use “Test Lab: re-enable this full test” from its document.</div>
                {actionError && <div role="alert">{actionError}</div>}
            </div>
            <h3 style={{ margin: '6px 0', fontSize: 14 }}>Answer record</h3>
            <p style={{ fontSize: 11, opacity: .7 }}>Correctness comes from your accepted native rating. The SDK does not expose the selected option.</p>
            {!view.reviews.length && <p>No answers yet. Choose confidence before answering your first question.</p>}
            <ol style={{ listStyle: 'none', padding: 0, margin: 0 }}>{view.reviews.map((r: Review & { saved: boolean }, index: number) => {
                const repeated = seen.has(r.cardId); seen.add(r.cardId);
                return <li key={r.id} style={{ borderTop: '1px solid #8885', padding: '10px 0', overflowWrap: 'anywhere' }}>
                    <div style={{ fontWeight: 600 }}>{index + 1}. {r.question.prompt}</div>
                    <div style={{ marginTop: 4 }}>{r.outcome === 'partial' ? 'Hard / partial' : r.outcome[0].toUpperCase() + r.outcome.slice(1)} · {rating(r.score)} · {repeated ? 'Repeat' : 'First pass'}</div>
                    <div style={{ opacity: .8 }}>Confidence: {r.confidence || 'unknown'} · {r.saved ? 'Saved' : 'Pending'}</div>
                    <time style={{ fontSize: 11, opacity: .6 }} dateTime={new Date(r.at).toISOString()}>{new Date(r.at).toLocaleTimeString()}</time>
                </li>;
            })}</ol>
        </>}
    </main>;
}
renderWidget(Sidebar);
