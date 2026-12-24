import { AnimatePresence, LayoutGroup, motion } from 'motion/react';
import { Fragment, useEffect, useState } from 'react';
import type { Lesson } from './parse.ts';

export function Scene({ lesson }: { lesson: Lesson }) {
  const [at, setAt] = useState(0);
  const [playing, setPlaying] = useState(true);
  const last = lesson.steps.length - 1;
  const step = lesson.steps[at];

  useEffect(() => {
    if (!playing) return;
    if (at >= last) return setPlaying(false);
    const timer = setTimeout(() => setAt(at + 1), 1500 + step.say.length * 30);
    return () => clearTimeout(timer);
  }, [at, playing, last, step]);

  // A chip with the same text keeps the same identity, so it visibly travels between boxes.
  const seen = new Map<string, number>();
  const chipKey = (chip: string) => {
    const n = seen.get(chip) ?? 0;
    seen.set(chip, n + 1);
    return `${chip}#${n}`;
  };
  const go = (n: number) => {
    setPlaying(false);
    setAt(Math.max(0, Math.min(last, n)));
  };

  return (
    <section className="stage" aria-label="Animation">
      <p className="caption" aria-live="polite"><span key={at}>{step.say}</span></p>
      <LayoutGroup>
        <div className={lesson.flow ? 'boxes flow' : 'boxes'}>
          {step.boxes.map((box, i) => (
            <Fragment key={box.name}>
              {lesson.flow && i > 0 && <span className="arrow" aria-hidden="true">➜</span>}
              <motion.div layout className={box.on ? 'box on' : 'box'} animate={{ scale: box.on ? 1.04 : 1 }}>
                <h4>{box.name}</h4>
                <div className="chips">
                  <AnimatePresence>
                    {box.chips.map((chip) => {
                      const key = chipKey(chip);
                      return (
                        <motion.span key={key} layoutId={key} className="chip" initial={{ opacity: 0, scale: 0.4 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.4 }} transition={{ type: 'spring', stiffness: 260, damping: 24 }}>
                          {chip}
                        </motion.span>
                      );
                    })}
                  </AnimatePresence>
                </div>
              </motion.div>
            </Fragment>
          ))}
        </div>
      </LayoutGroup>
      <div className="controls">
        <button onClick={() => go(at - 1)} disabled={at === 0}>Back</button>
        <button className="play" onClick={() => { if (at >= last) setAt(0); setPlaying(!playing); }}>{playing ? 'Pause' : at >= last ? 'Again' : 'Play'}</button>
        <button onClick={() => go(at + 1)} disabled={at === last}>Next</button>
        <span>{at + 1} / {last + 1}</span>
      </div>
    </section>
  );
}
