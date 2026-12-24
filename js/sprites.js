(function (PR) {
  'use strict';

  function makeSprite(rows, palette) {
    var w = 0;
    for (var i = 0; i < rows.length; i++) {
      if (rows[i].length > w) w = rows[i].length;
    }
    var h = rows.length;
    var c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    var g = c.getContext('2d');
    for (var y = 0; y < h; y++) {
      var row = rows[y];
      for (var x = 0; x < row.length; x++) {
        var color = palette[row[x]];
        if (color) {
          g.fillStyle = color;
          g.fillRect(x, y, 1, 1);
        }
      }
    }
    return c;
  }

  var heroPal = {
    H: '#6b442b', h: '#d9a05b', S: '#f2c398', E: '#241a2e',
    R: '#e8443f', r: '#a82830', T: '#2f9b96', t: '#1e5f68',
    P: '#4b3e63', B: '#2a2130'
  };

  var head = [
    '.....HHHHH.....',
    '....HHHHHHH....',
    '...HHHHHHHHH...',
    '....hhhhhhh....',
    '.....SSSSS.....',
    '....SSESES.....',
    '....SSSSSS.....',
    '...RRRRRRRR....',
    '..RRR.TTTTT....',
    '...RR.TTTTt....',
    '......TTTTt....',
    '......PPPP.....'
  ];

  var legSets = [
    [
      '.....PP..PP....',
      '....PP....PP...',
      '...PP......PP..',
      '...BB......BB..',
      '..BBB......BB..',
      '...............'
    ],
    [
      '......PPPP.....',
      '.....PP..PP....',
      '....PP....PP...',
      '....BB....BB...',
      '...BBB....BBB..',
      '...............'
    ],
    [
      '....PP...PP....',
      '...PP.....PP...',
      '..PP.......PP..',
      '..BB.......BB..',
      '.BBB.......BBB.',
      '...............'
    ],
    [
      '.....PP..PP....',
      '.....PP..PP....',
      '....PP....PP...',
      '....BB....BB...',
      '....BBB..BBB...',
      '...............'
    ]
  ];

  var scarfTails = [
    ['..RRRR..TTTT....', '...RR.TTTTt....', '......TTTTt....'],
    ['...RRR.TTTTT....', '...RR.TTTTt....', '......TTTTt....'],
    ['.RRRRR..TTTT....', '..RRR.TTTTt....', '......TTTTt....'],
    ['..RRR..TTTTT....', '...RR.TTTTt....', '......TTTTt....']
  ];

  var runFrames = legSets.map(function (legs, i) {
    return makeSprite(head.slice(0, 7).concat(scarfTails[i]).concat(legs), heroPal);
  });

  var jumpFrame = makeSprite([
    '.....HHHHH.....',
    '....HHHHHHH....',
    '...HHHHHHHHH...',
    '....hhhhhhh....',
    '.....SSSSS.....',
    '....SSESES.....',
    '....SSSSSS.....',
    '..RRRRRRRR.....',
    '.RRR..TTTTT....',
    '..R...TTTTt....',
    '.....TTTTt.....',
    '.....PPPP......',
    '....PP.PP......',
    '...BB...BB.....',
    '..BBB...BBB....',
    '...............',
    '...............',
    '...............'
  ], heroPal);

  var fallFrame = makeSprite([
    '.....HHHHH.....',
    '....HHHHHHH....',
    '...HHHHHHHHH...',
    '....hhhhhhh....',
    '.....SSSSS.....',
    '....SSESES.....',
    '....SSSSSS.....',
    '....RRRRRR.....',
    '...RR.TTTTT....',
    '......TTTTt....',
    '.....TTTTT.....',
    '.....PPPP......',
    '....PP..PP.....',
    '...BB....BB....',
    '..BBB....BBB...',
    '...............',
    '...............',
    '...............'
  ], heroPal);

  var slideFrame = makeSprite([
    '..................',
    '..HHHHH...........',
    '.HHHHHhhSSSS......',
    '..hhhhSSESES......',
    '..RRRRRRRRTTT.....',
    '.RRr..RRr.TTTtBB..',
    '..BBBBBBBB.BBBB...',
    '..................'
  ], heroPal);

  var cactusPal = { G: '#46a35c', g: '#246b42', d: '#174a33', F: '#f4d36b' };
  var cactusTall = makeSprite([
    '.....Gg.....',
    '.....Gg.....',
    '.Gg..Gg.....',
    '.Gg..Gg..Gg.',
    '.Gg..Gg..Gg.',
    '.Gg..GgggGg.',
    '.GgggGGGGGGg',
    '..ggGGGGGGg.',
    '.....Gg.....',
    '.....Gg.....',
    '.....Gg.....',
    '.....Gg.....',
    '.....Gg.....',
    '.....Gg.....',
    '...GGGGGG...',
    '...dddddd...',
    '............',
    '............'
  ], cactusPal);

  var cactusShort = makeSprite([
    '....Gg....',
    '.G..Gg....',
    '.G..Gg.G..',
    '.G..Gg.G..',
    '.GggGGGGg.',
    '..gGGGGg..',
    '....Gg....',
    '....Gg....',
    '....Gg....',
    '....Gg....',
    '...GGGG...',
    '...dddd...',
    '..........',
    '..........'
  ], cactusPal);

  var rockPal = { K: '#3a3348', L: '#786c82', D: '#241f30', M: '#9d90a6' };
  var rock = makeSprite([
    '..............',
    '....MMMM......',
    '..KKLLLLLKK...',
    '.KLLLLLLLLKK..',
    'KLLLKLLLLLLK..',
    'KLLLLLLLLLLK..',
    '.KKLLLLLLKK...',
    '..DDDDDDDD....',
    '..............'
  ], rockPal);

  var signPal = { W: '#b07b4f', w: '#6f472d', N: '#f2d9a0', D: '#3a2330' };
  var sign = makeSprite([
    '.....W.......',
    '.....W.......',
    '..NNNNNNNN...',
    '.NwwwwwwwwN..',
    '.NwDDDDDDwN..',
    '.NwDDDDDDwN..',
    '.NwwwwwwwwN..',
    '..NNNNNNNN...',
    '.....W.......',
    '.....W.......',
    '....www......',
    '.............'
  ], signPal);

  var birdPal = { B: '#8c3d70', b: '#54244c', W: '#f0a6c4', Y: '#ffd24a', E: '#241a2e' };
  var birdUp = makeSprite([
    '................',
    '.....BBBB.......',
    '..WW.BBBBB......',
    '.WWW.BBBBBBY....',
    '..WW.BBBBEYY....',
    '.....bbbbb......',
    '......b.b.......',
    '................'
  ], birdPal);

  var birdDown = makeSprite([
    '................',
    '.....BBBB.......',
    '.....BBBBBY.....',
    '.....BBBEYY.....',
    '.....bbbbb......',
    '..WW..b.b.......',
    '.WWW............',
    '..WW............'
  ], birdPal);

  var coinPal = { Y: '#ffd24a', y: '#d99b28', W: '#fff6c2' };
  var coinFrames = [
    makeSprite([
      '..YYYY..',
      '.YyWWyY.',
      'YyW..WyY',
      'YyW..WyY',
      'YyW..WyY',
      'YyW..WyY',
      '.YyWWyY.',
      '..YYYY..'
    ], coinPal),
    makeSprite([
      '...YY...',
      '..YyyY..',
      '.YyWWyY.',
      '.Yy..yY.',
      '.Yy..yY.',
      '.YyWWyY.',
      '..YyyY..',
      '...YY...'
    ], coinPal),
    makeSprite([
      '........',
      '...YY...',
      '...Yy...',
      '...Yy...',
      '...Yy...',
      '...Yy...',
      '...YY...',
      '........'
    ], coinPal)
  ];
  coinFrames.push(coinFrames[1]);

  var puPal = {
    B: '#4fb8ff', b: '#2472b8', W: '#e8f8ff',
    R: '#e8443f', r: '#8f232a', S: '#c9d4e0', s: '#6a768a',
    P: '#9b5de5', p: '#5a2a96', Y: '#ffd24a', E: '#241a2e'
  };

  var shield = makeSprite([
    '..BBBBBBBB..',
    '.BWWBBBBBBB.',
    '.BWBBBBBBbB.',
    '.BBBBBBBBbB.',
    '.BBBBBBBBbB.',
    '..BBBBBBbB..',
    '...BBBBbB...',
    '....BBbB....',
    '.....Bb.....',
    '............'
  ], puPal);

  var magnet = makeSprite([
    '..SSRRRRSS..',
    '.SssRRRRssS.',
    '.ss.RRRR.ss.',
    '.s..R..R..s.',
    '.s..R..R..s.',
    '.s..R..R..s.',
    '.s..R..R..s.',
    '..s.R..R.s..',
    '............',
    '............'
  ], puPal);

  var double = makeSprite([
    '..PPPPPPPP..',
    '.PYYPPPPYYP.',
    '.PYPYPPYPYP.',
    '.PPPPPPPPPP.',
    '.PPPPYYPPPP.',
    '.PPPYYPPPPP.',
    '.PPPYYPPPPP.',
    '.PPPPPPPPPP.',
    '..pppppppp..',
    '............'
  ], puPal);

  var GLYPHS = {
    '0': [0x0E, 0x11, 0x13, 0x15, 0x19, 0x11, 0x0E],
    '1': [0x04, 0x0C, 0x04, 0x04, 0x04, 0x04, 0x0E],
    '2': [0x0E, 0x11, 0x01, 0x02, 0x04, 0x08, 0x1F],
    '3': [0x1F, 0x02, 0x04, 0x06, 0x01, 0x11, 0x0E],
    '4': [0x02, 0x06, 0x0A, 0x12, 0x1F, 0x02, 0x02],
    '5': [0x1F, 0x10, 0x1E, 0x01, 0x01, 0x11, 0x0E],
    '6': [0x06, 0x08, 0x10, 0x1E, 0x11, 0x11, 0x0E],
    '7': [0x1F, 0x01, 0x02, 0x04, 0x08, 0x08, 0x08],
    '8': [0x0E, 0x11, 0x11, 0x0E, 0x11, 0x11, 0x0E],
    '9': [0x0E, 0x11, 0x11, 0x0F, 0x01, 0x02, 0x0C],
    'A': [0x0E, 0x11, 0x11, 0x1F, 0x11, 0x11, 0x11],
    'B': [0x1E, 0x11, 0x11, 0x1E, 0x11, 0x11, 0x1E],
    'C': [0x0E, 0x11, 0x10, 0x10, 0x10, 0x11, 0x0E],
    'D': [0x1E, 0x11, 0x11, 0x11, 0x11, 0x11, 0x1E],
    'E': [0x1F, 0x10, 0x10, 0x1E, 0x10, 0x10, 0x1F],
    'F': [0x1F, 0x10, 0x10, 0x1E, 0x10, 0x10, 0x10],
    'G': [0x0E, 0x11, 0x10, 0x17, 0x11, 0x11, 0x0F],
    'H': [0x11, 0x11, 0x11, 0x1F, 0x11, 0x11, 0x11],
    'I': [0x0E, 0x04, 0x04, 0x04, 0x04, 0x04, 0x0E],
    'J': [0x07, 0x02, 0x02, 0x02, 0x12, 0x12, 0x0C],
    'K': [0x11, 0x12, 0x14, 0x18, 0x14, 0x12, 0x11],
    'L': [0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x1F],
    'M': [0x11, 0x1B, 0x15, 0x15, 0x11, 0x11, 0x11],
    'N': [0x11, 0x19, 0x15, 0x13, 0x11, 0x11, 0x11],
    'O': [0x0E, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0E],
    'P': [0x1E, 0x11, 0x11, 0x1E, 0x10, 0x10, 0x10],
    'Q': [0x0E, 0x11, 0x11, 0x11, 0x15, 0x12, 0x0D],
    'R': [0x1E, 0x11, 0x11, 0x1E, 0x14, 0x12, 0x11],
    'S': [0x0F, 0x10, 0x10, 0x0E, 0x01, 0x01, 0x1E],
    'T': [0x1F, 0x04, 0x04, 0x04, 0x04, 0x04, 0x04],
    'U': [0x11, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0E],
    'V': [0x11, 0x11, 0x11, 0x11, 0x11, 0x0A, 0x04],
    'W': [0x11, 0x11, 0x11, 0x15, 0x15, 0x1B, 0x11],
    'X': [0x11, 0x11, 0x0A, 0x04, 0x0A, 0x11, 0x11],
    'Y': [0x11, 0x11, 0x0A, 0x04, 0x04, 0x04, 0x04],
    'Z': [0x1F, 0x01, 0x02, 0x04, 0x08, 0x10, 0x1F],
    ' ': [0, 0, 0, 0, 0, 0, 0],
    ':': [0, 0x04, 0x04, 0, 0x04, 0x04, 0],
    '.': [0, 0, 0, 0, 0, 0x0C, 0x0C],
    '-': [0, 0, 0, 0x1F, 0, 0, 0],
    '!': [0x04, 0x04, 0x04, 0x04, 0x04, 0, 0x04],
    '/': [0x01, 0x01, 0x02, 0x04, 0x08, 0x10, 0x10],
    '+': [0, 0x04, 0x04, 0x1F, 0x04, 0x04, 0],
    '*': [0, 0x0A, 0x04, 0x1F, 0x04, 0x0A, 0],
    'X2': [0, 0, 0, 0, 0, 0, 0]
  };

  function drawText(ctx, text, x, y, scale, color, shadow) {
    var str = String(text).toUpperCase();
    var s = scale || 1;
    var cursor = Math.round(x);
    var top = Math.round(y);
    for (var i = 0; i < str.length; i++) {
      var glyph = GLYPHS[str[i]] || GLYPHS[' '];
      for (var row = 0; row < 7; row++) {
        var bits = glyph[row];
        if (!bits) continue;
        for (var col = 0; col < 5; col++) {
          if (bits & (16 >> col)) {
            var px = cursor + col * s;
            var py = top + row * s;
            if (shadow) {
              ctx.fillStyle = shadow;
              ctx.fillRect(px + s, py + s, s, s);
            }
            ctx.fillStyle = color;
            ctx.fillRect(px, py, s, s);
          }
        }
      }
      cursor += 6 * s;
    }
  }

  function textWidth(text, scale) {
    return Math.max(0, String(text).length * 6 * (scale || 1) - (scale || 1));
  }

  PR.sprites = {
    heroRun: runFrames,
    heroJump: jumpFrame,
    heroFall: fallFrame,
    heroSlide: slideFrame,
    cactusTall: cactusTall,
    cactusShort: cactusShort,
    rock: rock,
    sign: sign,
    birdUp: birdUp,
    birdDown: birdDown,
    coin: coinFrames,
    shield: shield,
    magnet: magnet,
    double: double
  };
  PR.drawText = drawText;
  PR.textWidth = textWidth;
})(window.PR = window.PR || {});
