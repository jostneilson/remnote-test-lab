import type { RNPlugin } from '@remnote/plugin-sdk';
import { plainText } from './text';
export const NATIVE_MARKER = 'TestLab native test v1';
export const HISTORY_TITLE = 'Test Lab — Native Attempts';
export const STATUS_KEY = 'testlab-native-status';
export const DASHBOARD_KEY = 'testlab-native-dashboard';
export type Question = {
    cardId: string;
    remId: string;
    prompt: string;
    topicPath: string[];
    options: {
        remId: string;
        text: string;
    }[];
    enabled: boolean;
};
type Presentation = {
    id: string;
    loadedAt: number;
    confidence: string | null;
    done?: boolean;
};
export type Review = {
    schema: string;
    id: string;
    cardId: string;
    question: Question;
    at: number;
    score: number | null;
    scoreSource: string;
    outcome: string;
    confidence: string | null;
    selectedOptionIds: null;
    pass?: 'first' | 'repeat';
    questionReviewNumber?: number;
    attemptNumber?: number | null;
    noteId?: string;
    applied?: boolean;
};
type Attempt = {
    id: string;
    kbId: string;
    documentId: string;
    title: string;
    startedAt: number;
    endedAt?: number;
    questions: Question[];
    presentations: Record<string, Presentation>;
    reviews: Review[];
    sequence: number;
    noteId?: string;
    summaryId?: string;
    snapshotId?: string;
    overviewId?: string;
    attemptNumber?: number | null;
    previousAttemptId?: string | null;
    startReason?: string;
    resumeCount?: number;
    sessions?: { startedAt: number; endedAt?: number }[];
    finishReason?: string;
    numberingBasis?: string;
};
type State = {
    attempt?: Attempt;
    tests?: Record<string, Attempt>;
    numbers?: Record<string, number>;
    actions?: string[];
};
export class NativeTracker {
    private state: State = {};
    private key = '';
    private indexed = false;
    private historyHeads: Record<string, {id: string; startedAt: number}> = {};
    constructor(readonly plugin: RNPlugin) { }
    private async init() {
        const kb = await this.plugin.kb.getCurrentKnowledgeBaseData();
        if (!kb)
            throw Error('No active knowledge base');
        const key = 'testlab-native-state-v1:' + kb._id;
        if (this.key === key)
            return;
        this.key = key;
        this.indexed = false;
        this.historyHeads = {};
        this.state = await this.plugin.storage.getLocal(this.key) || {};
        this.state.tests ||= {};
        this.state.numbers ||= {};
        this.state.actions ||= [];
        if (this.state.attempt) this.state.tests[this.state.attempt.documentId] = this.state.attempt;
    }
    private async persist() {
        if (this.state.attempt) this.state.tests![this.state.attempt.documentId] = this.state.attempt;
        await this.plugin.storage.setLocal(this.key, this.state);
    }
    private async plain(text: any) {
        return plainText(this.plugin, text);
    }
    async marked(id: string) {
        const r = await this.plugin.rem.findOne(id);
        return !!r && (await Promise.all((await r.getChildrenRem()).map(async (c) => (await this.plain(c.text)) === NATIVE_MARKER))).some(Boolean);
    }
    async mark(id: string) {
        if (await this.marked(id))
            return;
        const r = await this.plugin.rem.findOne(id);
        if (!r)
            throw Error('Open a test document first');
        const m = await this.plugin.rem.createRem();
        if (!m)
            throw Error('Cannot create test marker');
        await m.setText([NATIVE_MARKER]);
        await m.setParent(id);
    }
    async questions(id: string) {
        const root = await this.plugin.rem.findOne(id);
        if (!root)
            return [];
        const result: Question[] = [];
        const descendants = [root, ...await root.getDescendants()];
        for (let offset = 0; offset < descendants.length; offset += 8) {
          await Promise.all(descendants.slice(offset, offset + 8).map(async r => {
            if (!await r.hasPowerup('mc')) return;
            const options = await Promise.all((await r.getChildrenRem()).map(async (c) => ({ remId: c._id, text: await this.plain(c.text) })));
            const topicPath: string[] = [];
            let parent = await r.getParentRem();
            for (let i = 0; parent && i < 20; i++) {
                topicPath.unshift(await this.plain(parent.text));
                if (parent._id === id)
                    break;
                parent = await parent.getParentRem();
            }
            for (const c of await r.getCards())
                result.push({ cardId: c._id, remId: r._id, prompt: await this.plain(r.text), topicPath, options, enabled: await r.getEnablePractice() });
          }));
        }
        // Retain document order even if concurrent API reads finish out of order.
        const order = new Map(descendants.map((r, i) => [r._id, i]));
        return result.sort((a, b) => order.get(a.remId)! - order.get(b.remId)!);
    }
    async reenable(id: string) {
        if (!await this.marked(id))
            throw Error('This document is not a tracked test');
        const root = await this.plugin.rem.findOne(id);
        if (!root) return;
        for (const rem of [root, ...await root.getDescendants()]) {
            if (await rem.hasPowerup('mc')) await rem.setEnablePractice(true);
        }
    }
    private async child(parent: string, text: string) {
        const p = await this.plugin.rem.findOne(parent);
        for (const c of await p?.getChildrenRem() || [])
            if (await this.plain(c.text) === text)
                return c;
        const r = await this.plugin.rem.createRem();
        if (!r)
            throw Error('Cannot write attempt note');
        await r.setText([text]);
        await r.setParent(parent);
        return r;
    }
    async history() {
        let r = await this.plugin.rem.findByName([HISTORY_TITLE], null);
        if (!r) {
            r = await this.plugin.rem.createRem();
            if (!r)
                throw Error('Cannot write history');
            await r.setText([HISTORY_TITLE]);
            await r.setIsDocument(true);
        }
        return r;
    }
    private async notes(a: Attempt) {
        if (!a.noteId) {
            const root = await this.history();
            a.noteId = (await this.child(root._id, `${a.title} — ${new Date(a.startedAt).toISOString()} — ${a.id}`))._id;
            await this.persist();
        }
        if (!a.snapshotId) {
            a.snapshotId = (await this.child(a.noteId, JSON.stringify({ schema: 'testlab-native-snapshot-v1', attemptId: a.id, documentId: a.documentId, questions: a.questions })))._id;
            await this.persist();
        }
        return a.noteId;
    }
    private metadata(a: Attempt) {
        a.attemptNumber ??= null; // Historical versions did not distinguish resumes reliably.
        a.numberingBasis ||= a.attemptNumber === null ? 'legacy-unassigned' : 'v0.4+';
        a.resumeCount ||= 0;
        a.sessions ||= [{ startedAt: a.startedAt, ...(a.endedAt ? { endedAt: a.endedAt } : {}) }];
    }
    private async indexNumbers() {
        if (this.indexed) return;
        const root = await this.plugin.rem.findByName([HISTORY_TITLE], null);
        for (const note of await root?.getChildrenRem() || []) {
            for (const child of await note.getChildrenRem()) {
                const text = await this.plain(child.text);
                if (!text.startsWith('{"schema":"testlab-native-attempt-v1"')) continue;
                try {
                    const record = JSON.parse(text);
                    if (typeof record.documentId === 'string' && typeof record.id === 'string' && typeof record.startedAt === 'number' && (!this.historyHeads[record.documentId] || this.historyHeads[record.documentId].startedAt < record.startedAt))
                        this.historyHeads[record.documentId] = {id: record.id, startedAt: record.startedAt};
                    if (typeof record.documentId === 'string' && Number.isInteger(record.attemptNumber) && record.attemptNumber > 0)
                        this.state.numbers![record.documentId] = Math.max(this.state.numbers![record.documentId] || 0, record.attemptNumber);
                } catch { /* Other ordinary notes are never modified. */ }
            }
        }
        this.indexed = true;
    }
    private async unchanged(a: Attempt) {
        const root = await this.plugin.rem.findOne(a.documentId);
        if (!root) return false;
        const descendants = new Set((await root.getDescendants()).map(r => r._id));
        for (const q of a.questions) {
            const rem = await this.plugin.rem.findOne(q.remId);
            if (!rem || !descendants.has(q.remId) || await this.plain(rem.text) !== q.prompt) return false;
            const options = await Promise.all((await rem.getChildrenRem()).map(async c => ({remId: c._id, text: await this.plain(c.text)})));
            if (JSON.stringify(options) !== JSON.stringify(q.options)) return false;
        }
        // Disabled cards may no longer be enumerated by the SDK; only NEW IDs imply a changed bank.
        return (await this.questions(a.documentId)).every(q => a.questions.some(old => old.cardId === q.cardId));
    }
    private async pause(a: Attempt, at: number) {
        this.metadata(a);
        if (!a.endedAt) {
            a.endedAt = at;
            const session = a.sessions![a.sessions!.length - 1];
            if (!session.endedAt) session.endedAt = at;
        }
        await this.persist();
        await this.flush(a);
    }
    private async begin(id: string, at: number, reason: string) {
        await this.indexNumbers();
        const previous = this.state.tests![id];
        if (this.state.attempt && !this.state.attempt.endedAt) await this.pause(this.state.attempt, at);
        if (previous) {
            previous.finishReason ||= reason === 'source-changed' ? 'source-changed' : 'superseded';
            await this.summary(previous);
        }
        const root = await this.plugin.rem.findOne(id);
        const kb = await this.plugin.kb.getCurrentKnowledgeBaseData();
        if (!root || !kb) throw Error('Test document or knowledge base is unavailable');
        const questions = await this.questions(id);
        const number = questions.some(q => q.enabled) ? (this.state.numbers![id] || 0) + 1 : null;
        const a: Attempt = { id: `${at}-${Math.random().toString(36).slice(2, 10)}`, kbId: kb._id, documentId: id, title: await this.plain(root.text), startedAt: at, questions, presentations: {}, reviews: [], sequence: 0, attemptNumber: number, previousAttemptId: previous?.id || this.historyHeads[id]?.id || null, startReason: reason, resumeCount: 0, sessions: [{startedAt: at}], numberingBasis: number === null ? 'not-counted' : 'v0.4+' };
        if (number !== null) this.state.numbers![id] = number;
        this.state.attempt = a;
        await this.persist();
        return a;
    }
    private summarize(a: Attempt) {
        this.metadata(a);
        const expected = a.questions.filter(q => q.enabled).map(q => q.cardId);
        const first = new Map<string, Review>();
        for (const r of a.reviews)
            if (!first.has(r.cardId))
                first.set(r.cardId, r);
        const unreviewedCardIds = expected.filter(id => !first.has(id));
        const s = { schema: 'testlab-native-attempt-v1', id: a.id, kbId: a.kbId, documentId: a.documentId, title: a.title, startedAt: a.startedAt, endedAt: a.endedAt ?? null, status: a.finishReason || (a.endedAt && unreviewedCardIds.length === 0 && expected.length > 0) ? 'ended' : a.endedAt ? 'paused' : 'in-progress', attemptNumber: a.attemptNumber, previousAttemptId: a.previousAttemptId || null, numberingBasis: a.numberingBasis, startReason: a.startReason || 'legacy', resumeCount: a.resumeCount, sessions: a.sessions, finishReason: a.finishReason || null, coverage: !a.questions.length ? 'unavailable' : !expected.length ? 'excluded' : unreviewedCardIds.length ? 'partial' : 'complete', expectedCardIds: expected, excludedDisabledCardIds: a.questions.filter(q => !q.enabled).map(q => q.cardId), firstPassCorrect: [...first.values()].filter(r => r.outcome === 'correct').length, firstPassWrong: [...first.values()].filter(r => r.outcome === 'wrong').length, firstPassPartial: [...first.values()].filter(r => r.outcome === 'partial').length, unknown: [...first.values()].filter(r => r.outcome === 'unknown').length, reviewedDistinct: first.size, totalReviews: a.reviews.length, unreviewedCardIds, weakAreas: [...first.values()].filter(r => r.outcome === 'wrong' || r.outcome === 'partial').map(r => ({ remId: r.question.remId, prompt: r.question.prompt, topicPath: r.question.topicPath, firstOutcome: r.outcome, confidence: r.confidence })), uncertainCorrect: [...first.values()].filter(r => r.outcome === 'correct' && (r.confidence === 'unsure' || r.confidence === 'guessed')).map(r => ({ remId: r.question.remId, prompt: r.question.prompt, confidence: r.confidence })) };
        return s;
    }
    private async publish(a: Attempt) {
        if (this.state.attempt && this.state.attempt.id !== a.id) return;
        await this.plugin.storage.setSession(DASHBOARD_KEY, {
            summary: this.summarize(a), noteId: a.noteId || null,
            reviews: a.reviews.map(({noteId, applied, ...r}) => ({...r, saved: !!noteId, applied: !!applied})),
        });
    }
    private async summary(a: Attempt) {
        const text = JSON.stringify(this.summarize(a));
        const parent = await this.notes(a);
        const existing = a.summaryId && await this.plugin.rem.findOne(a.summaryId);
        if (existing)
            await existing.setText([text]);
        else
            a.summaryId = (await this.child(parent, text))._id;
        const s = this.summarize(a);
        const overview = `${a.attemptNumber ? `Attempt ${a.attemptNumber}` : a.numberingBasis === 'not-counted' ? 'No eligible cards; attempt not counted' : 'Existing legacy attempt'}; ${a.resumeCount || 0} resumes. First pass: ${s.firstPassCorrect} correct, ${s.firstPassWrong} wrong, ${s.firstPassPartial} hard, ${s.unknown} unknown. Reviewed ${s.reviewedDistinct}/${s.expectedCardIds.length}; ${s.totalReviews} total reviews including repeats. ${s.status}; ${s.coverage} coverage. ${s.unreviewedCardIds.length} unreviewed; ${s.excludedDisabledCardIds.length} previously disabled cards excluded. Confidence is explicit only; selected option is unavailable. Started ${new Date(a.startedAt).toISOString()}${a.endedAt ? '; ended ' + new Date(a.endedAt).toISOString() : ''}.`;
        const existingOverview = a.overviewId && await this.plugin.rem.findOne(a.overviewId);
        if (existingOverview) await existingOverview.setText([overview]);
        else a.overviewId = (await this.child(parent, overview))._id;
        await this.persist();
        await this.publish(a);
    }
    private async flush(a: Attempt) {
        for (const r of a.reviews) {
            if (r.applied)
                continue;
            const parent = await this.notes(a);
            if (!r.noteId) {
                const { noteId, applied, ...record } = r;
                r.noteId = (await this.child(parent, JSON.stringify(record)))._id;
                await this.persist();
            }
            await this.summary(a);
            const rem = await this.plugin.rem.findOne(r.question.remId);
            const options = rem ? await Promise.all((await rem.getChildrenRem()).map(async (c) => ({ remId: c._id, text: await this.plain(c.text) }))) : [];
            if (rem && await this.plain(rem.text) === r.question.prompt && JSON.stringify(options) === JSON.stringify(r.question.options)) {
                if (r.outcome === 'correct')
                    await rem.setEnablePractice(false);
                else if (r.outcome === 'wrong' || r.outcome === 'partial')
                    await rem.setEnablePractice(true);
            }
            r.applied = true;
            await this.persist();
        }
        await this.summary(a);
    }
    /** Restore the native card controls after a development-plugin reload mid-test. */
    async resumeCurrentQueue() {
        const card = await this.plugin.queue.getCurrentCard();
        if (!card) return;
        const url = await this.plugin.window.getURL();
        const id = url?.match(/\/flashcards\/([^/?#]+)/)?.[1];
        if (!id || !await this.marked(id) || await this.plugin.queue.inLookbackMode()) return;
        await this.handle('enter', { subQueueId: id });
        await this.handle('load', { cardId: card._id });
    }
    async handle(type: string, event: unknown, receivedAt = Date.now()): Promise<void> {
        await this.init();
        if (type === 'restore') {
            if (this.state.attempt) await this.publish(this.state.attempt);
            else await this.plugin.storage.setSession(DASHBOARD_KEY, null);
            return;
        }
        const e = (event || {}) as any;
        let a = this.state.attempt;
        if (type === 'complete' && (!a?.presentations[e.cardId] || a.presentations[e.cardId].done)) {
            const candidates = Object.values(this.state.tests!).filter(test => !test.finishReason && test.presentations[e.cardId] && !test.presentations[e.cardId].done && (!test.endedAt || receivedAt - test.endedAt <= 2000));
            if (candidates.length === 1) a = candidates[0];
        }
        if (a && a.reviews.some(r => !r.applied))
            await this.flush(a);
        if (type === 'new-attempt') {
            const id = e.documentId;
            if (typeof id !== 'string' || !await this.marked(id)) throw Error('Open a tracked test first');
            if (typeof e.requestId === 'string' && this.state.actions!.includes(e.requestId)) {
                if (a) await this.summary(a);
                return;
            }
            if (a) await this.pause(a, receivedAt);
            if (e.fullRetake) await this.reenable(id);
            a = await this.begin(id, receivedAt, e.fullRetake ? 'full-retake' : 'explicit-new-attempt');
            if (typeof e.requestId === 'string') this.state.actions = [...this.state.actions!, e.requestId].slice(-100);
            await this.persist();
            await this.summary(a);
            await this.plugin.storage.setSession(STATUS_KEY, null);
            const current = await this.plugin.queue.getCurrentCard();
            if (current && a.questions.some(q => q.cardId === current._id && q.enabled))
                await this.handle('load', {cardId: current._id}, receivedAt);
        }
        else if (type === 'enter') {
            const id = e.subQueueId;
            if (a && a.documentId !== id && !a.endedAt) await this.pause(a, receivedAt);
            if (typeof id !== 'string' || !await this.marked(id)) {
                this.state.attempt = undefined;
                await this.persist();
                await this.plugin.storage.setSession(STATUS_KEY, null);
                return;
            }
            const candidate = this.state.tests![id];
            if (candidate && !candidate.finishReason && (!candidate.endedAt || this.summarize(candidate).coverage === 'partial')) {
                const unchanged = await this.unchanged(candidate);
                if (unchanged) {
                    this.metadata(candidate);
                    this.state.attempt = candidate;
                    if (candidate.endedAt) {
                        candidate.endedAt = undefined;
                        candidate.resumeCount!++;
                        candidate.sessions!.push({startedAt: receivedAt});
                    }
                    await this.persist();
                    await this.summary(candidate);
                    return;
                }
                a = await this.begin(id, receivedAt, 'source-changed');
            } else a = await this.begin(id, receivedAt, candidate ? 'previous-completed' : 'first-attempt');
            await this.summary(a);
        }
        else if (type === 'load') {
            // Practice All emits additional id-less loads. They are not card presentations.
            if (typeof e.cardId !== 'string')
                return;
            if (!a || a.endedAt) {
                const url = await this.plugin.window.getURL();
                const id = url?.match(/\/flashcards\/([^/?#]+)/)?.[1];
                if (id && await this.marked(id)) {
                    await this.handle('enter', { subQueueId: id }, receivedAt);
                    a = this.state.attempt;
                }
            }
            if (!a || a.endedAt || !a.questions.some(q => q.cardId === e.cardId && q.enabled))
                return;
            if (await this.plugin.queue.inLookbackMode()) {
                await this.plugin.storage.setSession(STATUS_KEY, null);
                return;
            }
            const previous = a.presentations[e.cardId];
            if (previous && !previous.done) {
                await this.plugin.storage.setSession(STATUS_KEY, { cardId: e.cardId, remId: a.questions.find(q => q.cardId === e.cardId)!.remId, presentationId: previous.id, attemptId: a.id, documentId: a.documentId, title: a.title, confidence: previous.confidence });
                return;
            }
            const c = await this.plugin.card.findOne(e.cardId);
            if (!c)
                return;
            a.presentations[e.cardId] = { id: `${a.id}:${++a.sequence}`, loadedAt: receivedAt, confidence: null };
            await this.persist();
            await this.plugin.storage.setSession(STATUS_KEY, { cardId: e.cardId, remId: c.remId, presentationId: a.presentations[e.cardId].id, attemptId: a.id, documentId: a.documentId, title: a.title, confidence: null });
        }
        else if (type === 'confidence') {
            const p = a?.presentations[e.cardId];
            if (!a || !p || p.done || (e.presentationId && e.presentationId !== p.id) || !['confident', 'unsure', 'guessed'].includes(e.confidence))
                return;
            p.confidence = e.confidence;
            await this.persist();
            const status = await this.plugin.storage.getSession<any>(STATUS_KEY);
            if (status?.presentationId === p.id)
                await this.plugin.storage.setSession(STATUS_KEY, { ...status, confidence: p.confidence });
        }
        else if (type === 'complete') {
            // RemNote can defer its final completion signal until just after exit.
            if (!a || (a.endedAt && receivedAt - a.endedAt > 2000))
                return;
            const p = a.presentations[e.cardId];
            const q = a.questions.find(q => q.cardId === e.cardId && q.enabled);
            if (!q || !p || p.done)
                return;
            // Never query getCurrentCard here: native RemNote loads the NEXT card first.
            let score: number | null = null, scoreSource = 'unavailable';
            if ([0, 0.5, 1, 1.5].includes(e.score)) {
                score = e.score;
                scoreSource = 'native-event';
            }
            else if (e.score === undefined) {
                const c = await this.plugin.card.findOne(e.cardId);
                const h = c?.repetitionHistory || [];
                const fresh = h.filter(x => Number(x.date) >= p.loadedAt && Number(x.date) <= receivedAt);
                const last = fresh[fresh.length - 1];
                if (last && [0, 0.5, 1, 1.5].includes(last.score)) {
                    score = last.score;
                    scoreSource = 'native-history';
                }
            }
            const outcome = score === 1 || score === 1.5 ? 'correct' : score === 0 ? 'wrong' : score === 0.5 ? 'partial' : 'unknown';
            a.reviews.push({ schema: 'testlab-native-review-v1', id: p.id, cardId: e.cardId, question: q, at: receivedAt, score, scoreSource, outcome, confidence: p.confidence, selectedOptionIds: null, attemptNumber: a.attemptNumber ?? null, pass: a.reviews.some(r => r.cardId === e.cardId) ? 'repeat' : 'first', questionReviewNumber: a.reviews.filter(r => r.cardId === e.cardId).length + 1 });
            p.done = true;
            await this.persist();
            await this.publish(a);
            const status = await this.plugin.storage.getSession<any>(STATUS_KEY);
            if (status?.presentationId === p.id) await this.plugin.storage.setSession(STATUS_KEY, null);
            await this.flush(a);
        }
        else if (type === 'exit') {
            if (a && !a.endedAt) await this.pause(a, receivedAt);
            await this.plugin.storage.setSession(STATUS_KEY, null);
        }
        else if (type === 'retry' && a)
            await this.flush(a);
    }
}
