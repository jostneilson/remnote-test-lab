# Privacy and permissions

Test Lab records only explicitly marked native MC test documents. It reads source questions/options and parent headings, native card/review IDs and ratings, explicit confidence, timestamps, attempt sessions and coverage. The exact selected multiple-choice option is not available through the verified SDK and is saved as null. No confidence choice is null.

Pending events and unfinished-attempt state are kept in RemNote plugin local storage, scoped to the current knowledge base. The sidebar uses a session-storage cache. Agent-readable snapshots, reviews and summaries are ordinary notes under Test Lab — Native Attempts; RemNote handles their normal account sync.

Application code does not call external AI APIs, send notes to a third-party service, collect analytics, advertise, or charge for a service. Plugin loading/dependency execution and RemNote's own account/sync infrastructure remain subject to RemNote's policies. A connected agent accesses these ordinary notes only through the access you give it.

Required scopes:

- `All / ReadCreateModify`: read designated source tests, write result notes and toggle their MC practice flags. The SDK needs a knowledge-base-wide scope for these document-specific operations; application logic restricts tracking to direct-marker documents.
- `KnowledgeBaseInfo / Read`: scope the inbox and state to the current knowledge base.

No delete permission, deletion path, native-code request, third-party credentials or external paid API is used. The plugin does not erase attempts or source notes. Clearing plugin storage while reviews are unsaved can lose pending local events; retry saving first. Ordinary saved result notes remain normal user-managed RemNote notes.

Practice enablement belongs to the source Rem and can affect its appearances elsewhere. Use dedicated test documents. Use one active device/installation per test: simultaneous writers and automatic cross-device unfinished resume are not supported guarantees.
