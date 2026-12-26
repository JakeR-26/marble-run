// Builds the game and puts it on the gh-pages branch, which GitHub Pages serves. Uses your own git name and remote.
import { execFileSync } from 'node:child_process'; import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
import { build } from './build.mjs';
const git = (...a) => execFileSync('git', a, { encoding: 'utf8' }).trim(), quiet = (...a) => { try { return execFileSync('git', a, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { return ''; } };
const from = git('rev-parse', '--short', 'HEAD'), dir = mkdtempSync(join(tmpdir(), 'marble-run-')), blob = (name, text) => { const f = join(dir, name); writeFileSync(f, text); return git('hash-object', '-w', f); };
const tree = execFileSync('git', ['mktree'], { encoding: 'utf8', input: `100644 blob ${blob('.nojekyll', '')}\t.nojekyll\n100644 blob ${blob('index.html', await build())}\tindex.html\n` }).trim(); rmSync(dir, { recursive: true });
quiet('fetch', 'origin', 'gh-pages'); const old = quiet('rev-parse', '--verify', 'origin/gh-pages');
const commit = git('commit-tree', tree, ...(old ? ['-p', old] : []), '-m', 'Deploy ' + from); console.log(git('push', 'origin', commit + ':refs/heads/gh-pages') || 'Deployed ' + from);
