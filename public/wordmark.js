// The name of the site as a drawing, letter by letter: each is a line in a box 27.2 high, [how much room it takes, path].
// index.html has "Metropolitano" ready, so it is there from the first paint. A name with a letter that isn't drawn here shows as text.
window.Wordmark = (() => {
  const R = 'M0 20V12a4 4 0 0 1 4-4h1.4', S = 'M9 8H3.1a3 3 0 0 0 0 6h2.8a3 3 0 0 1 0 6H0';
  const LETTERS = {
    M: [18.4, 'M0 20V3L6.7 12.6L13.4 3V20'], T: [14, 'M0 3H13.4M6.7 3V20'],
    a: [15, 'M10 20V12a4 4 0 0 0-4-4H4a4 4 0 0 0-4 4v4a4 4 0 0 0 4 4h6'], e: [15, 'M0 14.2h10V12a4 4 0 0 0-4-4H4a4 4 0 0 0-4 4v4a4 4 0 0 0 4 4h5'],
    i: [5.2, 'M0 8V20M0 3V3.1'], l: [5.2, 'M0 3V20'], n: [15, 'M0 20V12a4 4 0 0 1 4-4h2a4 4 0 0 1 4 4v8'],
    o: [15, 'M4 8h2a4 4 0 0 1 4 4v4a4 4 0 0 1-4 4H4a4 4 0 0 1-4-4v-4a4 4 0 0 1 4-4z'], p: [15, 'M0 25.6V12a4 4 0 0 1 4-4h2a4 4 0 0 1 4 4v4a4 4 0 0 1-4 4H0'],
    r: [9.3, R], s: [14, S], t: [9.5, 'M0 3.4V16a4 4 0 0 0 4 4h1.6M0 8h5.6']
  };
  // the drawing, or '' when a letter is missing
  return name => {
    if (![...name].every(c => LETTERS[c])) return '';
    let x = 1.5;
    const drawn = [...name].map(c => { const [room, d] = LETTERS[c], at = +x.toFixed(1); x += room; return `<path d="${d}" transform="translate(${at})"/>`; }).join('');
    return `<svg viewBox="0 0 ${+(x - 3.5).toFixed(1)} 27.2" fill="none" stroke="currentColor" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${drawn}</svg>`;
  };
})();
