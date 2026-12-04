# Changes

## 0.1.1 — launch controls and development isolation

- Register the dedicated test pane before commands can open it.
- Replace the hidden SDK sidebar-button API with a registered right-sidebar launcher with a title and icon.
- Serve the launcher through the sandbox entry allowlist and include both launcher bundles in package checks.
- Move the development server to port 8088 to avoid serving Test Lab under an existing Agent Bridge development entry on port 8080.
- Add the `KnowledgeBaseInfo / Read` permission used by attempt scoping and reduce note access to `ReadCreateModify`; deletion access is not needed.
- Add activation regressions: the command must open a registered pane, and activation must expose a named right-sidebar tab.

Verification: 36 automated checks pass, TypeScript and official manifest validation pass, and the production candidate packages successfully. New activation regressions were observed failing before the pane/tab fix and passing afterward. Live verification of 0.1.1 has not yet been completed. No marketplace submission has been made.
