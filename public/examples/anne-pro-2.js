// Laser Tag, reconstructed from Hana's Anne Pro 2 lighting profile.
// This illustration runs entirely in the page and has no access to USB.
const palette = [
  '#ffa620',
  '#ff2020',
  '#ff20d2',
  '#6f22e5',
  '#4040ff',
  '#ffa620',
  '#ff2020',
  '#ff20a6',
  '#6f22e5',
  '#2020ff',
  '#ffa620',
  '#ff2020',
  '#ff4066',
  '#6f22e5',
  '#2020ff',
];

// Wide keycaps occupy one LED each. Columns follow the C18 wiring.
const rows = [
  ['Number', 'Esc 1 2 3 4 5 6 7 8 9 0 - = ⌫', { 13: 2 }],
  ['QWERTY', 'Tab Q W E R T Y U I O P [ ] \\', { 0: 1.5, 13: 1.5 }],
  ['Home', "Caps A S D F G H J K L ; ' Enter", { 0: 1.75, 12: 2.25 }],
  ['Shift', 'Shift Z X C V B N M , . / Shift', { 0: 2.25, 11: 2.75 }],
  ['Space', 'Ctrl ⌘ Alt Space Alt Fn1 Fn2 Ctrl', { 3: 6.25 }, [0, 2, 3, 6, 9, 10, 11, 12]],
];

const demo = document.querySelector('anne-laser-demo');
if (demo) {
  const view = demo.attachShadow({ mode: 'open' });
  view.innerHTML = `
    <style>
      :host {display:block;margin:1.75rem 0;container-type:inline-size;color-scheme:dark}
      figure {margin:0;background:radial-gradient(ellipse at 50% 20%,#2d293b,#16151b 75%);padding:4cqw 4cqw 3cqw;border-radius:14px;box-shadow:inset 0 1px #ffffff20;user-select:none}
      figcaption,footer {display:flex;justify-content:space-between;align-items:center;gap:10px;color:#c5c2cf;font:500 clamp(12px,2.1cqw,14px)/1.45 var(--sans,system-ui)}
      strong {font-size:1.14em;color:#fff;letter-spacing:-.015em}
      .board {margin:3.7cqw 0 4.5cqw;background:linear-gradient(165deg,#f8f8ff,#bfbdc8);padding:1cqw;border-radius:1.5cqw;box-shadow:0 .8cqw #898792,0 1.5cqw 2.7cqw #0007,inset 0 0 0 1px #fff7}
      button {display:flex;align-items:stretch;border:0;background:none;appearance:none;margin:0;padding:0;width:100%;height:max(5.9cqw,34px);cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
      button:focus-visible {outline:3px solid #9450ff;outline-offset:1px;position:relative;z-index:2}
      .key {position:relative;isolation:isolate;display:grid;place-items:center;min-width:0;margin:.2cqw .16cqw .39cqw;box-shadow:0 .24cqw .25cqw #251d3c80;border-radius:.65cqw;background:linear-gradient(170deg,#fafaff 4%,#c9c7d0 60%,#aaa8b2 92%);font:550 clamp(8px,1.74cqw,14px)/1 var(--sans,system-ui);color:#535060}
      .key::before,.light {position:absolute;content:'';inset:3% 8% 19%;border-radius:.52cqw}
      .key::before {background:linear-gradient(165deg,#f2f1f7,#fff);box-shadow:0 .09cqw .18cqw #54525c50}
      .light {opacity:0;background:var(--tone);box-shadow:0 .5cqw 1.5cqw .48cqw var(--tone)}
      .label {position:relative;margin-bottom:.75cqw}
      .wide {font-size:clamp(7px,1.42cqw,12px)}
      .colors {display:flex;gap:clamp(2px,.45cqw,4px)}
      .colors i {width:clamp(5px,1.55cqw,12px);height:clamp(7px,1.55cqw,12px);border-radius:35%;background:var(--tone)}
      .colors i.next {outline:1px solid #fff;outline-offset:2px}
      @media (hover:hover) {button:hover .key::before {background:#fff}}
      @media (prefers-reduced-motion:no-preference){button:active .key{transform:translateY(.25cqw)}}
      @container (max-width:410px){button{height:40px}figcaption{flex-wrap:wrap;gap:4px 8px}figure{padding:14px 10px}}
    </style>
    <figure>
      <figcaption><strong>Laser Tag</strong><span>Tap a row to send a streak.</span></figcaption>
      <div class="board" role="group" aria-label="Anne Pro 2 lighting demo"></div>
      <footer><span>Next color</span><span class="colors" aria-hidden="true"></span></footer>
    </figure>`;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const swatches = palette.map((color) => {
    const item = document.createElement('i');
    item.style.setProperty('--tone', color);
    view.querySelector('.colors').append(item);
    return item;
  });
  let next = 0;
  swatches[next].classList.add('next');
  for (const [name, legend, widths, columns] of rows) {
    const row = document.createElement('button');
    row.type = 'button';
    row.setAttribute('aria-label', name + ' row, fire a streak');
    const lamps = legend.split(' ').map((key, i) => {
      const cap = document.createElement('span');
      cap.className = 'key' + (key.length > 1 ? ' wide' : '');
      cap.style.flex = String(widths[i] ?? (columns ? 1.25 : 1));
      const label = document.createElement('span');
      label.className = 'label';
      label.textContent = key === 'Space' ? 'ANNE PRO II' : key;
      cap.append(label);
      row.append(cap);
      return { cap, label, column: columns?.[i] ?? (name === 'Shift' && i > 0 ? i + 1 : i) };
    });
    row.addEventListener('click', () => {
      const color = palette[next];
      swatches[next].classList.remove('next');
      next = (next + 1) % palette.length;
      swatches[next].classList.add('next');
      for (const { cap, label, column } of lamps) {
        const light = document.createElement('span');
        light.className = 'light';
        light.style.setProperty('--tone', color);
        cap.insertBefore(light, label);
        const anim = light.animate([{ opacity: 0.86 }, { opacity: 0 }], {
          delay: reduced.matches ? 0 : 34 * column,
          duration: reduced.matches ? 650 : 480,
          easing: 'linear',
        });
        anim.onfinish = anim.oncancel = () => light.remove();
      }
    });
    view.querySelector('.board').append(row);
  }
}
