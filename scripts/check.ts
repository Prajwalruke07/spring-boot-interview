// Parses every lesson, insists each one is complete, then compiles and runs the Java marked "run".
import { execFileSync } from 'node:child_process';
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { existsSync } from 'node:fs';
import { parse, parseDeep } from '../src/parse.ts';

const lessons = readdirSync('content').filter((f) => f.endsWith('.md')).sort().flatMap((f) => parse(readFileSync(`content/${f}`, 'utf8')));
const deep = new Map<string, string>();
if (existsSync('content/deep')) for (const f of readdirSync('content/deep').sort()) for (const [id, text] of parseDeep(readFileSync(`content/deep/${f}`, 'utf8'))) deep.set(id, `${deep.get(id) ?? ''} ${text}`);
const bad: string[] = [];
for (const id of deep.keys()) if (!lessons.some((l) => l.id === id)) bad.push(`deep chapter "${id}" matches no lesson`);
const ids = new Set<string>();
let ran = 0;
for (const l of lessons) {
  if (ids.has(l.id)) bad.push(`${l.title}: duplicate`);
  ids.add(l.id);
  if (!l.story || !l.points.length || l.steps.length < 3 || !l.qa.length || l.qa.some((x) => !x.a) || !l.remember) bad.push(`${l.title}: missing a part`);
  const words = deep.get(l.id)?.split(/\s+/).length ?? 0;
  if (words < 100) bad.push(`${l.title}: chapter missing or short (${words} words)`);
  if (l.run) {
    const dir = `.check/${l.id}`;
    mkdirSync(dir, { recursive: true });
    writeFileSync(`${dir}/Main.java`, l.code);
    try {
      execFileSync('java', [`${dir}/Main.java`], { encoding: 'utf8', stdio: 'pipe', timeout: 60000 });
      ran++;
    } catch (e) {
      bad.push(`${l.title}: ${(e as { stderr?: string }).stderr?.slice(0, 400)}`);
    }
  }
}
rmSync('.check', { recursive: true, force: true });
console.log(bad.join('\n') || `OK: ${lessons.length} lessons, ${ran} Java programs ran.`);
process.exit(bad.length ? 1 : 0);
