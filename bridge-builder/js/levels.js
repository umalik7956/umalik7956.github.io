// The places to bridge. Coordinates in m: x = 0 is the left bank, y = 0 the road.
// stars: highest cost in € for two and for three stars.
(function (root) {
  'use strict';

  // One drawing is one of two equal girders, so each axle counts with half its weight
  const axle = (at, tonnes) => ({ at, load: tonnes * 9.81 / 2 });

  const VEHICLES = {
    small: { name: 'Small truck', tonnes: 7.5, look: 'truck', axles: [axle(0, 2.5), axle(3.8, 5)] },
    truck: { name: 'Truck', tonnes: 12, look: 'truck', axles: [axle(0, 4), axle(4.5, 8)] },
    tipper: { name: 'Tipper', tonnes: 26, look: 'tipper', axles: [axle(0, 7), axle(4.2, 9.5), axle(5.55, 9.5)] },
    artic: { name: 'Articulated truck', tonnes: 40, look: 'artic',
      axles: [axle(0, 7), axle(3.6, 11.5), axle(9, 21.5 / 3), axle(10.3, 21.5 / 3), axle(11.6, 21.5 / 3)] },
    slag: { name: 'Slag wagon', tonnes: 100, look: 'slag', axles: [axle(0, 25), axle(1.8, 25), axle(7, 25), axle(8.8, 25)] },
  };

  const LEVELS = [
    {
      id: 'farm', stars: [650, 400], name: 'Farm track', span: 8, panel: 2, grid: 1, road: 'ipe200', roadWeight: 2, vehicle: 'small',
      materials: ['timber'], anchors: [{ x: 0, y: 0 }, { x: 8, y: 0 }],
      area: { left: 0, right: 8, bottom: -3, top: 5 }, water: -4.6,
      bed: [[0, -3.6], [1.5, -4.8], [6.4, -5], [8, -3.8]],
      hint: 'The road folds at every joint until something holds it. Triangles keep their shape, squares do not.',
      starter: [[0, 0, 2, 2], [2, 2, 6, 2], [6, 2, 8, 0], [2, 2, 2, 0], [2, 2, 4, 0], [4, 0, 6, 2], [6, 2, 6, 0]],
    },
    {
      id: 'stream', stars: [1200, 750], name: 'Mill stream', span: 12, panel: 2, grid: 1, road: 'ipe200', roadWeight: 2, vehicle: 'truck',
      materials: ['timber'], anchors: [{ x: 0, y: 0 }, { x: 12, y: 0 }, { x: 0, y: -3 }, { x: 12, y: -3 }],
      area: { left: 0, right: 12, bottom: -4, top: 5 }, water: -5.2,
      bed: [[0, -4.4], [2, -5.4], [9.5, -5.7], [12, -4.6]],
      hint: 'The banks have bearings lower down. Struts can push against them.',
    },
    {
      id: 'canal', stars: [3200, 2000], name: 'Canal', span: 16, panel: 2, grid: 1, road: 'ipe240', roadWeight: 4, vehicle: 'tipper',
      materials: ['timber', 'steel'], anchors: [{ x: 0, y: 0 }, { x: 16, y: 0 }],
      area: { left: 0, right: 16, bottom: 0, top: 6 }, water: -4.2, clear: { top: 0, label: 'Keep clear for boats' },
      bed: [[0, -6], [16, -6]],
      hint: 'Boats need the space below the road, so everything has to go above it.',
    },
    {
      id: 'gorge', stars: [5500, 3500], name: 'Gorge', span: 20, panel: 2, grid: 2, road: 'ipe240', roadWeight: 6, vehicle: 'artic',
      materials: ['timber', 'steel', 'concrete'],
      anchors: [{ x: 0, y: 0 }, { x: 20, y: 0 }, { x: 0, y: -6 }, { x: 20, y: -6 }],
      area: { left: 0, right: 20, bottom: -8, top: 0 }, water: -13,
      bed: [[0, -8.5], [3, -11], [7, -13.6], [13.5, -13.6], [17, -10.6], [20, -8.5]],
      hint: 'Concrete is strong when pushed and cracks when pulled. An arch works by pushing. Nothing may stick out above the road here.',
    },
    {
      id: 'soft', stars: [5500, 3700], name: 'Soft bank', span: 20, panel: 2, grid: 2, road: 'ipe240', roadWeight: 6, vehicle: 'artic',
      materials: ['timber', 'steel'], anchors: [{ x: 0, y: 0 }, { x: 20, y: 0, roller: true }],
      area: { left: 0, right: 20, bottom: -4, top: 6 }, water: -6,
      bed: [[0, -5], [4, -6.6], [15, -6.8], [20, -4.6]],
      hint: 'The right bank is soft. Its bearing rolls and only pushes up, so the bridge must hold itself together.',
    },
    {
      id: 'pier', stars: [5200, 3300], name: 'Old pier', span: 32, panel: 4, grid: 2, road: 'ipe300', roadWeight: 6, vehicle: 'artic',
      materials: ['timber', 'steel', 'concrete'],
      anchors: [{ x: 0, y: 0 }, { x: 32, y: 0, roller: true }, { x: 12, y: -4, pier: true }],
      area: { left: 0, right: 32, bottom: -4, top: 8 }, water: -7,
      bed: [[0, -5.5], [4, -8], [26, -8.4], [32, -5]],
      hint: 'An old pier still stands in the river, but not in the middle.',
    },
    {
      id: 'river', stars: [19000, 12500], name: 'Wide river', span: 48, panel: 4, grid: 4, road: 'ipe300', roadWeight: 6, vehicle: 'artic',
      materials: ['steel', 'concrete', 'cable'],
      anchors: [{ x: 0, y: 0 }, { x: 48, y: 0, roller: true }, { x: -16, y: 0 }, { x: 64, y: 0 }],
      area: { left: -16, right: 64, bottom: 0, top: 16 }, water: -6, clear: { top: 0, label: 'Keep clear for ships' },
      bed: [[0, -8], [6, -10], [42, -10], [48, -8]],
      hint: 'Cables only pull. Run them from the road over a tower and back down to the anchors on land.',
    },
    {
      id: 'slag', stars: [10000, 6500], name: 'Slag line', span: 24, panel: 2, grid: 2, road: 'ipe300', roadWeight: 5, vehicle: 'slag',
      materials: ['steel', 'concrete'], anchors: [{ x: 0, y: 0 }, { x: 24, y: 0, roller: true }],
      area: { left: 0, right: 24, bottom: -4, top: 8 }, water: null, clear: { top: -4, label: 'Keep clear for trains' },
      bed: [[0, -9], [24, -9]],
      hint: 'Liquid slag at 100 tonnes a wagon. Timber is not allowed anywhere near it.',
    },
    {
      id: 'free', name: 'Free build', span: 24, panel: 2, grid: 2, road: 'ipe300', roadWeight: 6, vehicle: 'artic', free: true,
      materials: ['timber', 'steel', 'concrete', 'cable'],
      anchors: [{ x: 0, y: 0 }, { x: 24, y: 0 }, { x: 0, y: -6 }, { x: 24, y: -6 }, { x: -8, y: 0 }, { x: 32, y: 0 }],
      area: { left: -8, right: 32, bottom: -8, top: 14 }, water: -10,
      bed: [[0, -8.5], [4, -10.8], [19, -11.2], [24, -8.5]],
      hint: 'No targets here. Build what you like and see how much it carries.',
    },
  ];

  const api = { LEVELS, VEHICLES };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.Levels = api;
})(typeof window !== 'undefined' ? window : globalThis);
