# Prepare and submit a release

The owner uploads to RemNote. Nothing in these scripts submits a plugin or grants marketplace approval.

## Source and package

1. Keep package.json, package-lock.json and public/manifest.json versions aligned. Keep plugin ID `test_lab_jn` when updating; changing it creates a different plugin.
2. Run `npm ci`, `npm test`, `npm run check-types`, `npm run validate:manifest`, `npm run build`, `npm run validate`, `npm run package` in a Git working directory.
3. Inspect `release/Test-Lab-0.4.0.zip`: root manifest/version, index HTML, logo, README and all index/document/confidence/sidebar native/sandbox bundles; no old custom test-player bundles. Keep the exact ZIP unchanged after recording SHA256.
4. Ensure the public GitHub source commit matches the built source, contains the current README/privacy/changelog, and excludes private handoffs, local caches, actual course content and user history. CI uploads its ZIP as an Actions artifact.
5. Complete and record the native checks in LIVE-SMOKE-TEST.md for the final candidate. Automated success alone is not native acceptance.

## Manifest and submission

The public submission candidate sets `unlisted: false`. For personal/unlisted distribution, change that flag deliberately and rebuild; do not accidentally upload an old unlisted ZIP when public listing is intended. Native code is not requested; permissions have no delete level. repoUrl, supportUrl and changelogUrl point to the public repository.

In RemNote Settings → Plugins → Build, use Upload plugin or the existing plugin's update action. Keep the same ID; avoid uninstall/storage deletion because pending local records could be lost. The package works without a local dev server once installed. RemNote reviews JavaScript plugins; source publication and upload do not mean approval.

Suggested listing description:

> Track native MC tests with confidence buttons, a live score sidebar, reliable resume/retake history and agent-readable RemNote notes.

Use screenshots from the synthetic example, not private course/account content. Show native practice with the confidence buttons and Current test sidebar. Disclose rating-based correctness, unknown selected options, one-device resume limitation and the scope of actual platform testing.

Official references checked December 4, 2026:

- https://plugins.remnote.com/advanced/submitting_plugins
- https://plugins.remnote.com/advanced/manifest
- https://plugins.remnote.com/advanced/unlisted_plugins
