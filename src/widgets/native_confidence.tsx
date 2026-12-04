import { useEffect, useState } from 'react';
import { renderWidget, usePlugin, useSessionStorageState, WidgetLocation } from '@remnote/plugin-sdk';
import { ConfidenceControls } from '../components/ConfidenceControls';
import { STATUS_KEY } from '../native/tracker';
function Confidence() {
    const plugin = usePlugin();
    const [status] = useSessionStorageState<any>(STATUS_KEY, null);
    const [cardId, setCardId] = useState('');
    useEffect(() => {
        let alive = true;
        plugin.widget.getWidgetContext<WidgetLocation.FlashcardUnder>().then(ctx => {
            if (alive) setCardId(ctx.cardId || (ctx.remId === status?.remId ? status.cardId : ''));
        }).catch(() => { if (alive) setCardId(''); });
        return () => { alive = false; };
    }, [plugin, status?.cardId, status?.presentationId]);
    return <div style={{ padding: '0 10px' }}><ConfidenceControls cardId={cardId} /></div>;
}
renderWidget(Confidence);
