/* UEB braille sign data.
 *
 * A braille cell is laid out:
 *     1  4
 *     2  5
 *     3  6
 *
 * Every sign is stored as `cells`, an array of cells where each cell is an
 * array of raised dot numbers. That lets a sign span one or more cells
 * (numbers, brackets, contractions) with no special cases.
 *
 * Dot patterns follow the Rules of Unified English Braille (ICEB) and were
 * cross-checked against liblouis UEB tables.
 */
(function () {
  'use strict';

  const one = (label, dots, extra) => Object.assign({ label, cells: [dots] }, extra);
  const many = (label, cells, extra) => Object.assign({ label, cells }, extra);

  /* ---------------------------------------------------------------- letters */
  const LETTER_DOTS = {
    a: [1], b: [1, 2], c: [1, 4], d: [1, 4, 5], e: [1, 5],
    f: [1, 2, 4], g: [1, 2, 4, 5], h: [1, 2, 5], i: [2, 4], j: [2, 4, 5],
    k: [1, 3], l: [1, 2, 3], m: [1, 3, 4], n: [1, 3, 4, 5], o: [1, 3, 5],
    p: [1, 2, 3, 4], q: [1, 2, 3, 4, 5], r: [1, 2, 3, 5], s: [2, 3, 4],
    t: [2, 3, 4, 5], u: [1, 3, 6], v: [1, 2, 3, 6], w: [2, 4, 5, 6],
    x: [1, 3, 4, 6], y: [1, 3, 4, 5, 6], z: [1, 3, 5, 6]
  };
  const letters = Object.keys(LETTER_DOTS).map((ch) =>
    one(ch, LETTER_DOTS[ch], { name: ch.toUpperCase() })
  );

  /* ---------------------------------------------------------------- numbers */
  const DIGITS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'];
  const DIGIT_LETTERS = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j'];
  const NUMERIC_INDICATOR = [3, 4, 5, 6];
  const numbers = DIGITS.map((digit, i) =>
    many(digit, [NUMERIC_INDICATOR, LETTER_DOTS[DIGIT_LETTERS[i]]], {
      name: digit,
      hint: 'Numeric indicator (3-4-5-6) + ' + DIGIT_LETTERS[i]
    })
  );

  /* ------------------------------------------------------------ punctuation */
  const punctuation = [
    one(',', [2], { name: 'comma', accept: [',', 'comma'] }),
    one(';', [2, 3], { name: 'semicolon', accept: [';', 'semicolon'] }),
    one(':', [2, 5], { name: 'colon', accept: [':', 'colon'] }),
    one('.', [2, 5, 6], { name: 'period', accept: ['.', 'period', 'full stop', 'dot'] }),
    one('!', [2, 3, 5], { name: 'exclamation mark', accept: ['!', 'exclamation mark', 'exclamation point', 'exclamation'] }),
    one('?', [2, 3, 6], { name: 'question mark', accept: ['?', 'question mark', 'question'] }),
    one("'", [3], { name: 'apostrophe', accept: ["'", 'apostrophe'] }),
    one('-', [3, 6], { name: 'hyphen', accept: ['-', 'hyphen', 'dash'] }),
    one('\u201c', [2, 3, 6], { name: 'opening quotation mark', accept: ['"', '\u201c', 'quote', 'quotation mark', 'opening quote'] }),
    one('\u201d', [3, 5, 6], { name: 'closing quotation mark', accept: ['"', '\u201d', 'quote', 'quotation mark', 'closing quote'] }),
    many('\u2018', [[6], [2, 3, 6]], { name: 'opening single quote', accept: ["'", '\u2018', 'single quote', 'opening quote'] }),
    many('\u2019', [[6], [3, 5, 6]], { name: 'closing single quote', accept: ["'", '\u2019', 'single quote', 'closing quote'] }),
    many('(', [[5], [1, 2, 6]], { name: 'opening parenthesis', accept: ['(', 'parenthesis', 'open parenthesis', 'left parenthesis'] }),
    many(')', [[5], [3, 4, 5]], { name: 'closing parenthesis', accept: [')', 'parenthesis', 'close parenthesis', 'right parenthesis'] }),
    many('[', [[4, 6], [1, 2, 6]], { name: 'opening square bracket', accept: ['[', 'bracket', 'square bracket', 'open bracket'] }),
    many(']', [[4, 6], [3, 4, 5]], { name: 'closing square bracket', accept: [']', 'bracket', 'square bracket', 'close bracket'] }),
    many('{', [[4, 5, 6], [1, 2, 6]], { name: 'opening brace', accept: ['{', 'brace', 'curly bracket', 'open brace'] }),
    many('}', [[4, 5, 6], [3, 4, 5]], { name: 'closing brace', accept: ['}', 'brace', 'curly bracket', 'close brace'] }),
    many('/', [[4, 5, 6], [3, 4]], { name: 'slash', accept: ['/', 'slash', 'forward slash'] }),
    many('\u2026', [[2, 5, 6], [2, 5, 6], [2, 5, 6]], { name: 'ellipsis', accept: ['...', '\u2026', 'ellipsis', 'dots'] }),
    many('\u2013', [[6], [3, 6]], { name: 'dash', accept: ['\u2013', '-', 'dash', 'en dash'] })
  ];

  /* ---------------------------------------------------------------- symbols */
  const symbols = [
    many('&', [[4], [1, 2, 3, 4, 6]], { name: 'ampersand', accept: ['&', 'ampersand', 'and'] }),
    many('@', [[4], [1]], { name: 'at sign', accept: ['@', 'at', 'at sign'] }),
    many('#', [[4, 5, 6], [1, 4, 5, 6]], { name: 'number sign', accept: ['#', 'number sign', 'hash', 'pound'] }),
    many('%', [[4, 6], [3, 5, 6]], { name: 'percent', accept: ['%', 'percent', 'per cent'] }),
    many('$', [[4], [2, 3, 4]], { name: 'dollar sign', accept: ['$', 'dollar', 'dollar sign'] }),
    many('*', [[5], [3, 5]], { name: 'asterisk', accept: ['*', 'asterisk', 'star'] }),
    many('_', [[4, 6], [3, 6]], { name: 'underscore', accept: ['_', 'underscore', 'underline'] }),
    many('+', [[5], [2, 3, 5]], { name: 'plus sign', accept: ['+', 'plus', 'plus sign'] }),
    many('\u2212', [[5], [3, 6]], { name: 'minus sign', accept: ['-', '\u2212', 'minus', 'minus sign'] }),
    many('\u00d7', [[5], [2, 3, 6]], { name: 'times sign', accept: ['x', '\u00d7', 'times', 'multiply', 'multiplication'] }),
    many('\u00f7', [[5], [3, 4]], { name: 'divided by', accept: ['/', '\u00f7', 'divide', 'divided by', 'division'] }),
    many('=', [[5], [2, 3, 5, 6]], { name: 'equals sign', accept: ['=', 'equals', 'equal', 'equals sign'] }),
    many('\u00b0', [[4, 5], [2, 4, 5]], { name: 'degree sign', accept: ['\u00b0', 'degree', 'degrees'] }),
    many('\u00a9', [[4, 5], [1, 4]], { name: 'copyright sign', accept: ['\u00a9', 'copyright'] })
  ];

  /* ----------------------------------------------------- grade 2 contractions */
  const wordsign = (label, dots, example) =>
    one(label, dots, { name: label, type: 'Alphabetic wordsign', example: example || label });

  // 23 alphabetic wordsigns — one letter standing alone for a word.
  const alphabetic = [
    wordsign('but', [1, 2]), wordsign('can', [1, 4]), wordsign('do', [1, 4, 5]),
    wordsign('every', [1, 5]), wordsign('from', [1, 2, 4]), wordsign('go', [1, 2, 4, 5]),
    wordsign('have', [1, 2, 5]), wordsign('just', [2, 4, 5]), wordsign('knowledge', [1, 3]),
    wordsign('like', [1, 2, 3]), wordsign('more', [1, 3, 4]), wordsign('not', [1, 3, 4, 5]),
    wordsign('people', [1, 2, 3, 4]), wordsign('quite', [1, 2, 3, 4, 5]),
    wordsign('rather', [1, 2, 3, 5]), wordsign('so', [2, 3, 4]), wordsign('that', [2, 3, 4, 5]),
    wordsign('us', [1, 3, 6]), wordsign('very', [1, 2, 3, 6]), wordsign('will', [2, 4, 5, 6]),
    wordsign('it', [1, 3, 4, 6]), wordsign('you', [1, 3, 4, 5, 6]), wordsign('as', [1, 3, 5, 6])
  ];

  // 5 strong contractions + 6 strong wordsigns.
  const strong = [
    one('and', [1, 2, 3, 4, 6], { type: 'Strong contraction', example: 'and' }),
    one('for', [1, 2, 3, 4, 5, 6], { type: 'Strong contraction', example: 'for' }),
    one('of', [1, 2, 3, 5, 6], { type: 'Strong contraction', example: 'of' }),
    one('the', [2, 3, 4, 6], { type: 'Strong contraction', example: 'the' }),
    one('with', [2, 3, 4, 5, 6], { type: 'Strong contraction', example: 'with' })
  ];
  const strongWords = [
    one('child', [1, 6], { type: 'Strong wordsign', example: 'child' }),
    one('shall', [1, 4, 6], { type: 'Strong wordsign', example: 'shall' }),
    one('this', [1, 4, 5, 6], { type: 'Strong wordsign', example: 'this' }),
    one('which', [1, 5, 6], { type: 'Strong wordsign', example: 'which' }),
    one('out', [1, 2, 5, 6], { type: 'Strong wordsign', example: 'out' }),
    one('still', [3, 4], { type: 'Strong wordsign', example: 'still' })
  ];

  // 12 strong groupsigns.
  const strongGroups = [
    one('ch', [1, 6], { type: 'Strong groupsign', example: 'rich' }),
    one('gh', [1, 2, 6], { type: 'Strong groupsign', example: 'sigh' }),
    one('sh', [1, 4, 6], { type: 'Strong groupsign', example: 'fish' }),
    one('th', [1, 4, 5, 6], { type: 'Strong groupsign', example: 'math' }),
    one('wh', [1, 5, 6], { type: 'Strong groupsign', example: 'whip' }),
    one('ed', [1, 2, 4, 6], { type: 'Strong groupsign', example: 'fed' }),
    one('er', [1, 2, 4, 5, 6], { type: 'Strong groupsign', example: 'her' }),
    one('ou', [1, 2, 5, 6], { type: 'Strong groupsign', example: 'loud' }),
    one('ow', [2, 4, 6], { type: 'Strong groupsign', example: 'cow' }),
    one('st', [3, 4], { type: 'Strong groupsign', example: 'mist' }),
    one('ing', [3, 4, 6], { type: 'Strong groupsign', example: 'ring' }),
    one('ar', [3, 4, 5], { type: 'Strong groupsign', example: 'car' })
  ];

  // 6 lower wordsigns.
  const lowerWords = [
    one('be', [2, 3], { type: 'Lower wordsign', example: 'be' }),
    one('enough', [2, 6], { type: 'Lower wordsign', example: 'enough' }),
    one('were', [2, 3, 5, 6], { type: 'Lower wordsign', example: 'were' }),
    one('his', [2, 3, 6], { type: 'Lower wordsign', example: 'his' }),
    one('in', [3, 5], { type: 'Lower wordsign', example: 'in' }),
    one('was', [3, 5, 6], { type: 'Lower wordsign', example: 'was' })
  ];

  // 10 lower groupsigns.
  const lowerGroups = [
    one('be', [2, 3], { type: 'Lower groupsign', example: 'betray' }),
    one('con', [2, 5], { type: 'Lower groupsign', example: 'convey' }),
    one('dis', [2, 5, 6], { type: 'Lower groupsign', example: 'dismal' }),
    one('ea', [2], { type: 'Lower groupsign', example: 'meat' }),
    one('bb', [2, 3], { type: 'Lower groupsign', example: 'rabbit' }),
    one('cc', [2, 5], { type: 'Lower groupsign', example: 'occur' }),
    one('ff', [2, 3, 5], { type: 'Lower groupsign', example: 'taffy' }),
    one('gg', [2, 3, 5, 6], { type: 'Lower groupsign', example: 'foggy' }),
    one('en', [2, 6], { type: 'Lower groupsign', example: 'tent' }),
    one('in', [3, 5], { type: 'Lower groupsign', example: 'pint' })
  ];

  // 33 initial-letter contractions.
  const initial = [
    many('day', [[5], [1, 4, 5]], { type: 'Initial-letter contraction' }),
    many('ever', [[5], [1, 5]], { type: 'Initial-letter contraction' }),
    many('father', [[5], [1, 2, 4]], { type: 'Initial-letter contraction' }),
    many('here', [[5], [1, 2, 5]], { type: 'Initial-letter contraction' }),
    many('know', [[5], [1, 3]], { type: 'Initial-letter contraction' }),
    many('lord', [[5], [1, 2, 3]], { type: 'Initial-letter contraction' }),
    many('mother', [[5], [1, 3, 4]], { type: 'Initial-letter contraction' }),
    many('name', [[5], [1, 3, 4, 5]], { type: 'Initial-letter contraction' }),
    many('one', [[5], [1, 3, 5]], { type: 'Initial-letter contraction' }),
    many('part', [[5], [1, 2, 3, 4]], { type: 'Initial-letter contraction' }),
    many('question', [[5], [1, 2, 3, 4, 5]], { type: 'Initial-letter contraction' }),
    many('right', [[5], [1, 2, 3, 5]], { type: 'Initial-letter contraction' }),
    many('some', [[5], [2, 3, 4]], { type: 'Initial-letter contraction' }),
    many('time', [[5], [2, 3, 4, 5]], { type: 'Initial-letter contraction' }),
    many('under', [[5], [1, 3, 6]], { type: 'Initial-letter contraction' }),
    many('young', [[5], [1, 3, 4, 5, 6]], { type: 'Initial-letter contraction' }),
    many('there', [[5], [2, 3, 4, 6]], { type: 'Initial-letter contraction' }),
    many('character', [[5], [1, 6]], { type: 'Initial-letter contraction' }),
    many('through', [[5], [1, 4, 5, 6]], { type: 'Initial-letter contraction' }),
    many('where', [[5], [1, 5, 6]], { type: 'Initial-letter contraction' }),
    many('ought', [[5], [1, 2, 5, 6]], { type: 'Initial-letter contraction' }),
    many('work', [[5], [2, 4, 5, 6]], { type: 'Initial-letter contraction' }),
    many('upon', [[4, 5], [1, 3, 6]], { type: 'Initial-letter contraction' }),
    many('these', [[4, 5], [2, 3, 4, 6]], { type: 'Initial-letter contraction' }),
    many('those', [[4, 5], [1, 4, 5, 6]], { type: 'Initial-letter contraction' }),
    many('whose', [[4, 5], [1, 5, 6]], { type: 'Initial-letter contraction' }),
    many('word', [[4, 5], [2, 4, 5, 6]], { type: 'Initial-letter contraction' }),
    many('cannot', [[4, 5, 6], [1, 4]], { type: 'Initial-letter contraction' }),
    many('had', [[4, 5, 6], [1, 2, 5]], { type: 'Initial-letter contraction' }),
    many('many', [[4, 5, 6], [1, 3, 4]], { type: 'Initial-letter contraction' }),
    many('spirit', [[4, 5, 6], [2, 3, 4]], { type: 'Initial-letter contraction' }),
    many('their', [[4, 5, 6], [2, 3, 4, 6]], { type: 'Initial-letter contraction' }),
    many('world', [[4, 5, 6], [2, 4, 5, 6]], { type: 'Initial-letter contraction' })
  ];

  // 12 final-letter groupsigns.
  const finalGroups = [
    many('ound', [[4, 6], [1, 4, 5]], { type: 'Final-letter groupsign', example: 'round' }),
    many('ance', [[4, 6], [1, 5]], { type: 'Final-letter groupsign', example: 'dance' }),
    many('sion', [[4, 6], [1, 3, 4, 5]], { type: 'Final-letter groupsign', example: 'mission' }),
    many('less', [[4, 6], [2, 3, 4]], { type: 'Final-letter groupsign', example: 'unless' }),
    many('ount', [[4, 6], [2, 3, 4, 5]], { type: 'Final-letter groupsign', example: 'count' }),
    many('ence', [[5, 6], [1, 5]], { type: 'Final-letter groupsign', example: 'fence' }),
    many('ong', [[5, 6], [1, 2, 4, 5]], { type: 'Final-letter groupsign', example: 'song' }),
    many('ful', [[5, 6], [1, 2, 3]], { type: 'Final-letter groupsign', example: 'useful' }),
    many('tion', [[5, 6], [1, 3, 4, 5]], { type: 'Final-letter groupsign', example: 'nation' }),
    many('ness', [[5, 6], [2, 3, 4]], { type: 'Final-letter groupsign', example: 'illness' }),
    many('ment', [[5, 6], [2, 3, 4, 5]], { type: 'Final-letter groupsign', example: 'moment' }),
    many('ity', [[5, 6], [1, 3, 4, 5, 6]], { type: 'Final-letter groupsign', example: 'city' })
  ];

  // 75 shortforms — abbreviated spellings of common words.
  const SHORTFORM_DATA = [
    ['about', [[1], [1, 2]]], ['above', [[1], [1, 2], [1, 2, 3, 6]]],
    ['according', [[1], [1, 4]]], ['across', [[1], [1, 4], [1, 2, 3, 5]]],
    ['after', [[1], [1, 2, 4]]], ['afternoon', [[1], [1, 2, 4], [1, 3, 4, 5]]],
    ['afterward', [[1], [1, 2, 4], [2, 4, 5, 6]]], ['again', [[1], [1, 2, 4, 5]]],
    ['against', [[1], [1, 2, 4, 5], [3, 4]]], ['also', [[1], [1, 2, 3]]],
    ['almost', [[1], [1, 2, 3], [1, 3, 4]]], ['already', [[1], [1, 2, 3], [1, 2, 3, 5]]],
    ['altogether', [[1], [1, 2, 3], [2, 3, 4, 5]]], ['although', [[1], [1, 2, 3], [1, 4, 5, 6]]],
    ['always', [[1], [1, 2, 3], [2, 4, 5, 6]]], ['because', [[2, 3], [1, 4]]],
    ['before', [[2, 3], [1, 2, 4]]], ['behind', [[2, 3], [1, 2, 5]]],
    ['below', [[2, 3], [1, 2, 3]]], ['beneath', [[2, 3], [1, 3, 4, 5]]],
    ['beside', [[2, 3], [2, 3, 4]]], ['between', [[2, 3], [2, 3, 4, 5]]],
    ['beyond', [[2, 3], [1, 3, 4, 5, 6]]], ['blind', [[1, 2], [1, 2, 3]]],
    ['braille', [[1, 2], [1, 2, 3, 5], [1, 2, 3]]], ['children', [[1, 6], [1, 3, 4, 5]]],
    ['conceive', [[2, 5], [1, 4], [1, 2, 3, 6]]], ['conceiving', [[2, 5], [1, 4], [1, 2, 3, 6], [1, 2, 4, 5]]],
    ['could', [[1, 4], [1, 4, 5]]], ['deceive', [[1, 4, 5], [1, 4], [1, 2, 3, 6]]],
    ['deceiving', [[1, 4, 5], [1, 4], [1, 2, 3, 6], [1, 2, 4, 5]]], ['declare', [[1, 4, 5], [1, 4], [1, 2, 3]]],
    ['declaring', [[1, 4, 5], [1, 4], [1, 2, 3], [1, 2, 4, 5]]], ['either', [[1, 5], [2, 4]]],
    ['first', [[1, 2, 4], [3, 4]]], ['friend', [[1, 2, 4], [1, 2, 3, 5]]],
    ['good', [[1, 2, 4, 5], [1, 4, 5]]], ['great', [[1, 2, 4, 5], [1, 2, 3, 5], [2, 3, 4, 5]]],
    ['herself', [[1, 2, 5], [1, 2, 4, 5, 6], [1, 2, 4]]], ['him', [[1, 2, 5], [1, 3, 4]]],
    ['himself', [[1, 2, 5], [1, 3, 4], [1, 2, 4]]], ['immediate', [[2, 4], [1, 3, 4], [1, 3, 4]]],
    ['its', [[1, 3, 4, 6], [2, 3, 4]]], ['itself', [[1, 3, 4, 6], [1, 2, 4]]],
    ['letter', [[1, 2, 3], [1, 2, 3, 5]]], ['little', [[1, 2, 3], [1, 2, 3]]],
    ['much', [[1, 3, 4], [1, 6]]], ['must', [[1, 3, 4], [3, 4]]],
    ['myself', [[1, 3, 4], [1, 3, 4, 5, 6], [1, 2, 4]]], ['necessary', [[1, 3, 4, 5], [1, 5], [1, 4]]],
    ['neither', [[1, 3, 4, 5], [1, 5], [2, 4]]], ['oneself', [[5], [1, 3, 5], [1, 2, 4]]],
    ['ourselves', [[1, 2, 5, 6], [1, 2, 3, 5], [1, 2, 3, 6], [2, 3, 4]]], ['paid', [[1, 2, 3, 4], [1, 4, 5]]],
    ['perceive', [[1, 2, 3, 4], [1, 2, 4, 5, 6], [1, 4], [1, 2, 3, 6]]], ['perceiving', [[1, 2, 3, 4], [1, 2, 4, 5, 6], [1, 4], [1, 2, 3, 6], [1, 2, 4, 5]]],
    ['perhaps', [[1, 2, 3, 4], [1, 2, 4, 5, 6], [1, 2, 5]]], ['quick', [[1, 2, 3, 4, 5], [1, 3]]],
    ['receive', [[1, 2, 3, 5], [1, 4], [1, 2, 3, 6]]], ['receiving', [[1, 2, 3, 5], [1, 4], [1, 2, 3, 6], [1, 2, 4, 5]]],
    ['rejoice', [[1, 2, 3, 5], [2, 4, 5], [1, 4]]], ['rejoicing', [[1, 2, 3, 5], [2, 4, 5], [1, 4], [1, 2, 4, 5]]],
    ['said', [[2, 3, 4], [1, 4, 5]]], ['should', [[1, 4, 6], [1, 4, 5]]],
    ['such', [[2, 3, 4], [1, 6]]], ['themselves', [[2, 3, 4, 6], [1, 3, 4], [1, 2, 3, 6], [2, 3, 4]]],
    ['thyself', [[1, 4, 5, 6], [1, 3, 4, 5, 6], [1, 2, 4]]], ['today', [[2, 3, 4, 5], [1, 4, 5]]],
    ['together', [[2, 3, 4, 5], [1, 2, 4, 5], [1, 2, 3, 5]]], ['tomorrow', [[2, 3, 4, 5], [1, 3, 4]]],
    ['tonight', [[2, 3, 4, 5], [1, 3, 4, 5]]], ['would', [[2, 4, 5, 6], [1, 4, 5]]],
    ['your', [[1, 3, 4, 5, 6], [1, 2, 3, 5]]], ['yourself', [[1, 3, 4, 5, 6], [1, 2, 3, 5], [1, 2, 4]]],
    ['yourselves', [[1, 3, 4, 5, 6], [1, 2, 3, 5], [1, 2, 3, 6], [2, 3, 4]]]
  ];
  const shortforms = SHORTFORM_DATA.map(([label, cells]) =>
    many(label, cells, { type: 'Shortform' })
  );

  /* -------------------------------------------------------------- grouping */
  const GROUPS = [
    {
      id: 'letters', title: 'Letters', category: 'letters', grade: 1,
      blurb: 'Dots 1-2-4-5 make a to j. Adding dot 3 gives k to t; adding dots 3 and 6 gives u, v, x, y and z. W is the exception.',
      items: letters
    },
    {
      id: 'numbers', title: 'Numbers', category: 'numbers', grade: 1,
      blurb: 'A numeric indicator (dots 3-4-5-6) turns the cells for a to j into the digits 1 to 9 and 0.',
      items: numbers
    },
    {
      id: 'punctuation', title: 'Punctuation', category: 'punctuation', grade: 1,
      blurb: 'The everyday marks. Most are a single cell built from the lower dots 2, 3, 5 and 6.',
      items: punctuation
    },
    {
      id: 'symbols', title: 'Symbols', category: 'symbols', grade: 1,
      blurb: 'Common symbols. Most take a two-cell form: a prefix from the right column plus a root cell.',
      items: symbols
    },
    {
      id: 'c-alpha', title: 'Alphabetic wordsigns', category: 'contractions', grade: 2,
      blurb: 'A single letter standing alone stands for a whole word: b alone is "but", p alone is "people".',
      items: alphabetic
    },
    {
      id: 'c-strong', title: 'Strong contractions', category: 'contractions', grade: 2,
      blurb: 'One cell for a whole word. These five can also be used inside longer words.',
      items: strong
    },
    {
      id: 'c-strongwords', title: 'Strong wordsigns', category: 'contractions', grade: 2,
      blurb: 'One cell for a whole word, used only as that word.',
      items: strongWords
    },
    {
      id: 'c-stronggroups', title: 'Strong groupsigns', category: 'contractions', grade: 2,
      blurb: 'One cell for a common group of letters, used inside words: ch, sh, th, ing and others.',
      items: strongGroups
    },
    {
      id: 'c-lowerwords', title: 'Lower wordsigns', category: 'contractions', grade: 2,
      blurb: 'Cells built only from the lower dots that stand alone for a word.',
      items: lowerWords
    },
    {
      id: 'c-lowergroups', title: 'Lower groupsigns', category: 'contractions', grade: 2,
      blurb: 'Lower-dot cells used inside words. Some share a cell with a punctuation mark; position tells them apart.',
      items: lowerGroups
    },
    {
      id: 'c-initial', title: 'Initial-letter contractions', category: 'contractions', grade: 2,
      blurb: 'Two cells: a dot 5, dots 4-5 or dots 4-5-6 prefix, then the first letter of the word.',
      items: initial
    },
    {
      id: 'c-final', title: 'Final-letter groupsigns', category: 'contractions', grade: 2,
      blurb: 'Two cells: dots 4-6 or 5-6, then a letter. Used after a letter, never at the start of a word.',
      items: finalGroups
    },
    {
      id: 'c-shortforms', title: 'Shortforms', category: 'contractions', grade: 2,
      blurb: 'Abbreviated spellings of 75 common words: "braille" is written b-r-l, "about" is a-b.',
      items: shortforms
    }
  ];

  window.UEB = {
    letters, numbers, punctuation, symbols,
    contractions: { alphabetic, strong, strongWords, strongGroups, lowerWords, lowerGroups, initial, finalGroups, shortforms },
    groups: GROUPS,
    numericIndicator: NUMERIC_INDICATOR
  };
})();
