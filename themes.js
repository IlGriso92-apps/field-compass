// Themes. Each entry draws its own dial; its colours and type live in themes.css under [data-skin=name].
// face = fixed part under the dial, dial = part that turns, cap = fixed part on top.
// id keeps gradient names unique when a dial is drawn more than once.
const THEMES = {
  modern: {
    name: 'Modern', about: 'Clean and high contrast', bar: ['#f6c800', '#0c3135'], view: '-110 -114 220 224',
    // Keeps the menu preview in its own colours while another theme is active.
    preview: '--ink:light-dark(#15150f,#eef5f3);--soft:light-dark(#5a594c,#a5bfbc);--dial:light-dark(#fff,#123f44);--north:light-dark(#d3202a,#ff6b61);font-family:Roboto,system-ui,sans-serif',
    face: () => '<circle r="106" fill="var(--dial)" stroke="var(--ink)" stroke-width="3"/>',
    dial() {
      let s = '';
      for(let a=0;a<360;a+=5){const m=a%30===0;s+=`<path d="M0-100V${m?-88:-94}" transform="rotate(${a})" stroke="var(--ink)" stroke-width="${m?2.5:1}"/>`;
       if(m&&a%90)s+=`<text transform="rotate(${a})" y="-74" text-anchor="middle" font-size="11" fill="var(--soft)">${a}</text>`}
      ['N','E','S','W'].forEach((c,i)=>s+=`<text transform="rotate(${i*90})" y="-64" text-anchor="middle" font-size="25" font-weight="800" fill="var(--${i?'ink':'north'})">${c}</text>`);
      s+='<path d="M0-54 11 0H-11Z" fill="var(--north)"/><path d="M0 54 11 0H-11Z" fill="var(--soft)"/>';
      return s;
    },
    cap: () => '<path d="M0-97 -8-113H8Z" fill="var(--ink)"/><circle r="4" fill="var(--ink)"/>',
  },
  ship: {
    name: 'Ship', about: 'Brass, parchment and a ship’s log', bar: ['#e4cc97', '#1f130b'], view: '-122 -128 244 250',
    face: id => `<defs><linearGradient id="${id}br" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f3d588"/><stop offset=".35" stop-color="#b17a28"/><stop offset=".6" stop-color="#7a4b14"/><stop offset="1" stop-color="#dba94a"/></linearGradient><linearGradient id="${id}br2" x1="1" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#f3d588"/><stop offset=".5" stop-color="#8a5719"/><stop offset="1" stop-color="#4f2e0b"/></linearGradient><radialGradient id="${id}pa"><stop offset=".5" stop-color="#f4e3b6"/><stop offset="1" stop-color="#cfa863"/></radialGradient></defs><circle cx="3" cy="5" r="117" fill="#0005"/><circle r="117" fill="url(#${id}br)" stroke="#3b210a" stroke-width="1.5"/><circle r="106" fill="url(#${id}br2)"/><circle r="102" fill="url(#${id}pa)" stroke="#3b210a" stroke-width="1.2"/>` + [45,135,225,315].map(a => `<circle transform="rotate(${a})" cy="-111.5" r="2.6" fill="#f3d588" stroke="#3b210a" stroke-width=".8"/>`).join(''),
    dial() {
      let s = '';
      const I='#2d1a0c',P='#f1deae',path=(d,x)=>`<path d="${d}" ${x}/>`;
      for(let a=0;a<360;a+=5){const m=a%30===0;s+=path(`M0-100V${a%90===0?-95:m?-91:a%10?-95:-93}`,`transform="rotate(${a})" stroke="${I}" stroke-width="${m?2:.8}"`);
       if(m&&a%90)s+=`<text transform="rotate(${a})" y="-80.5" text-anchor="middle" font-size="9.5" fill="${I}">${a}</text>`}
      s+=`<circle r="77" fill="none" stroke="${I}" stroke-width=".7"/><circle r="40" fill="none" stroke="${I}" stroke-width="2.2"/><circle r="36.5" fill="none" stroke="${I}" stroke-width=".7"/>`;
      // Each star point has a light and a dark half, as on old charts.
      const point=(a,r,w,c)=>`<g transform="rotate(${a})" stroke="${I}" stroke-width=".7" stroke-linejoin="round">${path(`M0 0V${-r}L${-w}${-w*1.1}Z`,`fill="${P}"`)}${path(`M0 0V${-r}L${w}${-w*1.1}Z`,`fill="${c}"`)}</g>`;
      for(let a=22.5;a<360;a+=45)s+=point(a,52,6,'#a9762c');
      for(let a=45;a<360;a+=90)s+=point(a,62,9,'#1f4a55');
      for(let a=0;a<360;a+=90)s+=point(a,74,12,a?I:'#8e1b16');
      ['E','S','W'].forEach((c,i)=>s+=`<text transform="rotate(${i*90+90})" y="-79.5" text-anchor="middle" font-size="17" fill="${I}">${c}</text>`);
      s+=path('M0-99C5-93 5-88 2.2-83H5C5-88 13-92 13-85 13-81 9-80 8-83 7-79 4-79 2.5-79L4-74H-4L-2.5-79C-4-79-7-79-8-83-9-80-13-81-13-85-13-92-5-88-5-83H-2.2C-5-88-5-93 0-99Z','fill="#8e1b16" stroke="#2d1a0c" stroke-width=".6"');
      return s;
    },
    cap: id => `<path d="M0-99 -8-124Q0-119 8-124Z" fill="#8e1b16" stroke="#3b210a" stroke-width="1.2"/><circle r="6.5" fill="url(#${id}br)" stroke="#3b210a"/><circle r="1.6" fill="#3b210a"/>`,
  },
};
const FIRST_THEME = 'modern';
// Runs before the page draws, so the saved theme shows without a flash.
{
  let t;
  try { t = JSON.parse(localStorage.fieldCompass || '{}').theme; } catch {}
  document.documentElement.dataset.skin = Object.hasOwn(THEMES, t) ? t : FIRST_THEME;
}
