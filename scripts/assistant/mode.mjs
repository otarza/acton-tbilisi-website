/**
 * Local or cloud? Shared by hello.mjs and flow.mjs.
 *
 * - local: the person works on their own computer (Claude desktop app, Codex desktop, a terminal). Changes are shown
 *   on a local dev server first (`npm run dev`), and the agent helps install Node, git and the GitHub CLI if missing.
 * - cloud: the agent runs in a cloud sandbox (Claude Code on the web or phone, Codex cloud, any agent given only the
 *   repository URL), or the person does not want to install anything. Nothing is installed on their computer and no
 *   local server is used: every change is pushed and checked on its Cloudflare preview link (`flow.mjs preview`).
 *
 * Override with ACTON_MODE=local|cloud (e.g. in .claude/settings.local.json "env").
 */
import { execSync } from 'node:child_process';

const tryRun = (c) => { try { return execSync(c, { stdio: ['ignore', 'pipe', 'ignore'], timeout: 8000 }).toString().trim(); } catch { return null; } };

export function detectMode() {
  const forced = (process.env.ACTON_MODE || '').toLowerCase();
  if (forced === 'local' || forced === 'cloud') return { mode: forced, why: 'ACTON_MODE' };
  if (process.env.CLAUDE_CODE_REMOTE === 'true') return { mode: 'cloud', why: 'Claude Code on the web' };
  if (process.env.CODESPACES === 'true') return { mode: 'cloud', why: 'GitHub Codespaces' };
  // Staff use macOS or Windows. A Linux machine without a desktop is almost always a cloud sandbox.
  if (process.platform === 'linux' && !process.env.DISPLAY && !process.env.WAYLAND_DISPLAY && !/microsoft/i.test(tryRun('uname -r') || '')) {
    return { mode: 'cloud', why: 'Linux without a desktop (cloud sandbox)' };
  }
  return { mode: 'local', why: process.platform };
}

/** GitHub token if one is around (gh login, or the sandbox's env). The repository is public, so reads work without. */
export function githubToken() {
  return process.env.GH_TOKEN || process.env.GITHUB_TOKEN || tryRun('gh auth token') || '';
}

/** Read-only GitHub REST call through fetch (works without the gh CLI). Returns null on any error. */
export async function githubApi(path) {
  const token = githubToken();
  try {
    const r = await fetch(`https://api.github.com/${path.replace(/^\//, '')}`, {
      headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'acton-site-assistant', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    });
    return r.ok ? await r.json() : null;
  } catch { return null; }
}

export const PAGES_PROJECT = 'acton-tbilisi-website';

/** Cloudflare Pages branch alias: lowercase, non-alphanumerics → "-", max 28 characters. */
export function branchPreviewUrl(branch) {
  const alias = branch.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 28).replace(/^-+|-+$/g, '');
  return `https://${alias}.${PAGES_PROJECT}.pages.dev`;
}
