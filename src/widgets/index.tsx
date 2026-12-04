import { AppEvents, declareIndexPlugin, ReactRNPlugin, WidgetLocation } from '@remnote/plugin-sdk';
import { NativeHost } from '../native/host';
let host: NativeHost | undefined;
const listeners: {
    event: string;
    callback: (event: any) => void;
}[] = [];
async function onActivate(plugin: ReactRNPlugin) {
    // Remove the old standalone UI registration when upgrading from 0.1.x.
    await plugin.app.unregisterWidget('test_lab_launcher', WidgetLocation.RightSidebar).catch(() => {});
    await plugin.app.unregisterWidget('test_lab', WidgetLocation.Popup).catch(() => {});
    const currentHost = new NativeHost(plugin);
    host = currentHost;
    const ready = currentHost.start().catch(async err => {
        await plugin.storage.setSession('testlab-native-error', err instanceof Error ? err.message : String(err));
        await plugin.app.toast('Test Lab needs attention. Check Current test for the saving error.');
    });
    const listen = (event: string, type: string) => { const callback = async (value: any) => { const at = Date.now(); await ready; await currentHost.capture(type, value, at).catch(async () => { await plugin.app.toast('Test Lab could not queue a review. Keep RemNote open and retry saving.'); }); }; plugin.event.addListener(event, undefined, callback); listeners.push({ event, callback }); };
    listen(AppEvents.QueueEnter, 'enter');
    listen(AppEvents.QueueLoadCard, 'load');
    listen(AppEvents.QueueCompleteCard, 'complete');
    listen(AppEvents.QueueExit, 'exit');
    const confidence = async (event: any) => {
        // Native RemNote wraps broadcasts; SDK doubles sometimes deliver the message directly.
        const message = event && typeof event === 'object' && 'message' in event ? event.message : event;
        if (!message || !['testlab-native-confidence', 'testlab-native-retry', 'testlab-native-new-attempt'].includes(message.type)) return;
        try {
            await ready;
            if (message.type === 'testlab-native-confidence') await currentHost.capture('confidence', message);
            if (message.type === 'testlab-native-new-attempt') await currentHost.capture('new-attempt', message);
            await currentHost.drain();
        } catch (err) {
            await plugin.storage.setSession('testlab-native-error', err instanceof Error ? err.message : String(err));
        }
    };
    plugin.event.addListener(AppEvents.MessageBroadcast, undefined, confidence);
    listeners.push({ event: AppEvents.MessageBroadcast, callback: confidence });
    await plugin.app.registerWidget('native_sidebar', WidgetLocation.RightSidebar, { widgetTabTitle: 'Current test', widgetTabIcon: '📝' });
    await plugin.app.registerWidget('native_document', WidgetLocation.DocumentBelowToolbar, { dimensions: { height: 'auto', width: '100%' } });
    await plugin.app.registerWidget('native_confidence', WidgetLocation.FlashcardUnder, { dimensions: { height: 'auto', width: '100%' } });
    const documentAction = (action: (id: string) => Promise<void>) => async () => { try {
        await ready;
        const id = await plugin.window.getOpenPaneRemId(undefined);
        if (!id)
            throw Error('Open the test document first');
        await action(id);
    }
    catch (err) {
        await plugin.app.toast(err instanceof Error ? err.message : String(err));
    } };
    await plugin.app.registerCommand({ id: 'track-native-test', name: 'Test Lab: track this document', action: documentAction(async (id) => { await host!.tracker.mark(id); await plugin.app.toast('Tracking enabled. Use the document’s normal Practice all/from beginning.'); }) });
    await plugin.app.registerCommand({ id: 'reenable-native-test', name: 'Test Lab: re-enable this full test', action: documentAction(async (id) => { await host!.capture('new-attempt', {documentId: id, fullRetake: true, requestId: `${Date.now()}-${Math.random().toString(36).slice(2)}`}); await host!.drain(); await plugin.app.toast('Full retake prepared. Use Practice all/from beginning again. Earlier results are preserved.'); }) });
    await plugin.app.registerCommand({ id: 'new-native-attempt', name: 'Test Lab: start a new attempt', action: documentAction(async id => { await host!.capture('new-attempt', {documentId: id, requestId: `${Date.now()}-${Math.random().toString(36).slice(2)}`}); await host!.drain(); await plugin.app.toast('New attempt started. Use native Practice all as usual.'); }) });
    await plugin.app.registerCommand({ id: 'retry-native-saving', name: 'Test Lab: retry saving', action: async () => { await host?.drain().catch(() => { }); } });
    await plugin.app.registerCommand({ id: 'native-attempt-history', name: 'Test Lab: open attempt history', action: async () => { if (host)
            await plugin.window.openRem(await host.tracker.history()); } });
    await ready;
}
async function onDeactivate(plugin: ReactRNPlugin) { for (const { event, callback } of listeners)
    plugin.event.removeListener(event, undefined, callback); listeners.length = 0; await host?.stop(); host = undefined; }
declareIndexPlugin(onActivate, onDeactivate);
