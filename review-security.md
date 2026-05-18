Now I have all the evidence I need. Let me compile the full review.

---

## Review

### Security

#### 🔴 **Blocker: `createPR` leaks git remote URL (potentially containing token) in error message**

**Location**: `contrib-gate/src/helpers.ts`, line ~302 (in the Gitea branch of `createPR`)

```ts
if (!match)
    return { ok: false, error: `Cannot parse Gitea repo from: ${url}` };
```

`url` comes from `git remote get-url ${remoteName}` (line 288). If the user configured their remote with embedded credentials — e.g., `http://user:abc123token@gitea.example.com/repo.git` — the full token is dumped into the error message returned to the agent/user. This is a direct token leak.

**Fix needed**: Sanitize the URL before inclusion in the error message, or switch to a generic message like `Cannot parse Gitea repo from remote` without the URL.

---

#### 🟡 **Note: `createPR` also returns raw response body in error messages**

**Location**: `contrib-gate/src/helpers.ts`, line ~328

```ts
if (!res.ok) return { ok: false, error: text || `HTTP ${res.status}` };
```

The raw HTTP response body (`text`) is returned verbatim. While Gitea error responses shouldn't contain tokens, they can contain server internals (stack traces, SQL errors, etc.) that shouldn't leak. The `giteaApi` function (line 424) correctly replaced this pattern with `Gitea API error: HTTP ${statusCode} ${method} ${path}` — but `createPR` was not updated with the same treatment.

**Note**: This is the same issue `giteaApi` already fixed, just missed in `createPR`'s Gitea fetch path.

---

#### ✅ **Correct: `giteaApi` error path is properly sanitized**

**Location**: `contrib-gate/src/helpers.ts`, line 424

```ts
return { ok: false, data: null, statusCode, error: `Gitea API error: HTTP ${statusCode} ${method} ${path}` };
```

The old code returned `text || \`HTTP ${statusCode}\`` which leaked the full response body. The new code returns only the HTTP method and API path — neither can contain token data. This is the correct tradeoff: the path is enough to identify which API call failed for debugging, and the response body is never needed for error diagnosis (status code + path are sufficient to look up server logs).

---

#### ✅ **Correct: Token never appears in logs, stdout, or stderr**

The token flows through four paths, all safe:
1. **`resolveGitea` return value** — used only to set `Authorization` header, never logged/serialized.
2. **`createPR` fetch headers** — `fetchHeaders` is a local object, dies at function exit.
3. **`checkBranchPRState` fetch headers** — same pattern, local object.
4. **`giteaApi` headers** — same pattern, local object.

No `console.log`, no `ctx.ui.notify`, no error message includes the token. The `exec()` helper only runs git commands with repo-local args (never contains token).

---

#### ✅ **Correct: Config serialization is safe**

`ContribConfig` objects are created locally in each tool handler (`loadConfig(ctx.cwd)`), passed by reference through function parameters, and never `JSON.stringify`'d or logged. The only place config is serialized is the YAML file on disk, which is the intended local storage mechanism. The README documents the security implications clearly.

---

### Simplicity

#### ✅ **Correct: Config threading is clean and consistent**

All functions accept `config?: ContribConfig` as an optional last (or near-last) parameter. Every caller does `const config = loadConfig(ctx.cwd)` once at the top of the tool handler, then passes it through. No global/singleton state — this is testable, explicit, and avoids the pitfalls of module-level variables.

Five functions updated with the optional config parameter:
- `hasUnpushed(cwd, config?)`
- `remoteBranchExists(cwd, branch?, config?)`
- `checkBranchPRState(cwd, branch?, config?)`
- `resolveGitea(cwd, config?)`
- `createPR(..., config?)`

All are backward-compatible (config is optional, defaults are sensible).

---

#### 🟡 **Note: Minor code duplication between `createPR` and `resolveGitea`**

Both functions independently parse the git remote URL to extract owner/repo name and embedded credentials. `createPR` (line ~298-311) duplicates logic from `resolveGitea` (line ~379-389). This is intentional because `createPR` uses the caller-specified remote name while `resolveGitea` auto-detects — but the URL-parsing regex and credential-extraction logic are identical. If the regex ever needs updating, both places must be touched. Not a blocker, just a maintenance note.

---

### Maintainability

#### 🟡 **Note: SYNC-MARKER divergence is acknowledged but significant**

The four packages have diverged:

| Aspect | ci-gate | review-gate | project-gate | **contrib-gate (new)** |
|---|---|---|---|---|
| `resolveGitea` return | `{repo, token}` | `{repo, token}` | `{repo, token}` | `{repo, token, apiUrl}` ✅ |
| `resolveGitea` token fallback | `process.env.GITEA_TOKEN` | `""` | `""` | `config.remote.token` ✅ |
| `giteaApi` error msg | `text \|\| HTTP ${code}` ❌ | `text \|\| HTTP ${code}` ❌ | `text` (with parsing) ❌ | `HTTP ${code} ${method} ${path}` ✅ |
| `giteaApi` apiUrl | hardcoded localhost | hardcoded localhost | hardcoded localhost | configurable ✅ |
| `giteaApi` `_cwd` param | yes (unused) | yes (unused) | yes (unused) | removed ✅ |

The other three packages still return raw Gitea response text in errors — the same security issue that contrib-gate just fixed. They also hardcode `http://127.0.0.1:3001`. The SYNC-MARKER comment correctly documents this, but the security improvements should propagate to all four packages.

---

#### ✅ **Correct: Backward compatibility is preserved**

All function signature changes are additive:
- `resolveGitea` adds `apiUrl` to the return type (existing destructuring of `repo`/`token` still works).
- `giteaApi` removes the unused `_cwd` parameter — but all contrib-gate callers (propose.ts, start_work.ts) were already not passing it. The other packages have their own copies of `giteaApi` with `_cwd`, so they are unaffected.
- All new `config?` parameters are optional with sensible defaults.

#### ✅ **Correct: README documentation is clear and accurate**

The README documents all four remote config keys with defaults, explains the SSH vs HTTP token behavior, includes a security warning about token not appearing in logs, and shows an SSH setup example. Quality gate table is complete. Workflow example is correct.

---

### Test coverage

#### ✅ **Correct: Tests cover the new functionality**

From the test diff, new tests added:
- Default remote config when no keys present
- Parsing all four remote config keys (`name`, `type`, `url`, `token`)
- Type enum validation (invalid type → falls back to `"auto"`)
- `REMOTE_DEFAULTS` matches `DEFAULT_CONFIG.remote`
- `resolveGitea` with and without config
- `resolveGitea` custom URL
- `giteaApi` error message never contains token
- `hasUnpushed` with configured remote name
- `remoteBranchExists` with configured remote name

---

### Summary

| Category | Finding |
|---|---|
| 🔴 **Blocker** | `createPR` line 302 leaks git remote URL in error message — may contain embedded token |
| 🟡 **Note** | `createPR` line 328 returns raw response body in errors (same issue `giteaApi` already fixed) |
| 🟡 **Note** | Other 3 packages still have old `giteaApi` that leaks response text in errors |
| 🟡 **Note** | URL-parsing regex duplicated between `createPR` and `resolveGitea` |
| ✅ **Correct** | `giteaApi` error sanitization is well done |
| ✅ **Correct** | Token never appears in logs, stdout, stderr, or serialized config |
| ✅ **Correct** | Config threading is clean, testable, backward-compatible |
| ✅ **Correct** | README is accurate and complete |
| ✅ **Correct** | Tests cover new remote config paths |

The one blocker is `createPR`'s error path exposing the raw git remote URL. Everything else is solid.