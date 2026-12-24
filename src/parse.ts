/** Lessons are written as plain text; this turns that text into data. */
export interface Box { name: string; chips: string[]; on: boolean }
export interface Step { say: string; boxes: Box[] }
export interface Lesson {
  id: string; group: string; title: string; story: string; points: string[];
  boxes: string[]; flow: boolean; steps: Step[]; code: string; lang: string; run: boolean;
  qa: { q: string; a: string }[]; remember: string;
}

const slug = (s: string) => s.toLowerCase().replace(/\+/g, ' plus ').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/*
 * # Group            ## Lesson title
 * ~ child story      * how-it-works point
 * @boxes A | B       (or @flow A | B for boxes joined by arrows)
 * > caption :: A: chip, chip ; *B: chip      (* lights the box; unnamed boxes keep their chips)
 * ```java run ... ```
 * Q: question        A: answer        ! one line to remember
 */
export function parse(text: string): Lesson[] {
  const lessons: Lesson[] = [];
  let group = '';
  let lesson: Lesson | undefined;
  let inCode = false;
  let state = new Map<string, string[]>();
  for (const line of text.replace(/\r\n/g, '\n').split('\n')) {
    if (inCode) {
      if (line.startsWith('```')) inCode = false;
      else lesson!.code += line + '\n';
    } else if (line.startsWith('# ')) group = line.slice(2).trim();
    else if (line.startsWith('## ')) {
      const title = line.slice(3).trim();
      lesson = { id: slug(title), group, title, story: '', points: [], boxes: [], flow: false, steps: [], code: '', lang: '', run: false, qa: [], remember: '' };
      lessons.push(lesson);
      state = new Map();
    } else if (!lesson) continue;
    else if (line.startsWith('```')) {
      const [lang, flag] = line.slice(3).trim().split(' ');
      lesson.lang = lang;
      lesson.run = flag === 'run';
      inCode = true;
    } else if (line.startsWith('~ ')) lesson.story = line.slice(2);
    else if (line.startsWith('* ')) lesson.points.push(line.slice(2));
    else if (line.startsWith('@boxes ') || line.startsWith('@flow ')) {
      lesson.flow = line.startsWith('@flow ');
      lesson.boxes = line.slice(line.indexOf(' ') + 1).split('|').map((s) => s.trim());
    } else if (line.startsWith('> ')) {
      const [say, moves = ''] = line.slice(2).split(' :: ');
      const lit = new Set<string>();
      for (const move of moves.split(' ; ').filter((m) => m.trim())) {
        const colon = move.indexOf(':');
        let name = move.slice(0, colon < 0 ? move.length : colon).trim();
        if (name.startsWith('*')) {
          name = name.slice(1);
          lit.add(name);
        }
        if (!lesson.boxes.includes(name)) throw new Error(`${lesson.title}: no box called "${name}"`);
        if (colon >= 0) state.set(name, move.slice(colon + 1).split(',').map((c) => c.trim()).filter(Boolean));
      }
      lesson.steps.push({ say, boxes: lesson.boxes.map((name) => ({ name, chips: state.get(name) ?? [], on: lit.has(name) })) });
    } else if (line.startsWith('Q: ')) lesson.qa.push({ q: line.slice(3), a: '' });
    else if (line.startsWith('A: ') && lesson.qa.length) lesson.qa[lesson.qa.length - 1].a = line.slice(3);
    else if (line.startsWith('! ')) lesson.remember = line.slice(2);
  }
  return lessons;
}

/** content/deep/*.md: "## Lesson title" followed by its full chapter. */
export function parseDeep(text: string): [string, string][] {
  return text.replace(/\r\n/g, '\n').split(/^## /m).slice(1).map((block) => {
    const end = block.indexOf('\n');
    return [slug(block.slice(0, end)), block.slice(end + 1).trim()];
  });
}
