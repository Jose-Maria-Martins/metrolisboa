// How the map looks: colours for light and dark, and the flat or terrain map type.
// style.json says what is drawn; the colours in it are replaced here, before the first paint and again on a change.
window.MapStyle = (() => {
  const LIGHT = {
    land: '#f3f3f0', homes: '#eeeeea', park: '#dbe7d3', wood: '#cbdcc3', water: '#b5cfde', river: '#a9c6d7',
    flat: '#e8e8e3', flatEdge: '#dcdcd7', road: '#ffffff', roadEdge: '#d9d9d6', minor: '#e3e3e0', path: '#eaeae7', tunnel: '#ebebe8', rail: '#d5d5d3', railDash: '#f7f7f5', runway: '#ffffff',
    place: '#3d444c', street: '#7b828a', waterText: '#4d7389',
    building: '#e6e4df', edge: '#ffffff', bed: '#474c54', bedFar: '#aeb4bd', tie: '#5f656e', railTop: '#aab0b8',
    light: 0.32, shade: '#5c6a5b', glow: '#ffffff', accent: '#8b9a86', relief: 0.6,
    sky: '#8fb9da', horizon: '#e4edf2', cloud: '#ffffff', clouds: 0.75, stars: 0
  };
  // dark grey rather than black, so the river, the parks and the tracks can be told apart from far away
  const DARK = {
    land: '#2a2d34', homes: '#2d3037', park: '#26332c', wood: '#273730', water: '#1b2d3f', river: '#20364a',
    flat: '#33373f', flatEdge: '#3b3f48', road: '#434852', roadEdge: '#25282e', minor: '#383c45', path: '#343840', tunnel: '#343840', rail: '#40454e', railDash: '#2a2d34', runway: '#3a3f48',
    place: '#b6bcc5', street: '#8a919c', waterText: '#6f97b8',
    building: '#4a505c', edge: '#15171b', bed: '#4b4f58', bedFar: '#4b4f58', tie: '#5f656f', railTop: '#949ca7',
    light: 0.38, shade: '#000000', glow: '#7f8d9b', accent: '#14171b', relief: 0.6,
    sky: '#10151f', horizon: '#3b4757', cloud: '#4a5668', clouds: 0.3, stars: 0.8
  };
  // the terrain map is greener, so parks and Monsanto read as hills
  const HILLS = {
    light: { land: '#eef0e8', homes: '#e9ebe3', park: '#cfe1c4', wood: '#b9d2ae' },
    dark: { land: '#282d30', homes: '#2b3033', park: '#25362c', wood: '#263c2f' }
  };
  // the scenes of scene.js: only what differs from the maps above. `roof` is for the buildings; `sky`, `horizon`, `cloud` and how many
  // `clouds` and `stars` are for a tilted map, and `sunset` lights up the west
  const SCENES = {
    night: { dark: {
      land: '#0e1219', homes: '#11151d', park: '#0d1917', wood: '#0c1816', water: '#0a1829', river: '#0e2034', flat: '#171b24', flatEdge: '#1e232d', road: '#453a33', roadEdge: '#12151b', minor: '#25262a', path: '#181c24', tunnel: '#1c1e25', rail: '#242830', railDash: '#0e1219', runway: '#1c2029',
      place: '#9ba3b0', street: '#85817e', waterText: '#517798', building: '#262b36', roof: '#191d26', edge: '#07090d', bed: '#2f333c', bedFar: '#3a3e47', tie: '#454a54', railTop: '#7b838f', light: 0.2, sky: '#090c16', horizon: '#40353b', cloud: '#3a3440', clouds: 0.25, stars: 1 } },
    dusk: { dark: {
      land: '#3a3340', homes: '#3f3744', park: '#353b3c', wood: '#313a3b', water: '#434468', river: '#4a4b70', flat: '#483e4b', flatEdge: '#54485a', road: '#705a55', roadEdge: '#302a36', minor: '#524651', path: '#463c49', tunnel: '#4a3f4b', rail: '#5a4d58', railDash: '#3a3340', runway: '#4f4450',
      place: '#e2d0cd', street: '#b8a29f', waterText: '#a3a3d0', building: '#5a494f', roof: '#76594f', edge: '#231e29', bed: '#5a505e', bedFar: '#5f5563', tie: '#6b606e', railTop: '#ab9ba0', light: 0.4, sky: '#4a4878', horizon: '#dd8d68', cloud: '#e59a86', clouds: 0.55, stars: 0.25, sunset: 1 } },
    snow: {
      light: {
        land: '#f8fafd', homes: '#f2f5fa', park: '#e6eeeb', wood: '#d9e5e1', water: '#a8c0d2', river: '#9db7cb', flat: '#edf1f6', flatEdge: '#d9e0e9', road: '#d9e0e8', roadEdge: '#c9d2dd', minor: '#e0e6ed', path: '#e8edf3', tunnel: '#eaeef4', rail: '#cfd7e0', railDash: '#f8fafd', runway: '#e2e8ef',
        place: '#3b4653', street: '#76828f', waterText: '#4a7088', building: '#d3cfcc', roof: '#ffffff', edge: '#ffffff', light: 0.3, sky: '#b9c7d6', horizon: '#eef2f7', cloud: '#f6f9fc', clouds: 0.6 },
      dark: {
        land: '#39435a', homes: '#3d4760', park: '#354654', wood: '#314250', water: '#1b2740', river: '#22304b', flat: '#454f69', flatEdge: '#505b77', road: '#6b7288', roadEdge: '#323b50', minor: '#565f78', path: '#47516b', tunnel: '#454f68', rail: '#5a647e', railDash: '#39435a', runway: '#4e5872',
        place: '#d6dce8', street: '#adb5c7', waterText: '#82a2c6', building: '#4b4649', roof: '#5f6a86', edge: '#1b2130', bed: '#2f3648', bedFar: '#3d465c', tie: '#4b536a', railTop: '#9aa3b8', light: 0.25, sky: '#2c3348', horizon: '#5d6278', cloud: '#6d7389', clouds: 0.6, stars: 0 } },
    rain: {
      light: {
        land: '#e1e6e9', homes: '#dbe1e4', park: '#c9d8ce', wood: '#bacbc1', water: '#94aebf', river: '#8ba6b8', flat: '#d3d9dd', flatEdge: '#c5ccd2', road: '#bfc7cf', roadEdge: '#afb8c1', minor: '#cad1d7', path: '#d4dade', tunnel: '#d2d8dc', rail: '#b9c1c8', railDash: '#e1e6e9', runway: '#cdd4da',
        place: '#343d46', street: '#68727c', waterText: '#3f6478', building: '#cdd2d5', roof: '#c0c7cc', edge: '#eef1f3', light: 0.25, sky: '#8d99a4', horizon: '#c6cdd3', cloud: '#74808c', clouds: 0.7 },
      dark: {
        land: '#191e27', homes: '#1c222c', park: '#182620', wood: '#17251f', water: '#101f30', river: '#15283c', flat: '#222833', flatEdge: '#2a313d', road: '#3f444e', roadEdge: '#171b23', minor: '#2b313c', path: '#252b36', tunnel: '#272d38', rail: '#323945', railDash: '#191e27', runway: '#2a303b',
        place: '#aab3bf', street: '#838c99', waterText: '#5d86a8', building: '#2b313c', roof: '#232935', edge: '#0d1016', bed: '#3a404b', bedFar: '#3e444f', tie: '#4c535f', railTop: '#8b95a2', light: 0.2, sky: '#181c25', horizon: '#3d4450', cloud: '#464e5b', clouds: 0.7, stars: 0 } }
  };
  const colours = (theme, type, scene) => ({ ...(theme === 'dark' ? DARK : LIGHT), ...(type === 'terrain' ? HILLS[theme] : {}), ...SCENES[scene]?.[theme] });

  // the first rule that matches a layer's id gives its paint
  const text = (c, from) => ({ 'text-color': c[from], 'text-halo-color': c.land, 'text-halo-width': 1, 'text-halo-blur': 0 });
  const RULES = [
    [/^background$/, c => ({ 'background-color': c.land })],
    [/^park$/, c => ({ 'fill-color': c.park })],
    [/^landcover_wood$/, c => ({ 'fill-color': c.wood })],
    [/^landuse_residential$/, c => ({ 'fill-color': c.homes })],
    [/^water$/, c => ({ 'fill-color': c.water })],
    [/^waterway$/, c => ({ 'line-color': c.river })],
    [/^building$/, c => ({ 'fill-color': c.flat, 'fill-outline-color': c.flatEdge })],
    [/^(aeroway-area|road_area_pier)$/, c => ({ 'fill-color': c.runway })],
    [/^(aeroway-runway|road_pier)$/, c => ({ 'line-color': c.runway })],
    [/^aeroway-/, c => ({ 'line-color': c.minor })],
    [/^tunnel_motorway_inner$/, c => ({ 'line-color': c.tunnel })],
    [/casing$/, c => ({ 'line-color': c.roadEdge })],
    [/^highway_path$/, c => ({ 'line-color': c.path })],
    [/^highway_minor$/, c => ({ 'line-color': c.minor })],
    [/^highway_.*inner$/, c => ({ 'line-color': c.road })],
    [/^railway$/, c => ({ 'line-color': c.rail })],
    [/^railway_dashline$/, c => ({ 'line-color': c.railDash })],
    [/^water(way|_name)_.*label$/, c => ({ ...text(c, 'waterText'), 'text-halo-color': c.water })],
    [/^highway-name/, c => text(c, 'street')],
    // quieter from afar too: the names of the stations go over these
    [/^(label_|airport$)/, c => ({ ...text(c, 'place'), 'text-opacity': ['interpolate', ['linear'], ['zoom'], 12.5, 0.6, 14, 1] })],
    // added by app.js
    [/^b3d$/, c => ({ 'fill-extrusion-color': c.building })],
    [/^roofs$/, c => ({ 'fill-extrusion-color': c.roof || c.building })],
    [/^track-edge$/, c => ({ 'line-color': c.edge })],
    // on the light map a dark track would swallow the names that cross it
    [/^track-case$/, c => ({ 'line-color': ['interpolate', ['linear'], ['zoom'], 14, c.bedFar, 15.5, c.bed] })],
    [/^ties/, c => ({ 'line-color': c.tie })],
    [/^rail-?\d/, c => ({ 'line-color': c.railTop })],
    [/^relief$/, c => ({ 'hillshade-shadow-color': c.shade, 'hillshade-highlight-color': c.glow, 'hillshade-accent-color': c.accent, 'hillshade-exaggeration': c.relief })]
  ];
  // from afar the streets step back, so the tracks are what you see
  const quiet = { 'line-opacity': ['interpolate', ['linear'], ['zoom'], 11, 0.3, 13, 0.55, 14.5, 1] };
  const paintOf = (id, c) => ({ ...RULES.find(([re]) => re.test(id))?.[1](c), ...(/^(highway_|tunnel_)/.test(id) ? quiet : {}) });

  // Lisbon's hills top out near 110 m by the metro: drawn a little taller, or they'd be hard to see from above
  const EXAGGERATION = 1.8;
  const DEM = {
    type: 'raster-dem', encoding: 'terrarium', tileSize: 256, maxzoom: 14, bounds: [-9.6, 38.4, -8.7, 39],
    tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png']
  };

  // MapLibre works out the heights of a camera move when it starts: ground that appears half way through one
  // breaks it, and the map stops drawing for good. So it waits for the move to end.
  let hilly = false, up = false, waiting = false, run = 0;
  const still = (map, f) => map.isEasing() ? map.once('moveend', () => setTimeout(() => still(map, f))) : f();
  function ground(map) {
    if (waiting || hilly === up) return;
    waiting = true;
    still(map, () => {
      waiting = false;
      if (hilly === up) return;
      up = hilly;
      if (up && !map.getTerrain()) {
        map.setTerrain({ source: 'dem', exaggeration: 0 });
        map.terrain.getMeshFrameDelta = () => 0; // each piece of ground hangs a wall from its edges, and a track that crosses one ran down it
      }
      raise(map, up ? EXAGGERATION : 0, () => { if (!up) still(map, () => { if (!up) map.setTerrain(null); }); });
    });
  }
  // the hills rise out of the flat map, and sink back into it
  function raise(map, to, done) {
    const id = ++run, land = map.terrain, from = land.exaggeration, asked = performance.now(), ms = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 800;
    let t0 = 0;
    const step = () => {
      if (id !== run || map.terrain !== land) return;
      const T = performance.now();
      if (!t0) {
        if (to && ms && !map.areTilesLoaded() && T - asked < 1500) return requestAnimationFrame(step); // the heights are still on their way
        t0 = T;
      }
      const f = ms ? Math.min(1, (T - t0) / ms) : 1;
      land.exaggeration = from + (to - from) * (f < 0.5 ? 4 * f ** 3 : 1 - (2 - 2 * f) ** 3 / 2);
      map.fire('terrain'); // the station markers follow the ground
      map.triggerRepaint();
      if (f < 1) requestAnimationFrame(step); else done();
    };
    step();
  }

  return {
    paintOf: (id, theme, type, scene) => paintOf(id, colours(theme, type, scene)),
    // style.json in the right colours, so a dark page never flashes a light map
    // `known`: names the stations already carry, which the map needn't repeat
    themed(style, theme, type, known, scene) {
      const c = colours(theme, type, scene);
      for (const l of style.layers) {
        l.paint = { ...l.paint, ...paintOf(l.id, c) };
        if (l.type !== 'symbol') continue;
        l.layout['text-font'] = ['Noto Sans Regular'];
        if (l.id === 'label_city_capital') l.maxzoom = 11; // the whole map is Lisbon by then
        if (/^label_(other|village)$/.test(l.id)) l.filter = ['all', l.filter, ['!', ['in', ['get', 'name'], ['literal', known]]]];
        if (/^highway-name/.test(l.id)) l.minzoom = l.id.endsWith('minor') ? 16 : 14; // quieter: the stations are the labels that matter
        if (l.id === 'water_name_point_label') l.maxzoom = 14; // up close these are fountains
      }
      return style;
    },
    apply(map, theme, type, scene) {
      const c = colours(theme, type, scene), hills = type === 'terrain';
      if (hills && !map.getSource('dem')) {
        // a source each: the hillshade and the 3D ground want different tiles at the same zoom
        map.addSource('dem', DEM); map.addSource('dem-shade', DEM);
        map.addLayer({ id: 'relief', type: 'hillshade', source: 'dem-shade', paint: { 'hillshade-illumination-direction': 315 } }, 'waterway');
      }
      map.setLayoutProperty('b3d', 'visibility', 'visible');
      // on the hills MapLibre draws what comes after the names as a second skin, and the sides of its tiles show through:
      // there the tracks go under the names, with the rest of the ground
      const ids = map.getStyle().layers, names = ids.find(l => l.type === 'symbol').id;
      for (const { id } of ids) if (/^(track|ties|rail-?1)/.test(id)) map.moveLayer(id, hills ? names : 'trains-gl');
      if (map.getLayer('relief')) map.setLayoutProperty('relief', 'visibility', hills ? 'visible' : 'none');
      for (const { id } of map.getStyle().layers) {
        const p = paintOf(id, c);
        for (const k in p) map.setPaintProperty(id, k, p[k]);
      }
      map.setLight({ anchor: 'map', position: [1.3, 215, 35], intensity: c.light });
      Scene.apply(map, scene, c, theme === 'dark');
      hilly = hills; ground(map);
    }
  };
})();
