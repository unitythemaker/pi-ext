# Review: contrib-gate remote config — Testing Coverage & Quality

**Date:** 2026-05-18
**Test file:** `contrib-gate/src/__tests__/contrib-gate.test.ts`
**Test run:** 1 file, 51 tests, all passing ✓
**Changed tools:** `propose.ts`, `start_work.ts`, `status.ts`, `submit.ts`
**Changed helpers:** `helpers.ts` (`resolveGitea`, `giteaApi`, `hasUnpushed`, `remoteBranchExists`, `checkBranchPRState`, `createPR`)
**Changed config:** `config.ts`, `types.ts` (new `RemoteConfig` section)

---

## Correct: What is already good

- **All 51 tests pass.** Existing config tests (branches, commits, quality) are unaffected by the new `remote` field. Older `.contribrc.yml` files without `remote` keys work correctly via `REMOTE_DEFAULTS`.
- **Config parsing for remote keys is well-tested.** Defaults, parsing, invalid enum fallback, and `REMOTE_DEFAULTS` integrity are all covered (`contrib-gate.test.ts:91–128`).
- **Token leak prevention test is strong.** `giteaApi` test (`line 361`) verifies the token string never appears in error messages — critical security test.
- **Backward compatibility for `resolveGitea` without config** is verified (`line 330`).
- **Config URL override for `resolveGitea`** is tested with a clear assertion (`line 353`).
- Test organization follows a clear section structure (Config → Validation → Helpers → Remote).

---

## Fixed

*(No fixes applied — review-only.)*

---

## Blocker: None

No test failures or broken behavior. The gaps below are coverage gaps, not correctness bugs.

---

## Note — Coverage Gaps & Recommendations

### 1. `checkBranchPRState` — completely untested (CRITICAL)

The most complex new function in this PR is `checkBranchPRState` in `helpers.ts`. It is called from **three** changed tool files (`start_work.ts`, `status.ts`, `submit.ts`) and has zero dedicated tests. Its behavior branches on:

- `remote.type` = `"gitea"` → skips `gh` CLI entirely
- `remote.type` = `"github"` → skips Gitea API entirely
- `remote.type` = `"auto"` → tries `gh` CLI first, then falls through to Gitea API
- PR found via `gh` CLI (parses JSON, normalizes state)
- PR found via Gitea API (parses PR array, normalizes `merged`/`open`/`closed`)
- No PR found on either platform → returns `null`
- Config-aware `resolveGitea(ctx.cwd, config)` call inside

**Recommendation:** Add at minimum these tests:

```ts
describe("checkBranchPRState with remote config", () => {
  it("returns null when no PR found for branch", async () => { ... });
  it("skips gh CLI when remote.type is gitea", async () => { ... });
  it("skips Gitea API when remote.type is github", async () => { ... });
  it("returns PR state via Gitea API when type is gitea or auto", async () => { ... });
  it("normalizes Gitea PR states (open/merged/closed)", async () => { ... });
});
```

These tests will likely need to mock `fetch` (for Gitea API) and `exec` (for `gh` CLI).

### 2. Tool files have zero coverage for their new config-aware behavior

Every changed tool file now passes `config` to helpers, but none of this is tested:

| Tool file | New behavior | Risk |
|-----------|-------------|------|
| `propose.ts` | `resolveGitea(ctx.cwd, config)` + `giteaApi` for issue validation | High — blocks commits if broken |
| `start_work.ts` | Config-aware `resolveGitea`, `remoteBranchExists`, `checkBranchPRState`, pull remote | High — blocks work start |
| `status.ts` | `loadConfig`, config-aware `hasUnpushed`, `remoteBranchExists`, `checkBranchPRState` | Medium — display only |
| `submit.ts` | Config-aware `hasUnpushed`, `remoteBranchExists`, `checkBranchPRState`, `createPR`, `config.remote.name` priority | High — blocks PR creation |

**Recommendation:** At a minimum, test the `propose.ts` issue-validation path and `submit.ts` remote-name-detection path, since those have the highest blast radius. These are integration-level tests that would need a mock Gitea API or a controlled git environment.

### 3. `resolveGitea` — SSH + config token scenario is untested

The comment in `helpers.ts` explicitly documents:

> Token priority: URL-embedded > config.remote.token (for SSH remotes)

The existing test at `line 342` runs against the *real working directory* and only checks `result.token.length > 0`. This is an environment-dependent test:

- If the current repo has URL-embedded credentials, the test passes for the wrong reason (URL token, not config token).
- It never verifies the token **value** matches the config token.

**Recommendation:** Create a controlled temp directory with a mock git remote (SSH URL with no embedded token) and verify the config token is used:

```ts
it("uses config token with SSH remotes (no URL-embedded token)", () => {
  const tmp = fs.mkdtempSync(...);
  exec("git init && git remote add gitea git@gitea.example.com:user/repo.git", tmp);
  const config = { ...DEFAULT_CONFIG, remote: { ...DEFAULT_CONFIG.remote, token: "ssh-token-123" } };
  const result = resolveGitea(tmp, config);
  expect(result.token).toBe("ssh-token-123");
});
```

Also add a test for URL-embedded token priority:

```ts
it("prefers URL-embedded token over config token", () => {
  // remote URL like https://user:url-token@gitea.example.com/user/repo.git
  // config.remote.token = "config-token"
  // expect(result.token).toBe("url-token");
});
```

### 4. `hasUnpushed` and `remoteBranchExists` — structure-only assertions

Both test groups only assert `typeof result === "boolean"` or `result.toHaveProperty("exists")`. They never verify **correctness**:

- `hasUnpushed` with config: if the function always returns `true` (bug), the test still passes.
- `remoteBranchExists` with config: if the function always returns `{ exists: false, remoteName: "gitea" }`, the test still passes.

**Recommendation:** Create temp repos with known states:

```ts
describe("hasUnpushed — correctness", () => {
  it("returns false when everything is pushed", () => {
    // git init, commit, add remote, push → expect false
  });
  it("returns true when local has unpushed commits", () => {
    // git init, commit, add remote, then commit again without pushing → expect true
  });
});
```

```ts
describe("remoteBranchExists — correctness", () => {
  it("returns exists:true when branch is on remote", () => {
    // create branch, push → expect exists:true
  });
  it("returns exists:false when branch is not on remote", () => {
    // create branch, don't push → expect exists:false
  });
});
```

### 5. `giteaApi` — only error paths tested

The token-leak test (`line 361`) is excellent but it only hits the error path. No test covers:

- Successful API response (`ok: true`, `data` parsed as JSON)
- Non-JSON response body (plain text)
- Network error (`fetch` throws — the `catch` block)
- Custom `apiUrl` from opts (not default)
- No token → Authorization header absent (not easily testable from outside, but worth noting)

**Recommendation:** Mock `fetch` to test success and network-error paths:

```ts
it("returns parsed data on successful response", async () => { ... });
it("returns text data when response is not JSON", async () => { ... });
it("returns network error when fetch throws", async () => { ... });
```

### 6. `createPR` — config-aware behavior untested

`createPR`'s signature changed to accept `config?: ContribConfig`. The function uses:
- `config.remote.type` to gate Gitea vs GitHub detection
- `config.remote.url` as Gitea API base
- `config.remote.token` as fallback token
- SSH remote + config token path

None of this is unit-tested. The function also has an `"Unsupported remote"` error path.

**Recommendation:** Unit-test the platform detection with mocked `exec` (for `git remote get-url`) and mocked `fetch`:

```ts
it("detects Gitea from remote.type config even when URL is not gitea", async () => { ... });
it("detects GitHub from remote.type config", async () => { ... });
it("uses config token for Gitea API", async () => { ... });
it("returns error for unsupported remote", async () => { ... });
```

### 7. `config.requireIssueValidation` path in `propose.ts`

The new issue-validation block in `propose.ts` (added in the diff) is completely untested. It:
- Calls `resolveGitea(ctx.cwd, config)`
- Calls `giteaApi` to check issue existence
- Returns an error if issue doesn't exist or is closed
- Is gated by `config.requireIssueValidation && !globalThis.__contrib_issueId`

This is the most user-visible new behavior and has zero test coverage.

### 8. `remote.type` enum validation — false positive risk

The test at `line 116` checks that `remote.type: invalid-type` falls back to `"auto"`. This is correct. However, the test doesn't cover the boundary cases:

- `remote.type: ""` (empty string) → should be `"auto"` (currently works because `"" || REMOTE_DEFAULTS.type` evaluates to `REMOTE_DEFAULTS.type`, but then the ternary `remoteType === "gitea" || remoteType === "github" || remoteType === "auto" ? remoteType : REMOTE_DEFAULTS.type` correctly catches it)
- `remote.type: "GITEA"` (uppercase) → should be `"auto"` (correctly handled by the ternary)

These are edge cases the implementation handles correctly, but they're untested.

---

## Summary

| Area | Status | Action |
|------|--------|--------|
| Config parsing (remote keys) | ✅ Good | — |
| Backward compat | ✅ Good | — |
| Token leak prevention | ✅ Good | — |
| `checkBranchPRState` | ❌ Untested | **Add tests** — highest priority |
| `createPR` with config | ❌ Untested | **Add tests** |
| `propose.ts` issue validation | ❌ Untested | **Add tests** |
| `resolveGitea` SSH + token | ⚠️ Fragile | Fix test to use controlled env |
| `hasUnpushed` correctness | ⚠️ Structure-only | Add truth-value assertions |
| `remoteBranchExists` correctness | ⚠️ Structure-only | Add truth-value assertions |
| `giteaApi` success/network paths | ⚠️ Error-only | Add mock-based tests |
| Tool-level integration | ❌ Untested | Add integration tests |

**Bottom line:** The unit tests for the new config parsing are solid, and the token-leak test is excellent. However, the more complex behavioral functions (`checkBranchPRState`, `createPR`) and all tool-level integration of the remote config are entirely untested. Several existing helper tests use structure-only assertions that would pass even if the function logic is completely broken. The highest-priority gaps are `checkBranchPRState` (used by 3 tools, 0 tests) and the `propose.ts` issue validation path (most user-visible new behavior).
