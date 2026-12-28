// The look of the app: the compass, the drawings on the map and the wording.
// Colours and type are in ship.css. face = fixed part under the dial, dial = part that turns, cap = fixed part on top.
const SHIP = {
  view: '-122 -128 244 250',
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
  // Colours for the map.
  chart: {font: 'Fondamento', land: '#ead7a8', water: '#dbc68f', paper: '#f1e1b9', ink: '#2b1a0d', trail: '#8e1b16', mark: '#a31d15'},
  // The marked X on the dial: a dotted course out to a red cross.
  spot: '<path d="M0-12V-70" stroke="#f4e3b6" stroke-width="6" stroke-linecap="round"/><path d="M0-14V-70" stroke="#a31d15" stroke-width="3.4" stroke-linecap="round" stroke-dasharray=".01 7"/><circle cy="-86" r="13" fill="#f4e3b6" fill-opacity=".85"/><g transform="translate(0-86)scale(.5)"><path d="M-20-17-15-21Q-2-9 20 16L15 20Q2 8-20-17Z" fill="#a31d15" stroke="#a31d15" stroke-width="2.5"/><path d="M19-20 21-15Q6-3-16 21L-21 16Q-6-2 19-20Z" fill="#8e1b16" stroke="#8e1b16" stroke-width="2.5"/></g>',
  // A galleon seen from above, bow up.
  me: '<svg viewBox="-30 -46 60 92" stroke="#2d1a0c" stroke-linejoin="round" stroke-linecap="round"><path d="M0-44V-28" stroke-width="2.4"/><path d="M0-32C10-22 13-6 12 12L9 34Q0 38-9 34L-12 12C-13-6-10-22 0-32Z" fill="#6b4a2a" stroke="#ead7a8" stroke-width="6"/><path d="M0-32C10-22 13-6 12 12L9 34Q0 38-9 34L-12 12C-13-6-10-22 0-32Z" fill="#6b4a2a" stroke-width="2"/><path d="M0-25C6-18 8-5 7.5 12L6 24H-6L-7.5 12C-8-5-6-18 0-25Z" fill="#b3905e" stroke-width="1"/><path d="M-6 28H6" stroke="#f3d588" stroke-width="2.5"/><path d="M-15-9Q0-33 15-9Q0-15-15-9ZM-20 9Q0-20 20 9Q0 1-20 9ZM-14 25Q0 3 14 25Q0 19-14 25Z" fill="#fbf0d0" stroke-width="1.6"/><path d="M-1.2 27V38M-1.2 38 6 41-1.2 44" fill="#a31d15" stroke="#a31d15" stroke-width="1.4"/></svg>',
  cross: '<svg viewBox="-28 -28 56 56"><g fill="#f3e2b4" stroke="#f3e2b4" stroke-width="7" stroke-linejoin="round"><path d="M-20-17-15-21Q-2-9 20 16L15 20Q2 8-20-17Z"/><path d="M19-20 21-15Q6-3-16 21L-21 16Q-6-2 19-20Z"/></g><path d="M-20-17-15-21Q-2-9 20 16L15 20Q2 8-20-17Z" fill="#a31d15"/><path d="M19-20 21-15Q6-3-16 21L-21 16Q-6-2 19-20Z" fill="#8e1b16"/></svg>',
  rose: `<svg viewBox="-34 -34 68 68">${[45, 135, 225, 315].map(a => `<path d="M0 0V-19L4-4Z M0 0V-19L-4-4Z" transform="rotate(${a})" fill="#1f4a55" stroke="#2d1a0c" stroke-width=".6"/>`).join('')}${[90, 180, 270, 0].map(a => `<g transform="rotate(${a})" stroke="#2d1a0c" stroke-width=".7"><path d="M0 0V-28L-5-5Z" fill="#f1deae"/><path d="M0 0V-28L5-5Z" fill="${a ? '#2d1a0c' : '#8e1b16'}"/></g>`).join('')}<path d="M0-33 3.5-27H-3.500Z" fill="#8e1b16"/></svg>`,
  words: {idle: 'No treasure marked', how: 'Mark one, or press and hold on the chart.', mark: 'Mark the X', move: 'Move the X', tap: 'Tap where the treasure lies', set: 'X marks the spot', start: 'Set sail to see your ship.', cast: 'Set sail', found: 'Treasure found!', foundSub: 'You stand upon the X.', trail: 'Sailed', noTrail: 'No voyage yet', wipe: 'Wipe your voyage from the chart?'},
};
