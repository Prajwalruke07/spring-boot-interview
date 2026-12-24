import { motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { parse, parseDeep } from './parse.ts';
import { Read } from './Read.tsx';
import { Scene } from './Scene.tsx';
import { SITE } from './site.ts';

const files = import.meta.glob('../content/*.md', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const LESSONS = Object.keys(files).sort().flatMap((f) => parse(files[f]));
const deepFiles = import.meta.glob('../content/deep/*.md', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const DEEP = new Map<string, string>();
for (const f of Object.keys(deepFiles).sort()) for (const [id, text] of parseDeep(deepFiles[f])) DEEP.set(id, DEEP.has(id) ? `${DEEP.get(id)}\n\n${text}` : text);
const GROUPS = [...new Set(LESSONS.map((l) => l.group))];
const KEY = `prep-done-${SITE.key}`;

function load(): string[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '[]');
  } catch {
    return [];
  }
}

export function App() {
  const [hash, setHash] = useState(location.hash);
  const [done, setDone] = useState(load);
  const [query, setQuery] = useState('');
  useEffect(() => {
    const change = () => {
      setHash(location.hash);
      scrollTo(0, 0);
    };
    addEventListener('hashchange', change);
    return () => removeEventListener('hashchange', change);
  }, []);
  useEffect(() => localStorage.setItem(KEY, JSON.stringify(done)), [done]);

  const at = LESSONS.findIndex((l) => `#/${l.id}` === hash);
  const lesson = LESSONS[at];
  const q = query.trim().toLowerCase();

  return (
    <>
      <header className="top">
        <a href="#/">{SITE.title}</a>
        <span>{done.length} / {LESSONS.length} learnt</span>
      </header>
      <motion.main key={hash} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}>
        {lesson ? (
          <>
            <p className="crumb"><a href="#/">All lessons</a> / {lesson.group}</p>
            <h1><b className="num">{at + 1}</b>{lesson.title}</h1>
            <p className="story">{lesson.story}</p>
            {lesson.steps.length > 0 && <Scene key={lesson.id} lesson={lesson} />}
            <h2>In short</h2>
            <ul>{lesson.points.map((p) => <li key={p}>{p}</li>)}</ul>
            {lesson.code && <pre><code>{lesson.code}</code></pre>}
            {DEEP.has(lesson.id) && (<><h2>The whole concept</h2><Read text={DEEP.get(lesson.id)!} /></>)}
            <h2>Interview questions</h2>
            {lesson.qa.map((x) => <details key={x.q}><summary>{x.q}</summary><p>{x.a}</p></details>)}
            <p className="remember">💡 {lesson.remember}</p>
            <button className="done" onClick={() => setDone(done.includes(lesson.id) ? done.filter((d) => d !== lesson.id) : [...done, lesson.id])}>
              {done.includes(lesson.id) ? '✓ Learnt' : 'Mark as learnt'}
            </button>
            <nav className="pager">
              {at > 0 ? <a href={`#/${LESSONS[at - 1].id}`}>← {LESSONS[at - 1].title}</a> : <span />}
              {at < LESSONS.length - 1 && <a href={`#/${LESSONS[at + 1].id}`}>{LESSONS[at + 1].title} →</a>}
            </nav>
          </>
        ) : (
          <>
            <h1>{SITE.title}</h1>
            <p className="story">{SITE.blurb}</p>
            <input type="search" aria-label="Search lessons" placeholder="Search a concept or number…" value={query} onChange={(e) => setQuery(e.target.value)} />
            {GROUPS.map((g) => {
              const shown = LESSONS.map((l, i) => ({ l, n: i + 1 })).filter(({ l, n }) => l.group === g && (!q || String(n) === q || `${l.title} ${g}`.toLowerCase().includes(q)));
              return shown.length === 0 ? null : (
                <section key={g}>
                  <h2>{g}</h2>
                  <ol className="list">
                    {shown.map(({ l, n }) => (
                      <li key={l.id}><a href={`#/${l.id}`}><b className="num">{n}</b>{l.title}{done.includes(l.id) && ' ✓'}</a></li>
                    ))}
                  </ol>
                </section>
              );
            })}
          </>
        )}
      </motion.main>
    </>
  );
}
