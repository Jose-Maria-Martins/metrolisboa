// Trims OpenFreeMap's positron style to what Lisbon shows, so the map has fewer layers to draw.
// Usage: node style.js <positron.json> <out.json>   (source: https://tiles.openfreemap.org/styles/positron)
const fs = require('fs'), [, , src, out] = process.argv;
const s = JSON.parse(fs.readFileSync(src, 'utf8'));
const drop = /^(ne2|landcover_ice|landcover_glacier|boundary_|label_(state|country)|highway-shield|road_shield|highway-name-path|railway_(transit|service)|.*_subtle$)/;
s.sources = { openmaptiles: s.sources.openmaptiles };
s.layers = s.layers.filter(l => !drop.test(l.id) && (!l.source || l.source === 'openmaptiles'));
const fill = { background: '#f1f0ec', park: '#dde5d6', landcover_wood: '#d3dfcc', water: '#b9cdd8', landuse_residential: '#ebe9e4' };
for (const l of s.layers) {
  if (l.layout?.['text-field']) l.layout['text-field'] = ['get', 'name'];
  if (fill[l.id]) l.paint[l.type + '-color'] = fill[l.id];
  if (l.id === 'building') { l.maxzoom = 15; l.minzoom = 13; } // the 3D buildings take over
}
delete s.metadata;
fs.writeFileSync(out, JSON.stringify(s));
console.log(s.layers.length + ' layers');
