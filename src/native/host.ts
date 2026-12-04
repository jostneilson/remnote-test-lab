import type { RNPlugin } from '@remnote/plugin-sdk';
import { NativeTracker } from './tracker';
type Signal = {
    type: string;
    event: unknown;
    at: number;
};
/** One writer. Capture to a durable inbox before doing slower note/API writes. */
export class NativeHost {
    readonly tracker: NativeTracker;
    private key = '';
    private kbId = '';
    private signals: Signal[] = [];
    private journal: Promise<void> = Promise.resolve();
    private running?: Promise<void>;
    private stopped = false;
    constructor(readonly plugin: RNPlugin) {
        this.tracker = new NativeTracker(plugin);
    }
    async start() {
        const kb = await this.plugin.kb.getCurrentKnowledgeBaseData();
        if (!kb)
            throw Error('No active knowledge base');
        this.kbId = kb._id;
        this.key = 'testlab-native-inbox-v1:' + kb._id;
        this.signals = await this.plugin.storage.getLocal(this.key) || [];
        await this.plugin.storage.setSession('testlab-native-status', null);
        await this.tracker.handle('restore', {});
        await this.drain();
        await this.tracker.resumeCurrentQueue();
    }
    private async assertKB() {
        const kb = await this.plugin.kb.getCurrentKnowledgeBaseData();
        if (!this.key || kb?._id !== this.kbId)
            throw Error('Knowledge base changed. Reload Test Lab to resume safely.');
    }
    private edit(action: () => void | Promise<void>) {
        const task = this.journal.then(async () => {
            await action();
            await this.plugin.storage.setLocal(this.key, this.signals);
        });
        this.journal = task.catch(() => { });
        return task;
    }
    async capture(type: string, event: unknown, at = Date.now()) {
        if (this.stopped)
            return;
        await this.edit(async () => {
            await this.assertKB();
            this.signals.push({ type, event, at });
        });
        void this.drain().catch(() => { });
    }
    async drain(): Promise<void> {
        if (this.running)
            return this.running;
        let failed = false;
        this.running = (async () => {
            try {
                await this.journal;
                while (!this.stopped && this.signals.length) {
                    await this.assertKB();
                    const s = this.signals[0];
                    await this.tracker.handle(s.type, s.event, s.at);
                    await this.edit(() => {
                        this.signals.shift();
                    });
                }
                await this.plugin.storage.setSession('testlab-native-error', null);
            }
            catch (err) {
                failed = true;
                const message = err instanceof Error ? err.message : String(err);
                await this.plugin.storage.setSession('testlab-native-error', message);
                await this.plugin.app.toast('Test Lab could not save a review. It is queued for retry; use Test Lab: retry saving.');
                throw err;
            }
            finally {
                this.running = undefined;
                // A signal can arrive while the final status write is awaiting the bridge.
                if (!failed && !this.stopped && this.signals.length)
                    void this.drain().catch(() => { });
            }
        })();
        return this.running;
    }
    async stop() {
        this.stopped = true;
        await this.journal;
        await this.running?.catch(() => { });
    }
}
