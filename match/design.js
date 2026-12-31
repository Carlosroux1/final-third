// Small, labelled illustrations for the match controls and the three fictional clubs.
globalThis.FTDesign = (() => {
  const clubs = [
    {
      name: 'Rovers',
      color: '#ff595d',
      kit: 'Red',
      deck: [0, 5, 6, 9],
      style: 'Crosses',
      summary: 'Get wide and cross to Valença.',
    },
    {
      name: 'City',
      color: '#7da9ff',
      kit: 'Navy',
      deck: [1, 4, 7, 11],
      style: 'Speed',
      summary: 'Send Chisala behind the back line.',
    },
    {
      name: 'Athletic',
      color: '#c38cff',
      kit: 'Purple',
      deck: [2, 3, 8, 10],
      style: 'Dribbling',
      summary: 'Beat a defender and curl a shot inside.',
    },
  ];
  const symbols = {
    next: 'M4 12h16m-7-7 7 7-7 7',
    back: 'M20 12H4m7-7-7 7 7 7',
    down: 'm6 9 6 6 6-6',
    check: 'm4 12 5 5L20 6',
    swap: 'M3 8h17m-4-4 4 4-4 4m5 4H4m4-4-4 4 4 4',
    cpu: 'M4 4h16q2 0 2 2v9q0 2-2 2H4q-2 0-2-2V6q0-2 2-2Zm8 13v4m-5 0h10M6 10h4m-2-2v4m7-1h.1m2.9-2h.1',
    duo: 'M5 8a3 3 0 1 1 6 0 3 3 0 1 1-6 0M1 20v-1a7 6 0 0 1 14 0v1m1-15a3 3 0 0 1 0 6m1 3q5 1 5 6',
    daily: 'M4 5h16v16H4zM4 10h16M8 3v4m8-4v4m-7 8 2 2 4-4',
    train: 'M3 21h18M5 20 10 4h4l5 16M8 10h8M6 16h12',
    free: 'M3 5h18v14H3zM12 5v14M9 12a3 3 0 1 1 6 0 3 3 0 1 1-6 0M3 9h3v6H3m18-6h-3v6h3',
    pass: 'M2 17a3 3 0 1 1 6 0 3 3 0 1 1-6 0M10 14l11-9M14 5h7v7',
    run: 'M14 4a1.7 1.7 0 1 1 3.4 0 1.7 1.7 0 1 1-3.4 0M5 12l3-4 5-1 3 5h5M13 7l-3 7 5 2v6M10 14l-3 5H2',
    carry: 'M3 18a3 3 0 1 0 6 0 3 3 0 1 0-6 0M3 6h5m-4 4h2M11 14q6 0 3-5t4-4h3m-3-3 3 3-3 3',
    shoot:
      'M4 12a8 8 0 1 1 16 0 8 8 0 1 1-16 0M12 1v6m0 10v6M1 12h6m10 0h6M11 12a1 1 0 1 0 2 0 1 1 0 1 0-2 0',
    hold: 'm12 2 9 4-1 8q-2 5-8 8-6-3-8-8L3 6Zm-3 9 2 2 4-5',
    track: 'M3 18 17 4m-6 0h6v6M9 21 21 9m-6 0h6v6',
    press: 'M3 3l5 5m-5 0h5V3m13 0-5 5m5 0h-5V3M3 21l5-5m-5 0h5v5m13 0-5-5m5 0h-5v5',
    rush: 'M2 19V6h10v13M7 12h15m-5-5 5 5-5 5',
    ball: 'M2 12a10 10 0 1 0 20 0 10 10 0 1 0-20 0m10-5 5 4-2 5H9l-2-5zM12 7V2m5 9 5-1m-7 6 3 4M9 16l-3 4m1-9-5-1',
    info: 'M2 12a10 10 0 1 0 20 0 10 10 0 1 0-20 0M12 11v6m0-10v.2',
    replay: 'M3 10a9 9 0 1 1 1 7M3 4v6h6m1 0v5l5-2.5Z',
    close: 'M5 5l14 14M19 5 5 19',
  };
  function icon(key) {
    return (
      '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="' +
      symbols[key] +
      '"/></svg>'
    );
  }
  function crest(i) {
    const badges = [
      '<path fill="#ee3447" d="M5 5h38v22Q38 40 24 46 10 40 5 27Z"/><path fill="#fff5de" d="m6 23 18-13 18 13v7L24 18 6 30Zm5 10 13-9 13 9-4 4-9-6-9 6Z"/>',
      '<circle cx="24" cy="24" r="21" fill="#243d89" stroke="#84c7ff" stroke-width="3"/><path fill="#eefbff" d="m9 16 10 4 5-10 5 10 10-4-5 13H14Zm7 17h16l-8 5Z"/>',
      '<path d="M3 12 24 2l21 10-3 20-18 14L6 32Z" fill="#8647ca" stroke="#c698ff" stroke-width="2"/><path fill="#fff3ff" d="M10 31 24 9l14 22h-7l-7-11-7 11Zm9 4 5-8 5 8-5 4Z"/>',
    ];
    return '<svg class="badge" viewBox="0 0 48 48" aria-hidden="true">' + badges[i] + '</svg>';
  }
  return { clubs, icon, crest };
})();
