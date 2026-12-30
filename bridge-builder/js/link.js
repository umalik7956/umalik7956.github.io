// Packs a bridge into a short piece of text for a link, and reads it back.
// Each member takes five characters: both ends in grid steps, then material and size.
(function (root) {
  'use strict';
  const M = typeof module !== 'undefined' && module.exports ? require('./mechanics.js') : root.Mechanics;

  const SIGNS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', SHIFT = 16;
  const mats = Object.keys(M.MATERIALS);

  function pack(level, design) {
    const place = n => SIGNS[n / level.grid + SHIFT];
    return level.id + '.' + design.map(d => place(d.ax) + place(d.ay) + place(d.bx) + place(d.by) + SIGNS[mats.indexOf(d.mat) * 3 + d.size]).join('');
  }

  // Returns { level, design }, or null if the text makes no sense. The rules still have to check the members.
  function unpack(levels, text) {
    const [id, body, more] = String(text).split('.'), level = levels.find(l => l.id === id);
    if (!level || !body || more !== undefined || body.length % 5 || body.length > 2000) return null;
    const design = [];
    for (let i = 0; i < body.length; i += 5) {
      const n = [...body.slice(i, i + 5)].map(c => SIGNS.indexOf(c));
      const mat = mats[Math.floor(n[4] / 3)];
      if (n.includes(-1) || !mat) return null;
      const [ax, ay, bx, by] = n.map(v => (v - SHIFT) * level.grid);
      design.push({ ax, ay, bx, by, mat, size: n[4] % 3 });
    }
    return { level, design };
  }

  const api = { pack, unpack };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.Link = api;
})(typeof window !== 'undefined' ? window : globalThis);
