import type { ReactNode } from 'react';

const inline = (text: string): ReactNode[] =>
  text.split(/(`[^`]+`|\*\*[^*]+\*\*)/).map((part, i) =>
    part.startsWith('`') ? <code key={i}>{part.slice(1, -1)}</code> : part.startsWith('**') ? <b key={i}>{part.slice(2, -2)}</b> : part,
  );

/** The long chapter: headings (###), paragraphs, bullets and code fences. */
export function Read({ text }: { text: string }) {
  const out: ReactNode[] = [];
  const lines = text.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.startsWith('```')) {
      const code: string[] = [];
      while (++i < lines.length && !lines[i].startsWith('```')) code.push(lines[i]);
      out.push(<pre key={i}><code>{code.join('\n')}</code></pre>);
    } else if (line.startsWith('### ')) out.push(<h3 key={i}>{line.slice(4)}</h3>);
    else if (line.startsWith('- ')) {
      const items = [line];
      while (lines[i + 1]?.startsWith('- ')) items.push(lines[++i]);
      out.push(<ul key={i}>{items.map((x, n) => <li key={n}>{inline(x.slice(2))}</li>)}</ul>);
    } else if (line.trim()) out.push(<p key={i}>{inline(line)}</p>);
  }
  return <article className="read">{out}</article>;
}
