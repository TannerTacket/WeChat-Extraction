# ISSUE-02.5 Build and Package Gate

## Context

Stage A regression checks found build gate blockers:

1. Missing packaging scripts.
2. `npm start` can be broken by host `ELECTRON_RUN_AS_NODE`.
3. No explicit packaging output gate for `win-unpacked` layout.

This issue only fixes build/start/package gates. It does not add any business flow.

## Goal

Provide a minimal, repeatable build gate without changing resource diagnostics behavior:

1. `npm test` passes.
2. `npm start` launches the Electron dev window.
3. `npm run pack` or `npm run dist` generates `release/win-unpacked/*.exe`.
4. Packaged output includes `release/win-unpacked/resources/resources/`.
5. Runtime DLL strategy stays aligned with README:
   - Resource tree path remains `resources/resources/runtime/win32/`.
   - `win.extraFiles` copies runtime DLLs from `resources/runtime/win32` to app root when DLLs exist.

## Scope

Allowed:

1. `package.json` scripts/devDependencies/build config.
2. Build verification scripts under `scripts/`.
3. Packaging resource skeleton under `resources/`.
4. Build-gate tests under `test/`.

Not allowed:

1. Any `dbpath/key/wcdb/export` business implementation.
2. Any change to resource diagnostics semantics (still existence-only check, no DLL loading).
3. Adding `retry-sync`, HTTP, cloud sync, annual report, or moments/social entry points.

## Acceptance

1. `npm test` passes.
2. `npm start` launches window.
3. `npm run pack` or `npm run dist` creates `release/win-unpacked/*.exe`.
4. `release/win-unpacked/resources/resources/` exists.
5. UI is still a single-page wizard.
6. Resource self-check still checks file existence only.
7. No effective `retry-sync` entry exists in code.
