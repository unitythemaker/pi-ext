## Review: contrib-gate remote config changes (`feat/issue-29`)

### Correct ✅

1. **Config loading (`config.ts:77-92`)** — `remote.name`, `remote.type`, `remote.url`, `remote.token` are all loaded from `.contribrc.yml` and fall back to `REMOTE_DEFAULTS`. The type validator accepts only `"gitea" | "github" | "auto"`, rejecting arbitrary strings. An empty string for `remote.name` is properly falsy, preventing accidental use of an empty remote name downstream.

2. **Default behavior preserved** — When `.contribrc.yml` is absent or has no `remote.*` keys, `DEFAULT_CONFIG` produces `remote: { name: "", type: "auto", url: "", token: "" }`. Every code path that checks `config?.remote.name` treats an empty string as falsy, falling through to the original auto-detection logic (`["origin", "gitea"]` or the old `git log` chain). The `auto` type tries both gh CLI and Gitea API as before. No regression for existing users.

3. **Remote type gating (`helpers.ts:145-148`, `helpers.ts:159-161`, `helpers.ts:257-263`)** —
   - `checkBranchPRState`: `remoteType !== "gitea"` → gh CLI runs; `remoteType !== "github"` → Gitea API runs. For `"auto"`, both are attempted. ✓
   - `createPR`: platform detection branches on `isGitea`/`isGithub` computed from `remoteType` OR auto-detection from the remote URL. ✓
   - A user who sets `type: gitea` will never accidentally trigger `gh` CLI, and vice versa. ✓

4. **Token priority (`helpers.ts:386-388`, `helpers.ts:271-273`)** — Both `resolveGitea` and the Gitea branch of `createPR` use: URL-embedded credential (`:/user:token@`) → `config.remote.token` → empty. Consistent across all code paths. ✓

5. **Token security (`helpers.ts:356-359`)** — `giteaApi` error messages are sanitized. Instead of `text || \`HTTP ${res.status}\`` (which could leak tokens from error response bodies), it now emits only `Gitea API error: HTTP ${status} ${method} ${path}`. Network error messages are also prefixed with `Gitea API network error:` for clarity. No caller depends on the old verbose error text. ✓

6. **`giteaApi` returns `statusCode`** — Added to the return type (`helpers.ts:351`), making error handling more structured for callers that need HTTP status codes. Backward-compatible: existing callers ignore the extra field. ✓

7. **`hasUnpushed` remote awareness (`helpers.ts:82-90`)** — When `config.remote.name` is set, it checks that specific remote instead of the old `origin/... || gitea/...` chain. When unset (default), behavior is identical. ✓

8. **`remoteBranchExists` prefers configured remote (`helpers.ts:130-131`)** — If `config.remote.name` is set, only that remote is tried. Otherwise, both `["origin", "gitea"]` are tried in order. ✓

9. **`submit.ts` remote selection (`submit.ts:101-102`)** — `params.remote || config.remote.name || ""` gives explicit tool parameter priority, then config, then auto-detect. Sensible layering. ✓

10. **`start_work.ts` pull command (`start_work.ts:152-157, 231-236`)** — When `config.remote.name` is set, `git pull --ff-only <remote> dev` is used; otherwise the old `gitea dev || origin dev || true` chain. Both code paths (validation enabled / disabled) are updated consistently. The `|| true` trap ensures a missing/dev remote doesn't crash the tool. ✓

11. **`propose.ts` issue validation (`propose.ts:39-78`)** — New check: when `requireIssueValidation` is true AND the issue ID came from the branch name (not session state, i.e. `__contrib_issueId` not set), the tool validates the issue exists and is open via `resolveGitea` + `giteaApi`. If the Gitea repo cannot be resolved (`!opts.repo`), validation is silently skipped (graceful degradation). ✓

12. **`index.ts` session_start orphaned-branch check (`index.ts:62-63`)** — Passes `config` to `remoteBranchExists` and `checkBranchPRState`, so the startup warning respects the configured remote. ✓

13. **`status.ts` threads config through (`status.ts:12,15,33,44`)** — Loads config once at the top, passes it to `hasUnpushed`, `remoteBranchExists`, and `checkBranchPRState`. ✓

14. **Incidental `parseInt` fix propagated** — The `isNaN(x) ? default : x` pattern (fixing the `parseInt("0") || default` bug) was applied consistently in `contrib-gate/config.ts`, `review-gate/config.ts`, `ci-gate/config.ts`, and `project-gate/config.ts`. ✓

---

### Fixed 🔧

*No fixes applied (review-only).*

---

### Blocker 🚫

*None found. The PR is functionally correct for its scope.*

---

### Notes ⚠️

#### N1: SYNC-MARKER not honored — `resolveGitea`/`giteaApi` diverged across packages

**Files:** `contrib-gate/src/helpers.ts:5`, `review-gate/src/helpers.ts:3`, `ci-gate/src/helpers.ts:3`, `project-gate/src/helpers.ts:3`

The PR added the SYNC-MARKER comment to all four packages but only updated `contrib-gate`:

| Aspect | `contrib-gate` (this PR) | `review-gate` / `ci-gate` / `project-gate` |
|---|---|---|
| `resolveGitea` signature | `(cwd, config?)` → `{ repo, token, apiUrl }` | `(cwd)` → `{ repo, token }` (no `apiUrl`) |
| `resolveGitea` remote selection | Uses `config.remote.name` | Hardcodes `gitea \|\| origin` |
| `resolveGitea` token fallback | URL-embedded → `config.remote.token` | URL-embedded only |
| `giteaApi` base URL | `opts.apiUrl \|\| "http://127.0.0.1:3001"` | Hardcodes `http://127.0.0.1:3001` |
| `giteaApi` error sanitization | Sanitized (no response body) | Includes response body in error text |
| `giteaApi` headers | `Content-Type` only | `Content-Type` + `Accept: application/json` (review-gate) |

The SYNC-MARKER comment explicitly says: *"If changing behavior here, update all copies in: ci-gate, contrib-gate, review-gate, project-gate"*. This wasn't done. If a future PR copies `contrib-gate`'s `resolveGitea` into `review-gate` and calls it with the new signature, the caller will break. Conversely, if someone enhances `review-gate`'s `giteaApi` with the `Accept` header and doesn't propagate it back, the implementations will drift further.

**Recommendation:** Either update the other three packages or replace the SYNC-MARKER with a migration plan issue. This is not a correctness bug in this PR's scope, but a maintenance hazard.

#### N2: `hasUnpushed` silent false-negative with misconfigured remote name

**File:** `contrib-gate/src/helpers.ts:82-90`

If `config.remote.name` is set to a remote that doesn't exist in `git remote`, the command `git log <bad-remote>/<branch>..HEAD` fails with `r.ok === false`, and `hasUnpushed` returns `false`. This means unpushed commits are silently undetected, and `submit.ts` will block with *"No commits to push. Run contrib_propose() first."*

The old auto-detection chain (`origin/... || gitea/... || echo ""`) would also fail if neither remote had the branch, but that case means the branch genuinely has no upstream. A misconfigured `remote.name` is a different failure mode — user error, but the error is silent.

**Recommendation:** Consider checking whether the configured remote actually exists (`git remote get-url <name>` and checking `ok`) before using it, and falling back to auto-detection with a warning if it doesn't.

#### N3: `giteaApi` missing `Accept: application/json` header

**File:** `contrib-gate/src/helpers.ts:343`

The `contrib-gate` version of `giteaApi` sets only `Content-Type: application/json` in headers. The `review-gate` version also sets `Accept: application/json`. Without the `Accept` header, some Gitea instances or reverse proxies might return HTML error pages instead of JSON, making error parsing harder. This is a minor divergence — the `review-gate` version is more robust.

**Recommendation:** Add `Accept: application/json` to `contrib-gate`'s `giteaApi` for consistency with `review-gate`.

#### N4: New `parseInt` semantics — zero values now honored

**Files:** `contrib-gate/src/config.ts:33-34,38-39,89,96,101`

Old: `parseInt(val) || DEFAULT` — a value of `0` would become the default.
New: `isNaN(parsed) ? DEFAULT : parsed` — a value of `0` is honored as `0`.

For `maxLinesPerCommit: 0`, this now blocks all commits (was treated as 150). For `maxLensErrors: 0`, this now blocks on any LSP error (was treated as 0 anyway since `0 || 0` is `0`). For `maxFilesChanged: 0` or `maxLinesAdded: 0`, this now blocks any change. These are technically breaking for users who had `0` in their config file expecting the default. Low risk in practice (nobody sets these to `0` intending "use default"), but worth documenting.

#### N5: `remote.type` validation in `loadConfig` uses a compound ternary

**File:** `contrib-gate/src/config.ts:85-89`

```typescript
type: (remoteType === "gitea" ||
remoteType === "github" ||
remoteType === "auto"
    ? remoteType
    : REMOTE_DEFAULTS.type) as "gitea" | "github" | "auto",
```

Operator precedence: `||` binds looser than `?:`. The expression evaluates as `(remoteType === "gitea" || remoteType === "github" || (remoteType === "auto" ? remoteType : REMOTE_DEFAULTS.type))`. This means arbitrary strings are still caught (they'd fail all three `===` checks and get the default), but the logic is hard to read. A more explicit pattern (like `["gitea","github","auto"].includes(remoteType) ? remoteType : REMOTE_DEFAULTS.type`) would be clearer and equally safe.

---

### Summary

The remote config feature is **correctly implemented** for `contrib-gate`. Default behavior is preserved, type gating works, token priority is consistent, and the config is threaded through all relevant call sites. The issues flagged are maintenance concerns (SYNC-MARKER not honored, missing `Accept` header, code readability) and one silent-failure edge case (misconfigured remote name in `hasUnpushed`). No blockers.
