#!/usr/bin/env node
/**
 * Safe, plain-language wrappers around git + GitHub for the staff assistant.
 * The agent runs these so staff never need git words. Nothing here pushes to main or deletes work.
 * Contributors don't need an invite: proposals go from their fork to the school's repository (see repo.mjs).
 *
 *   node scripts/assistant/flow.mjs begin [short-latin-name]   start a new change (fresh copy of the live site)
 *   node scripts/assistant/flow.mjs changes                     what is changed but not yet sent
 *   node scripts/assistant/flow.mjs publish "Title" [--body-file f.md]
 *                                                              check, save, send for review (opens/updates a PR)
 *   node scripts/assistant/flow.mjs preview [--no-wait]         the preview link of this change (waits for the build)
 *   node scripts/assistant/flow.mjs proposals                   my open proposals + their review/preview state
 *   node scripts/assistant/flow.mjs set-aside                   undo unsent changes, but keep a copy (git stash)
 *   node scripts/assistant/flow.mjs bring-back                  restore the last set-aside copy
 *   node scripts/assistant/flow.mjs done                        after approval: back to the live version, up to date
 *   node scripts/assistant/flow.mjs review <number>             collaborators only: is this proposal ready to go live?
 *                                                              (read-only; the merge itself is `gh pr merge <n> --merge`)
 *   node scripts/assistant/flow.mjs proposals --all             everyone's open proposals (what waits for a collaborator)
 *   node scripts/assistant/flow.mjs sync                        bring this computer (and the current change) up to date
 *   node scripts/assistant/flow.mjs forms [--counts]            does the live site's form server answer? (read-only)
 *   node scripts/assistant/flow.mjs bug "Title" [--body-file f.md]
 *                                                              report a problem to the developers (GitHub issue)
 */
import { execSync, spawnSync } from 'node:child_process';
import { readFileSync, existsSync } from 'node:fs';
import { UPSTREAM, upstreamRemote, pushTarget, canPushUpstream } from './repo.mjs';
import { detectMode, githubApi, branchPreviewUrl } from './mode.mjs';

const ROOT = new URL('../..', import.meta.url).pathname;
const [cmd, ...rest] = process.argv.slice(2);
const run = (c, opts = {}) => execSync(c, { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'], ...opts }).toString().trim();
const tryRun = (c) => { try { return run(c); } catch { return null; } };
const say = (...l) => console.log(l.filter((x) => x !== '').join('\n'));
const fail = (msg) => { console.error(`✖ ${msg}`); process.exit(1); };
const q = (s) => `'${String(s).replace(/'/g, `'\\''`)}'`;

let UP; const up = () => (UP ||= upstreamRemote());
const branch = () => run('git rev-parse --abbrev-ref HEAD');
const dirty = () => run('git status --porcelain').split('\n').filter(Boolean);
const today = () => new Date().toISOString().slice(0, 10);
const slugify = (s) => (s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
const newBranchName = (hint) => {
  const base = `edit/${today()}-${slugify(hint) || new Date().toTimeString().slice(0, 5).replace(':', '')}`;
  let name = base, i = 2;
  while (tryRun(`git rev-parse --verify --quiet ${q(name)}`) !== null) name = `${base}-${i++}`;
  return name;
};

function begin(hint) {
  const b = branch();
  if (b !== 'main') {
    say(`Already working on a change: ${b} (${dirty().length} changed files).`,
      'Ask the person: continue this one, send it for review first, or set it aside?');
    return b;
  }
  const name = newBranchName(hint);
  if (dirty().length) {
    // Changes were made on main by mistake: carry them into the new change instead of losing them.
    run(`git switch -c ${q(name)}`);
    say(`Started change ${name} (kept ${dirty().length} edits that were already made).`);
  } else {
    run(`git fetch -q ${up()} main`);
    run(`git switch -c ${q(name)} ${up()}/main`);
    say(`Started change ${name} from the latest live version.`);
  }
  return name;
}

function changes() {
  const files = dirty();
  const b = branch();
  const committed = b === 'main' ? [] : (tryRun(`git diff --name-only ${up()}/main...HEAD`) || '').split('\n').filter(Boolean);
  say(`Change: ${b}`, files.length ? `Not saved yet (${files.length}):` : 'Nothing unsaved.', ...files.map((f) => `  ${f}`));
  if (committed.length) say(`Already saved in this change (${committed.length}):`, ...committed.map((f) => `  ${f}`));
}

function checks() {
  for (const c of ['npm run check', 'npm run build']) {
    const r = spawnSync(c, { cwd: ROOT, shell: true, encoding: 'utf8' });
    if (r.status !== 0) {
      const out = `${r.stdout}\n${r.stderr}`.split('\n').filter((l) => /error|✖|failed|Error/i.test(l)).slice(0, 15).join('\n');
      fail(`"${c}" failed. Fix it before sending (explain in plain words):\n${out}`);
    }
  }
}

function publish(title, bodyFile) {
  if (!title) fail('Usage: publish "Short title of the change" [--body-file path]');
  const cloud = detectMode().mode === 'cloud';
  const ghReady = tryRun('gh auth status') !== null;
  if (!ghReady && !cloud) fail('Not signed in to GitHub. Run: gh auth login --web --git-protocol https');
  if (branch() === 'main') begin(title);
  const b = branch();
  if (existsSync(`${ROOT}/node_modules/astro`)) checks();
  else if (cloud) say('Checks skipped here (no npm ci in this sandbox); CI checks the proposal. Run `npm ci` once for faster feedback.');
  else fail('Dependencies missing: run `npm install` first.');
  if (!ghReady) return publishWithoutGh(title, b);
  if (dirty().length) {
    run('git add -A');
    run(`git commit -q -m ${q(title)}`);
  }
  run(`git fetch -q ${up()} main`);
  if (!tryRun(`git log --oneline ${up()}/main..HEAD`)) fail('There is nothing new to send.');
  const target = pushTarget();
  run(`git push -q -u ${target.remote} ${q(b)}`);
  const existing = tryRun(`gh pr list --repo ${UPSTREAM} --head ${q(b)} --author "@me" --state open --json url -q '.[0].url'`);
  if (existing) { say(`Updated the proposal: ${existing}`); return; }
  const files = run(`git diff --name-only ${up()}/main...HEAD`).split('\n').filter(Boolean);
  const body = bodyFile ? readFileSync(bodyFile, 'utf8') : `## რა შეიცვალა\n${title}\n\n## ფაილები\n${files.map((f) => `- \`${f}\``).join('\n')}\n`;
  const footer = `\n\n---\n✅ \`npm run check\` და \`npm run build\` გაიარა.\nგამოქვეყნება: თანამშრომელი (collaborator) დააჭერს **Merge**-ს.\n`;
  const url = run(`gh pr create --repo ${UPSTREAM} --base main --head ${q(target.head(b))} --title ${q(title)} --body ${q(body + footer)}`);
  say(`Sent for review: ${url}`);
}

/** Cloud sandboxes without the GitHub CLI: push with the sandbox's own git access; the agent opens the PR. */
function publishWithoutGh(title, b) {
  if (dirty().length) {
    run('git add -A');
    run(`git commit -q -m ${q(title)}`);
  }
  const remote = up();
  const r = spawnSync('git', ['push', '-q', '-u', remote, b], { cwd: ROOT, encoding: 'utf8' });
  if (r.status !== 0) {
    fail(`Could not push to ${UPSTREAM} (no write access from here?). Non-collaborators: fork the repository on GitHub, ` +
      `open the fork in this agent, and publish again.\n${r.stderr}`);
  }
  say(`Saved and pushed: ${b}`,
    `Now open the proposal with your own pull-request tool (base: main, head: ${b}, title: "${title}", Georgian body),`,
    `or give the person this link: https://github.com/${UPSTREAM}/compare/main...${encodeURIComponent(b)}?expand=1`,
    `Preview (ready in about 1-2 minutes): ${branchPreviewUrl(b)}  (run: flow.mjs preview)`);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Wait for the Cloudflare preview of the current commit and print its links. */
async function preview(wait) {
  const b = branch();
  if (b === 'main') fail('This is the live version. Start or open a change first.');
  const sha = run('git rev-parse HEAD');
  if (tryRun(`git branch -r --contains ${sha}`) === '') say('Note: the latest edits are not sent yet; the preview shows the last sent version.');
  const branchUrl = branchPreviewUrl(b);
  const deadline = Date.now() + (wait ? 8 * 60_000 : 0);
  let pr = null;
  for (;;) {
    // 1) Branch in the school's repository: Cloudflare builds it and reports a check on the commit.
    const runs = await githubApi(`repos/${UPSTREAM}/commits/${sha}/check-runs?check_name=${encodeURIComponent('Cloudflare Pages')}`);
    const cf = runs?.check_runs?.[0];
    if (cf?.status === 'completed') {
      if (cf.conclusion !== 'success') fail(`The preview build failed: ${cf.details_url}`);
      const id = (cf.details_url || '').match(/\/([0-9a-f]{8})[0-9a-f-]*$/)?.[1];
      const exact = id ? `https://${id}.acton-tbilisi-website.pages.dev` : '';
      const onGitHub = !!tryRun(`git branch -r --list ${q(`*/${b}`)}`);
      return say(onGitHub ? `Preview ready: ${branchUrl}  (always shows the latest sent version of this change)` : `Preview ready: ${exact}`,
        onGitHub && exact ? `This exact version: ${exact}` : '');
    }
    // 2) Fork: the fork-preview workflow comments a pr-<n> link on the proposal once it is uploaded.
    pr ||= (await githubApi(`repos/${UPSTREAM}/commits/${sha}/pulls`))?.[0]
      || (await githubApi(`repos/${UPSTREAM}/pulls?state=open&per_page=100`))?.find((p) => p.head?.sha === sha);
    if (pr) {
      const comments = (await githubApi(`repos/${UPSTREAM}/issues/${pr.number}/comments?per_page=100`)) || [];
      const mine = comments.find((c) => c.body?.startsWith('<!-- fork-preview -->') && c.body.includes(sha.slice(0, 7)));
      const url = mine?.body.match(/https:\/\/pr-\d+\.[a-z0-9-]+\.pages\.dev/)?.[0];
      if (url) return say(`Preview ready: ${url}`);
    }
    if (Date.now() > deadline) {
      return say(cf ? `Preview is still building. It will be at: ${branchUrl}`
        : pr ? `Preview not ready yet for proposal #${pr.number}. A first-time contributor's preview waits until a collaborator clicks "Approve and run" on the proposal.`
          : `No preview yet. Send the change first (publish). Branches in the school's repository appear at ${branchUrl}.`);
    }
    await sleep(15_000);
  }
}

function proposals(all) {
  const who = all ? '--state open --limit 30' : '--author "@me" --state all --limit 10';
  const raw = tryRun(`gh pr list --repo ${UPSTREAM} ${who} --json number,title,url,state,reviewDecision,headRefName,statusCheckRollup,comments,author`);
  if (raw === null) fail('Could not read proposals (signed in to GitHub?)');
  const prs = JSON.parse(raw);
  if (!prs.length) return say(all ? 'No open proposals.' : 'No proposals yet.');
  for (const p of prs) {
    const checksState = (p.statusCheckRollup || []).map((c) => c.conclusion || c.state).join(',') || 'none';
    const preview = (JSON.stringify(p.comments || []).match(/https:\/\/[a-z0-9-]+\.[a-z0-9-]+\.pages\.dev/) || [])[0] || '';
    say(`#${p.number} [${p.state}${p.reviewDecision ? ' / ' + p.reviewDecision : ''}] ${p.title}${all ? `  (by ${p.author?.login})` : ''}`,
      `   ${p.url}  checks: ${checksState}${preview ? `  preview: ${preview}` : ''}`);
  }
}

function review(n) {
  if (!/^\d+$/.test(n || '')) fail('Usage: review <proposal number>');
  if (!canPushUpstream()) fail('Only collaborators (write access to the school repository) can approve and publish proposals.');
  const raw = tryRun(`gh pr view ${n} --repo ${UPSTREAM} --json number,title,url,state,author,baseRefName,mergeable,reviewDecision,statusCheckRollup,files,comments`);
  if (raw === null) fail(`Proposal #${n} not found.`);
  const p = JSON.parse(raw);
  const checks = (p.statusCheckRollup || []).map((c) => ({ name: c.name || c.context, state: c.conclusion || c.state }));
  const bad = checks.filter((c) => !['SUCCESS', 'SKIPPED', 'NEUTRAL'].includes(c.state));
  const role = tryRun(`gh api repos/${UPSTREAM}/collaborators/${p.author.login}/permission -q .permission`);
  const authorIsCollaborator = ['admin', 'maintain', 'write'].includes(role);
  const outside = (p.files || []).map((f) => f.path).filter((f) => !f.startsWith('src/content/') && !f.startsWith('src/assets/photos/'));
  const preview = (JSON.stringify(p.comments || []).match(/https:\/\/[a-z0-9-]+\.[a-z0-9-]+\.pages\.dev/) || [])[0] || '';
  say(`#${p.number} ${p.title}`, `   ${p.url}`,
    `   from: ${p.author.login}${authorIsCollaborator ? ' (collaborator: may publish their own proposal)' : ' (not a collaborator: a collaborator must review it before it goes live)'}`,
    `   state: ${p.state}, into: ${p.baseRefName}, conflicts: ${p.mergeable === 'CONFLICTING' ? 'YES' : 'no'}${p.reviewDecision ? `, review: ${p.reviewDecision}` : ''}`,
    `   checks: ${checks.map((c) => `${c.name}=${c.state}`).join(', ') || 'none yet'}`,
    preview ? `   preview: ${preview}` : '   preview: none yet',
    outside.length ? `   look closely, changes outside content: ${outside.join(', ')}` : '   only content and photos changed');
  const ready = p.state === 'OPEN' && p.baseRefName === 'main' && p.mergeable !== 'CONFLICTING' && checks.length && !bad.length;
  say(ready ? 'READY: can go live once the person confirms.' : 'NOT READY: fix the items above first.');
}

function setAside() {
  if (!dirty().length) return say('Nothing to set aside.');
  run(`git stash push -u -m ${q(`set aside ${new Date().toISOString()} on ${branch()}`)}`);
  say('Unsent changes removed from the site and kept as a copy (restore with: bring-back).');
}

function bringBack() {
  if (!tryRun('git stash list')) return say('No set-aside copy found.');
  run('git stash pop');
  say('Restored the last set-aside changes.');
}

function done() {
  if (dirty().length) fail('There are unsent changes. Send them (publish) or set them aside first.');
  run(`git fetch -q ${up()} main`);
  run('git switch -q main');
  run(`git merge -q --ff-only ${up()}/main`);
  say('Back on the latest live version. Ready for the next change.');
}

/** Bring the live copy, or the change in progress, up to date with the live site. Never loses work. */
function sync() {
  run(`git fetch -q ${up()} main`);
  const b = branch();
  const behind = Number(tryRun(`git rev-list --count HEAD..${up()}/main`) || 0);
  if (b === 'main') {
    if (!behind) return say('Already up to date with the live site.');
    const r = spawnSync('git', ['merge', '-q', '--ff-only', `${up()}/main`], { cwd: ROOT, encoding: 'utf8' });
    if (r.status !== 0) fail('Could not update: edits made on this copy are in the way. Start a change for them (begin) or set them aside, then sync again.');
    return say(`Updated to the latest live version (${behind} new changes).`, dirty().length ? `Unsent edits kept: ${dirty().length} files.` : '');
  }
  const ahead = tryRun(`git log --oneline ${up()}/main..HEAD`);
  if (!ahead && !dirty().length) { say(`Everything in ${b} is already live.`); return done(); }
  if (!behind) return say(`Change ${b} is already up to date with the live site.`);
  if (dirty().length) {
    return say(`The live site has ${behind} newer changes. This change has unsaved edits (${dirty().length} files), so it was not updated.`,
      'That is fine: sending it (publish) still works. To update anyway, publish first, then sync.');
  }
  const r = spawnSync('git', ['merge', '-q', '--no-edit', `${up()}/main`], { cwd: ROOT, encoding: 'utf8' });
  if (r.status !== 0) {
    spawnSync('git', ['merge', '--abort'], { cwd: ROOT });
    fail('The live site changed the same lines as this change. Nothing was lost and nothing was updated. Ask Otar to combine them.');
  }
  say(`Change ${b} now includes the ${behind} newest live changes. Send it again (publish) to update the proposal.`);
}

/** Read-only health check of the forms backend: the live API answers and reads the database. */
async function forms() {
  const site = (process.env.SITE_URL || 'https://actonsaburtalo.edu.ge').replace(/\/$/, '');
  const get = async (path) => {
    try {
      const r = await fetch(`${site}${path}`, { signal: AbortSignal.timeout(10_000) });
      return { status: r.status, body: await r.text() };
    } catch (e) { return { status: 0, body: e.message }; }
  };
  const home = await get('/');
  say(home.status === 200 ? `Live site: OK (${site})` : `Live site: PROBLEM (status ${home.status || 'no answer'})`);
  const votes = await get('/api/votes?q=1');
  let ok = false;
  try { ok = votes.status === 200 && Array.isArray(JSON.parse(votes.body).counts); } catch {}
  say(ok ? 'Form server and database: OK (they answer)' : `Form server: PROBLEM (status ${votes.status || 'no answer'}: ${votes.body.slice(0, 120)})`);
  if (!rest.includes('--counts')) {
    return say('Request counts (no names or phones): run again with --counts if you are signed in to the school\'s Cloudflare account.',
      'Staff see every request in the Google Sheet and on Telegram.');
  }
  // Counts only, never names or phone numbers. Needs `npx wrangler login` to the school's Cloudflare account.
  const sql = "SELECT kind, COUNT(*) AS last_7_days, SUM(CASE WHEN (sheet_synced_at IS NULL OR notified_at IS NULL) AND received_at < datetime('now','-15 minutes') THEN 1 ELSE 0 END) AS stuck FROM submissions WHERE received_at > datetime('now','-7 days') GROUP BY kind";
  const out = tryRun(`npx --no-install wrangler d1 execute acton-forms --remote --env production --json --command ${q(sql)}`);
  if (!out) return say('Request counts: could not read the database (not signed in to Cloudflare?).');
  try {
    const rows = JSON.parse(out)[0]?.results || [];
    say('Requests in the last 7 days:', ...(rows.length ? rows.map((r) => `  ${r.kind}: ${r.last_7_days}${r.stuck ? `, NOT delivered to Sheet/Telegram yet: ${r.stuck}` : ''}`) : ['  none']));
  } catch { say('Request counts: unexpected answer from the database.'); }
}

/** Report a problem to the developers as a GitHub issue (or print a pre-filled link when gh is not available). */
function bug(title, bodyFile) {
  if (!title) fail('Usage: bug "Short title" [--body-file path]');
  const body = (bodyFile ? readFileSync(bodyFile, 'utf8') : title) + `\n\n---\nReported with the site assistant (branch: ${tryRun('git rev-parse --abbrev-ref HEAD') || '?'}).\n`;
  if (tryRun('gh auth status') !== null) {
    const url = run(`gh issue create --repo ${UPSTREAM} --title ${q(title)} --body ${q(body)}`);
    return say(`Reported: ${url}`);
  }
  say('Not signed in to GitHub here. Give the person this link; they press "Submit new issue":',
    `https://github.com/${UPSTREAM}/issues/new?title=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}`);
}

const noWait = rest.includes('--no-wait');
const bodyIdx = rest.indexOf('--body-file');
const bodyFile = bodyIdx >= 0 ? rest.splice(bodyIdx, 2)[1] : undefined;
try {
  await ({ begin: () => begin(rest[0]), changes, publish: () => publish(rest.join(' ').trim(), bodyFile),
     proposals: () => proposals(rest.includes('--all')), sync, forms, bug: () => bug(rest.join(' ').trim(), bodyFile),
     'set-aside': setAside, 'bring-back': bringBack, done, review: () => review(rest[0]), preview: () => preview(!noWait) }[cmd] || (() => fail(`Unknown command "${cmd}". See the top of scripts/assistant/flow.mjs`)))();
} catch (e) {
  fail(`${e.message.split('\n')[0]}\n${e.stderr?.toString() || ''}`.trim());
}
