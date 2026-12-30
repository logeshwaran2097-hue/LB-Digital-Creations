'use strict';
(function (root, factory) {
  const seasonAt = factory();
  if (typeof module === 'object' && module.exports) module.exports = seasonAt;
  if (!root || !root.document) return;
  const doc = root.document;
  const labels = {new_year: 'Happy New Year 2027', pongal: 'Happy Pongal'};
  let previous = null;
  function refresh() {
    const season = seasonAt(new Date());
    if (season === previous) return;
    previous = season;
    doc.documentElement.dataset.brandSeason = season;
    for (const mark of doc.querySelectorAll('[data-seasonal-brand]')) {
      const title = mark.dataset.seasonalBrand;
      mark.setAttribute('aria-label', title + (labels[season] ? ', ' + labels[season] : ''));
    }
  }
  refresh();
  root.setInterval(refresh, 60000);
  root.addEventListener('pageshow', refresh);
  doc.addEventListener('visibilitychange', () => { if (!doc.hidden) refresh(); });
})(typeof window === 'undefined' ? null : window, function () {
  // Midnight IST = 18:30 UTC on previous day. End dates are exclusive.
  const windows = Object.freeze([
    Object.freeze({theme:'new_year', start:Date.UTC(2026,11,28,18,30), end:Date.UTC(2027,0,8,18,30)}),
    Object.freeze({theme:'pongal', start:Date.UTC(2027,0,8,18,30), end:Date.UTC(2027,0,17,18,30)})
  ]);
  return function seasonAt(value) {
    const epoch = value instanceof Date ? value.getTime() : Number(value);
    if (!Number.isFinite(epoch)) return 'everyday';
    return windows.find(w => epoch >= w.start && epoch < w.end)?.theme || 'everyday';
  };
});
