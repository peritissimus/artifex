import { animate, stagger } from 'animejs';

// One-shot flourishes. Every animation starts and ends at the identity
// state, so it can simply run to completion — no snap-back on exit.
//
// Motion grammar: things leave fast and come home soft. `nudge` is a quick
// decelerating push followed by a longer settle that overshoots rest by a
// hair, so elements feel like they have a little weight instead of bobbing
// on a sine wave. Durations stay proportional to distance travelled.
const OUT = 'out(3)';
const SETTLE = 'outBack(1.4)';
const nudge = (to: number, out = 150, back = 420, rest = 0) => [
  { to, duration: out, ease: OUT },
  { to: rest, duration: back, ease: SETTLE },
];

// Everything that can open a card's sequence. Chips answer it, the
// sparkle closes it — unless the drawing's own story runs the other way.
const LEAD =
  '.anim-key, .anim-row, .anim-bar, .anim-person, .anim-bird, .anim-float, .anim-knob, .anim-frame, .anim-hands, .anim-orbit, .anim-sun, .anim-tug';

function play(svg: SVGElement) {
  const q = (s: string) => svg.querySelectorAll(s);
  const run: Promise<unknown>[] = [];
  const go = (targets: NodeListOf<Element>, params: Record<string, unknown>) => {
    if (targets.length) run.push(Promise.resolve(animate(targets, params)));
  };

  // Beats are laid out per drawing so nothing waits on a group that is not
  // there. `data-lead="chip"` flips the order where the chips are the cause
  // (Fitroom: outfits first, then the couple wearing them).
  const hasLead = q(LEAD).length > 0;
  const hasChip = q('.anim-chip').length > 0;
  const chipFirst = svg.dataset.lead === 'chip' && hasChip;
  const leadAt = chipFirst ? 110 : 0;
  const chipAt = chipFirst || !hasLead ? 0 : 70;
  const sparkAt = hasLead || hasChip ? Math.max(leadAt, chipAt) + 90 : 0;
  const from = (each: number, start = leadAt) => stagger(each, { start });

  // Lead: the subject of each drawing moves first, the way the object would.
  // Keys press down into their shadow rather than lifting off it.
  go(q('.anim-key'), {
    translateX: nudge(0.9, 90, 280),
    translateY: nudge(1.5, 90, 280),
    delay: from(45),
  });
  // Rows shift inward, away from the margin they align to.
  go(q('.anim-row'), { translateX: nudge(2.2, 130, 380), delay: from(50) });
  go(q('.anim-bar'), { translateY: nudge(-2, 120, 340), delay: from(35) });
  // Figures stand taller from the floor; their origin is the foot line.
  go(q('.anim-person'), { scaleY: nudge(1.035, 170, 460, 1), delay: from(90) });
  go(q('.anim-bird'), {
    translateY: nudge(-2, 170, 480),
    rotate: nudge(-6, 170, 480),
    delay: leadAt,
  });
  go(q('.anim-tug'), { translateY: nudge(2, 140, 380), delay: leadAt + 60 });
  // The slider drives the device: knob first, the tilt follows it.
  go(q('.anim-knob'), { translateX: nudge(-5, 240, 460), delay: leadAt });
  go(q('.anim-float'), {
    translateY: nudge(-2.4, 240, 620),
    rotate: nudge(-5, 240, 620),
    delay: leadAt + (q('.anim-knob').length ? 40 : 0),
  });
  go(q('.anim-frame'), { scale: nudge(0.94, 180, 460, 1), delay: leadAt });
  // Turns ease in and out on a steeper curve so they read as one
  // deliberate sweep rather than a constant spin.
  go(q('.anim-hands'), { rotate: '1turn', duration: 900, ease: 'inOut(2.4)', delay: leadAt });
  go(q('.anim-orbit'), { rotate: '1turn', duration: 1100, ease: 'inOut(2.2)', delay: leadAt });
  // A quarter turn is an exact identity for the sun's rays, so it never unwinds.
  go(q('.anim-sun'), { rotate: { from: 0, to: 90, duration: 1000, ease: OUT }, delay: leadAt });

  // Support: chips answer a beat after the lead.
  go(q('.anim-chip'), { translateY: nudge(-2, 140, 400), delay: from(55, chipAt) });

  // Punctuation lands last. A quarter turn is the identity for a
  // four-point star, so the rotation never has to unwind.
  go(q('.anim-sparkle'), {
    rotate: { from: 0, to: 90, duration: 640, ease: 'out(4)' },
    scale: nudge(1.25, 180, 460, 1),
    delay: sparkAt,
  });
  go(q('.anim-pulse'), { scale: nudge(1.2, 180, 460, 1), delay: sparkAt + 120 });
  return run;
}

const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
document.querySelectorAll<HTMLElement>('.project-card, .software-card').forEach((card) => {
  const svg = card.querySelector<SVGElement>('.project-artwork--card svg');
  if (!svg) return;
  const caret = svg.querySelectorAll('.anim-caret');
  let caretLoop: { cancel: () => void } | null = null;
  let inFlight = false;
  let intent = 0;

  const start = () => {
    if (reduce.matches) return;
    window.clearTimeout(intent);
    // Small hover-intent delay so pass-over mouses don't trigger the show.
    intent = window.setTimeout(() => {
      if (caret.length && !caretLoop)
        caretLoop = animate(caret, {
          opacity: [1, 0],
          duration: 480,
          loop: true,
          alternate: true,
          ease: 'inOut(14)',
        });
      if (!inFlight) {
        inFlight = true;
        Promise.allSettled(play(svg)).then(() => {
          inFlight = false;
        });
      }
    }, 90);
  };
  const stop = () => {
    window.clearTimeout(intent);
    // One-shots finish on their own; only the caret loop needs a soft landing.
    if (caretLoop) {
      caretLoop.cancel();
      caretLoop = null;
      animate(caret, { opacity: 1, duration: 140, ease: OUT });
    }
  };
  card.addEventListener('mouseenter', start);
  card.addEventListener('mouseleave', stop);
  card.addEventListener('focusin', start);
  card.addEventListener('focusout', stop);
});
