// a function, not a bare block: before iOS 17.4 Safari hides a block's constants from the functions in it
(() => {
boot('app');
const M = window.METRO;
const COLOR = { A: '#4E84C4', B: '#F4BC18', C: '#00AAA6', D: '#DF096F' };
const LINE_IDS = ['A', 'B', 'C', 'D'];
const symbol = l => `<svg viewBox="0 0 1000 1000" aria-hidden="true"><use href="#sym-${l}"/></svg>`; // from symbols.js
const METRO_LOGO = '<svg class="metro" viewBox="0 0 1280 1595" aria-hidden="true"><use href="#sym-metro"/></svg>';

// what whoever runs the site chose (src/config.js), from /api/config. A plain file server has none, and these stay
const CONFIG = { name: 'Metropolitano', hype: false, music: false, push: false, gira: false, ...window.CONFIG };

// ---------- language ----------
const plural = (n, one, many, shown = n) => `${shown} ${n === 1 ? one : many}`;
const TXT = {
  en: {
    code: 'en', dec: '.', title: `${CONFIG.name} · Lisbon live, on a 3D map`,
    map: '3D map of Lisbon’s public transport', canvas: 'Map', panel: 'Resize panel', placeholder: 'Station, route or stop', search: 'Search stations, routes and stops', closeSearch: 'Close search',
    north: 'Reset north', aboutBtn: 'About this map, and credits', nearest: 'Nearest station',
    near: 'Near me', here: 'My location', nearHead: 'Location button shows', nears: ['My location', 'Nearest station'], geoFar: 'You’re outside the area of this map.', alertsBtn: 'Alerts', alerts: 'Service alerts', nAlerts: n => plural(n, 'service alert', 'service alerts'), good: 'Good service', closed: 'Service closed', noStatus: 'Service alerts unavailable',
    noStatusText: 'Metro isn’t telling us about its lines right now. This doesn’t mean everything is running normally.', alertsFrom: 'From Metropolitano de Lisboa', showMap: 'Show on the map',
    kinds: { halted: 'Service suspended', delays: 'Delays', special: 'Special service', closed: 'Service closed', notice: 'Notice', strike: 'Strike' },
    causes: { signal: 'signal fault', train: 'train fault', power: 'power failure', outside: 'cause outside Metro', passenger: 'incident with a passenger', station: 'fault at a station' },
    dateLocale: 'en-GB',
    to: h => `to ${h}`, next: 'Next', nextIs: s => `Next: ${s}`, directions: 'Directions', share: 'Share', shareRide: (l, h, at) => `Hey! Follow my journey live! I’m on the ${l} line train to ${h}${at}.`, shareTrain: (l, h, at) => `Follow this train live: ${l} line to ${h}${at}.`, shareAt: (a, b) => b ? `, between ${a} and ${b}` : `, at ${a}`, copied: 'Link copied', walk: m => `${m} min walk`, today: 'First and last today', nextTt: 'Next, by the timetable', moreStops: (n, h) => `${plural(n, 'more stop', 'more stops')} to ${h}`, fewerStops: 'Fewer stops', openRide: 'Show this train',
    settings: 'Map and settings', tabs: ['Map', 'Transport'], metroWhat: 'Trains, stations and lines', pickWays: 'Choose what to see', theme: 'Appearance', themes: ['Automatic', 'Light', 'Dark'], mapType: 'Map type', mapTypes: ['Standard', 'Terrain'], sceneHead: 'Scene', scenes: { plain: 'Plain', auto: 'By the hour', dusk: 'Sunset', night: 'Night', snow: 'Snow', rain: 'Rain' }, explore: 'Explore', exploreSub: 'Let the map show you around', musicHead: 'Music', tunes: { off: 'None', calm: 'Calm', guitar: 'Guitar', jolly: 'Jolly' }, tuneSub: { calm: 'Soft organ and keys', guitar: 'Slow, the Lisbon way', jolly: 'Bells and guitar' }, playing: s => `Music: ${s}`, soundOn: 'Sound on', soundOff: 'Sound off', full: 'Full screen', exit: 'Exit', running: n => n === 1 ? '1 train running now' : `${n} trains running now`, city: 'Lisbon', onMap: 'On the map', showAll: 'Show all', shows: { trains: 'Trains', stations: 'Stations', names: 'Station names', tracks: 'Metro lines', colours: 'Metro line colors', build: '3D buildings', areas: 'Neighborhood names', streets: 'Street names' }, buzz: 'Vibrate on tap', language: 'Language',
    line: l => `${l} line`, showLine: l => `Show the ${l} line`, showWhole: 'Show whole line', station: s => `${s} station`, save: 'Save station', back: 'Back',
    trains: n => plural(n, 'train', 'trains'), running: (n, shown) => plural(n, 'train running now', 'trains running now', shown), stops: n => plural(n, 'stop', 'stops'),
    trainTo: h => `Train to ${h}`, towards: 'Train to', trainAria: (l, h, s) => `${l} train to ${h}: ${s}`, atStation: s => `At ${s}`,
    firstTrains: t => `First trains from ${t}.`, resumes: 'Service resumes in the morning.', strikeDay: 'Strike on 31 December', strike: 'Metro closes from 6:30 to 19:00. Then a few trains run until 3:00, only at 18 stations.', strikeLive: 'We only show the trains Metro confirms.', openThen: 'Open stations, from 19:00 to 3:00', strikeOpen: 'Strike on 31 December: open from 19:00 to 3:00', strikeClosed: 'Strike on 31 December: this station does not open', saved: 'Saved', lines: 'Metro', noMatch: 'Nothing matches that.',
    fromYou: d => `${d} from you`, arrivals: 'Arrivals', liveTag: 'live', ttTag: 'timetable', noTrains: 'No trains listed right now.',
    now: 'now', gone: 'No longer reporting', leaves: (s, t) => `Leaves ${s} at ${t}`, arrived: s => `Arrived at ${s}`, stopped: s => `Stopped at ${s}`,
    waiting: s => `Waiting · next: ${s}`, moving: (s, t) => `Next: ${s} · ${t}`,
    stop: 'Stop', follow: 'Follow', stopFollow: 'Stop following', wholeLine: 'See line', nextStops: 'Next stops',
    footLive: 'Times from Metro. The position between stations is an estimate.', footTt: 'From the timetable. Positions between stations are estimated.', stations: 'Stations',
    noGeo: 'Location isn’t available in this browser.', geoFail: 'Location sharing is off.', geoMiss: 'Couldn’t find your location just now.', retry: 'Try again', searchStations: 'Search stations', close: 'Close', arrivesIn: t => t === 'now' ? 'arriving' : t.includes(':') ? `arrives at ${t}` : `arrives in ${t}`, showTimes: 'Show the time of arrival', showLeft: 'Show the minutes left',
    counts: { trains: ['train', 'trains'], buses: ['bus', 'buses'], bikes: ['bike', 'bikes'], docks: ['station', 'stations'] },
    srcTt: ['Timetable positions, not live GPS', 'Timetable'], srcLive: ['Live arrivals from Metro de Lisboa', 'Live'], srcOld: s => [`Live, ${s} s old`, `${s} s old`],
    pushHead: 'Notifications', pushSub: `The metro, the buses, ${CONFIG.gira ? 'Gira, ' : ''}and reminders for your trips`, pushOn: 'Get notifications', pushLines: 'When something is wrong on', pushBuses: 'Buses', pushBus: 'Carris Metropolitana notices', pushBusSub: 'Detours, delays and stops that move', allBuses: 'All the lines near the metro', addLine: 'Choose lines', dropLine: l => `Line ${l}: stop telling me`, pushCarris: 'Carris only publishes its notices on its own site, so we can’t tell you about those.', pushTabs: ['Metro', 'Buses', 'Gira'], pushGood: ['Back to normal', 'When the problem is over'], hours: 'Only at certain times', anyTime: 'Now at any time of day', hoursFrom: 'From', hoursTo: 'To', pushGira: 'Tell me when', pushDock: { nobikes: 'There are no bikes left', bikes: 'There are bikes again', nodocks: 'There are no free docks left', docks: 'There are free docks again', idle: 'It goes out of service, or is back' }, dockHead: 'Stations to watch', dockNote: 'Choose the stations here or with the bell on the station itself.', dockHours: 'We tell you a few minutes after it happens.', checks: 'At a set time', checksNote: 'At the time you choose: whether the station is in service, how many bikes it has and how many docks are free.', addCheck: 'Add a time', rack: 'Station', at: 'Time', ridesHead: 'Bus reminders', ridesNote: 'Get the next buses of a line at a metro station, at the time you choose.', removeOne: 'Remove', addDock: 'Add a station', dropDock: n => `Stop watching ${n}`, bell: 'Notify me about this station', busLine: 'Line', addRide: 'Add a bus', pushLine: l => `Notify me about the ${l} line`,
    pushNote: { busy: 'Turning on…', denied: 'Notifications are blocked. Allow them for this site in your browser or phone settings.', failed: 'Couldn’t turn them on just now. Try again in a moment.', unsaved: 'Couldn’t save that on the server. It will try again next time you open the page.', none: 'This browser can’t show notifications.' },
    get: { title: 'Install the app', why: 'It gets its own icon and opens full screen.', need: 'On iPhone and iPad, notifications only work once it is installed.', now: 'Install', how: 'How to install', hide: 'Hide the steps', done: 'App installed', doneSub: 'Open it from its new icon.', os: ['iPhone', 'Android', 'Computer'], steps: {
      ios: ['In Safari, tap Share. If you don’t see it, it is under the three dots.', 'Choose “Add to Home Screen”.', 'Tap “Add”, open the app from its new icon and turn notifications on there.'],
      android: ['In Chrome, open the menu with the three dots.', 'Tap “Add to Home screen” or “Install app”.', 'Confirm with “Install” and open the app from its new icon.'],
      pc: ['In Chrome or Edge, click the install icon at the end of the address bar.', 'Confirm with “Install”.', 'In Safari on a Mac: File menu, “Add to Dock”.'] } },
    trips: 'Favourite trips', tripsNote: 'Get the next trains, and any problem on the way, at the time you choose.', addTrip: 'Add a trip', tripFromHere: 'Remind me of a trip from here', from: 'From', dest: 'To', when: 'Leaving at', days: 'Days', tell: 'Tell me', aheads: ['On time', '15 m', '30 m', '1 h', '2 h'], ahead: s => `${s} before`,
    dayNames: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], everyDay: 'Every day', allDays: 'Every day', times: 'Pick a time', weekdays: 'Weekdays', weekend: 'Weekends', saveTrip: 'Save', removeTrip: 'Remove trip', cancel: 'Cancel',
    around: {
      dec: '.', locale: 'en-GB', names: { carris: 'Carris', cm: 'Carris Metropolitana', gira: 'Gira' }, tiles: { gira: 'Gira', carris: 'Carris', cm: 'Carris M.' }, noticeWord: n => n === 1 ? 'notice' : 'notices', noNotices: 'No notices on the lines near the metro.', carrisSite: 'Notices on Carris’s own site', noticesHead: 'Notices', onSite: 'on its own site', idleDocks: n => `${plural(n, 'station', 'stations')} out of service`, allDocks: 'Every station is in service.', until: d => `until ${d}`, fromDay: d => `from ${d}`, effects: { detour: 'Detour', delays: 'Delays', fewer: 'Fewer buses', none: 'No service', changed: 'Changed service', more: 'Timetable change', stop: 'Stop moved' }, nearHead: 'Nearest to the middle of the map', running: { carris: () => 'running now', cm: () => 'running now', gira: n => n === 1 ? 'bike free' : 'bikes free' }, stationWord: n => n === 1 ? 'station' : 'stations', idleWord: n => n === 1 ? 'station out of service' : 'stations out of service', what: { carris: 'City buses and trams', cm: 'Buses around Lisbon', gira: 'Shared bikes and cycle lanes' }, none: 'No data right now',
      kinds: { bus: 'Bus', tram: 'Tram', lift: 'Funicular or lift' }, seen: s => `Seen here ${s < 60 ? Math.round(s / 5) * 5 + ' s' : Math.round(s / 60) + ' min'} ago`, giraNo: n => `Gira station ${n}`, open: (a, b) => `${a} to ${b}`, bikes: n => plural(n, 'bike', 'bikes'),
      near: 'Buses nearby', nearGira: 'Nearest Gira station', live: 'Live', timetable: 'timetable', more: n => `${n} more`, fewer: 'Fewer', wait: 'Looking for buses…', noBuses: 'No buses in the next hour and a half.', noneOf: n => `No data from ${n} right now.`, over: 'Our copy of Carris’s timetable has run out.',
      others: 'Other transport', routes: 'Routes', stopsHead: 'Stops', docksHead: 'Gira stations', seeking: 'Looking…', notAll: 'Some of the results couldn’t be loaded. Try again in a moment.', noRoute: 'No route with that number.', noStops: 'We don’t have the stops of this one.', heads: 'Where it goes', onRoute: () => 'running now', stopCount: n => plural(n, 'stop', 'stops'),
      called: { gira: ['Gira', 'bikes', 'bicycles', 'shared bikes'], carris: ['Carris', 'buses', 'trams', 'funiculars', 'lifts'], cm: ['Carris Metropolitana', 'buses'] }, // what each answers to in the search
      parts: { bus: 'Buses', tram: 'Trams and funiculars', numbers: 'Line numbers', stops: 'Stops', docks: 'Stations', idle: 'Stations out of service', lanes: 'Cycle lanes', quiet: 'Streets shared with cars' },
      nextStop: (s, m) => `Next: ${s} · ${m}`, nextStops: 'Next stops', estimate: 'estimate', moreStops: (n, m, h) => `${plural(n + m, 'more stop', 'more stops')} to ${h}`, beyond: n => `And ${plural(n, 'more stop', 'more stops')} beyond this map.`,
      lostHead: 'Gone from the map', lost: 'It stopped saying where it is.', offWay: 'Away from its usual route.', loading: 'Looking up its route…', foot: n => `Live position from ${n}, shown a few seconds behind. The minutes are our estimate, at the speed of the timetable.`,
      docks: 'Docks', hours: 'Hours', isOpen: 'Open now', isShut: 'Closed now', nearMetro: 'Nearest metro', noBikes: 'We can’t say how many bikes are here right now.', counting: 'Counting the bikes…', giraOff: 'Turn on Gira in Map and settings to see how many bikes are here.', outOfUse: 'Out of service',
      reported: s => `Live · reported ${s < 60 ? 'just now' : Math.round(s / 60) + ' min ago'}`, bikeWord: n => n === 1 ? 'bike' : 'bikes', dockWord: n => n === 1 ? 'free dock' : 'free docks', split: (e, c) => `${e} electric, ${c} classic`, electric: 'Electric', classic: 'Classic', bikesKey: 'Bikes', freeKey: 'Free', idleKey: n => `${n} not in use`,
      credits: (d, live) => `Buses and trams: Carris and Transportes Metropolitanos de Lisboa (Carris Metropolitana), live positions and timetables. Gira stations: <a href="https://dados.emel.pt" target="_blank" rel="noopener">EMEL</a>${d ? `, ${d}` : ''}, shortened, <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">CC BY-SA 4.0</a>. ${live ? 'Free bikes and docks: the Gira service itself, about once a minute; it isn’t open data. ' : ''}Cycle lanes in the city, and how many docks each station has: <a href="https://geodados-cml.hub.arcgis.com" target="_blank" rel="noopener">Câmara Municipal de Lisboa</a>.`
    },
    hype: {
      open: 'Give this project some Hype', title: 'Like this map?', close: 'Close', many: 'Hype', first: 'Be the first!', give: 'Give Hype', thanks: 'Thank you!',
      what: 'Let it show! If the Hype fills the train, the next stop could be a native app.',
      full: 'There was a lot of Hype from this connection today. Try again tomorrow.', failed: 'Your Hype wasn’t counted. Try again in a moment.'
    },
    news: {
      title: 'What’s new', version: 'Version 2', row: 'What’s new', close: 'Close', done: 'Go to the map',
      lead: 'Version 2 brings a new interface and adds buses, trams and bikes to the metro map. The main changes are listed below.',
      thanks: 'Special thanks', role: 'Contributor to this version', site: 'Personal site',
      all: ['Thank you to the community', 'A special thank you to everyone for the feedback and for the warm welcome given to this project.'],
      says: [CONFIG.gira ? ['Gira 407: bikes available', '3 bikes and 11 free docks.'] : ['Yellow line: delays', 'There are delays on the line.'], ['Bus 1706 · Colégio Militar/Luz', 'To Casal Mira: 4 min, 19 min, 34 min.']],
      parts: [
        ['New interface', 'The interface has been redesigned and is clearer and smoother.', `On phones, the panel follows the finger and the whole experience has been improved. The cards for stations, lines and trains have been rebuilt, dark mode is available throughout the app, and changes between pages, scenes and themes are smoother. Keyboard shortcuts have been added, and the home screen shows how many trains, buses,${CONFIG.gira ? ' bikes' : ''} and stations there are at the moment.`, ''],
        ['Buses and trams', 'Carris and Carris Metropolitana vehicles appear on the map, live and in 3D.', 'Any of them can be followed, with its line and next stops. Each metro station lists the buses that stop nearby, and detours and changed stops on Carris Metropolitana are shown.', 'Follow a bus'],
        ['Gira', 'Up close, stations are drawn in 3D, with their docks.', `Opening a station brings the map closer, until each dock can be seen. The city’s cycle lanes are on the map too.${CONFIG.gira ? ' Stations out of service are marked and can be hidden.' : ''}`, 'See a station'],
        ['Metro', 'The train being followed has its own card, with its next stops.', 'The symbols of the lines have been added, on top of the trains as well. Trains run on the left, as they do in reality, and where two lines cross one of them goes over a viaduct. Service alerts and the status of transport have been added, at the top of the home screen. There is also a new way to view arrivals, for metro and buses: the time of day or the time left. Sharing a train includes its line, destination and position. At night, the app states that the metro is closed. The timetable is valid until 31 July 2027 and takes public holidays into account.', 'Follow a train'],
        ['Map and scenes', 'The map includes advanced customization, from terrain to scenes.', 'In the settings it is possible to choose everything that appears on the map, including the names of areas and streets, 3D buildings, map details and each means of transport in detail, such as cycle lanes, stations, bus stops and much more. Explore mode is a way to relax and tour the city in a 3D view of its transport. And there had to be a special touch: the bridges that join the banks of the Tagus have been custom made.', 'Explore the city'],
        ['Notifications', 'Alerts and information about transport can be received.', `Notifications tell about problems on metro lines, at stations and on Carris Metropolitana buses. There are also notifications for favorite trips, with the next trains at the time of departure, and for the next buses, at a set time.${CONFIG.gira ? ' For Gira stations, it is possible to know when one runs out of bikes or free docks, has some again or goes out of service, or to receive the state of a station at a chosen time.' : ''}`, 'Choose notifications'],
        ['On the phone', 'An experience that feels more alive and native.', `Transitions, buttons, gestures and everything else feel smoother and more responsive. Search opens with every line and station listed. The web app (PWA) can be installed on the phone${CONFIG.push ? ', which allows notifications' : ''}, on the iPhone the view goes from edge to edge of the screen, and much more!`, '']
      ]
    },
    about: 'About', tag: 'Lisbon’s transport, live.', lead: 'Metro, buses, trams and bikes, where they are right now. Tap one and ride along.',
    howHead: 'How it works', howText: 'Metro publishes when the next trains reach each platform, and the map works out where each one is. Between stations that’s an estimate. Without live data, it follows the timetable.',
    expired: 'Our timetable is out of date. Without live data, trains may be in the wrong place.',
    privacyHead: 'Privacy', privacyText: `Your location never leaves your device. No cookies, no accounts. ${CONFIG.push ? 'If you turn notifications on, our server keeps the lines and trips you chose and your browser’s address for them, until you turn them off. ' : ''}Cloudflare counts visits.`,
    dataHead: 'Data', dataText: (osm, ofm, omt, dem) => `Metropolitano de Lisboa (live arrivals, CC BY 4.0, and timetable), © ${osm} contributors, ${ofm}, © ${omt}. Heights: ${dem}. Not affiliated with Metropolitano de Lisboa.`,
    people: 'Contributors', profile: n => `${n} on GitHub`, source: 'Source code',
    keysHead: 'Shortcuts', keys: ['Near me', 'Follow selected train', 'Search', 'Back', 'Move (or the arrows)', 'Turn', 'Faster', 'Zoom', 'Shortcuts'], or: 'or'
  },
  pt: {
    code: 'pt-PT', dec: ',', title: `${CONFIG.name} · Lisboa em direto, num mapa 3D`,
    map: 'Mapa 3D dos transportes de Lisboa', canvas: 'Mapa', panel: 'Ajustar o painel', placeholder: 'Estação, linha ou paragem', search: 'Procurar estações, linhas e paragens', closeSearch: 'Fechar a pesquisa',
    north: 'Virar o mapa para norte', aboutBtn: 'Sobre este mapa e créditos', nearest: 'Estação mais próxima',
    near: 'Perto de mim', here: 'Onde estou', nearHead: 'O botão de localização mostra', nears: ['Onde estou', 'Estação mais próxima'], geoFar: 'Estás fora da área deste mapa.', alertsBtn: 'Avisos', alerts: 'Avisos de serviço', nAlerts: n => plural(n, 'aviso de serviço', 'avisos de serviço'), good: 'Sem perturbações', closed: 'Serviço encerrado', noStatus: 'Avisos indisponíveis',
    noStatusText: 'Neste momento, o Metro não nos dá o estado das linhas. Isto não quer dizer que esteja tudo normal.', alertsFrom: 'Do Metropolitano de Lisboa', showMap: 'Ver no mapa',
    kinds: { halted: 'Circulação interrompida', delays: 'Perturbações', special: 'Serviço especial', closed: 'Serviço encerrado', notice: 'Aviso', strike: 'Greve' },
    causes: { signal: 'avaria na sinalização', train: 'avaria de comboio', power: 'falha de energia', outside: 'causa alheia ao Metro', passenger: 'incidente com passageiro', station: 'anomalia numa estação' },
    dateLocale: 'pt-PT',
    to: h => `para ${h}`, next: 'Próxima', nextIs: s => `A seguir: ${s}`, directions: 'Direções', share: 'Partilhar', shareRide: (l, h, at) => `Olá! Segue a minha viagem em direto! Vou no comboio da linha ${l} para ${h}${at}.`, shareTrain: (l, h, at) => `Segue este comboio em direto: linha ${l} para ${h}${at}.`, shareAt: (a, b) => b ? `, entre ${a} e ${b}` : `, na estação ${a}`, copied: 'Ligação copiada', walk: m => `${m} min a pé`, today: 'Primeiro e último de hoje', nextTt: 'Próximo, pelo horário', moreStops: (n, h) => `mais ${plural(n, 'estação', 'estações')} até ${h}`, fewerStops: 'Menos estações', openRide: 'Mostrar este comboio',
    settings: 'Mapa e definições', tabs: ['Mapa', 'Meios de transporte'], metroWhat: 'Comboios, estações e linhas', pickWays: 'Escolher o que ver', theme: 'Aspeto', themes: ['Automático', 'Claro', 'Escuro'], mapType: 'Tipo de mapa', mapTypes: ['Padrão', 'Relevo'], sceneHead: 'Ambiente', scenes: { plain: 'Simples', auto: 'Pela hora', dusk: 'Pôr do sol', night: 'Noite', snow: 'Neve', rain: 'Chuva' }, explore: 'Explorar', exploreSub: 'Deixa o mapa mostrar-te a cidade', musicHead: 'Música', tunes: { off: 'Sem som', calm: 'Calma', guitar: 'Guitarra', jolly: 'Alegre' }, tuneSub: { calm: 'Órgão suave e teclas', guitar: 'Lenta, à moda de Lisboa', jolly: 'Sinos e guitarra' }, playing: s => `Música: ${s}`, soundOn: 'Ligar o som', soundOff: 'Desligar o som', full: 'Ecrã inteiro', exit: 'Sair', running: n => n === 1 ? '1 comboio a circular' : `${n} comboios a circular`, city: 'Lisboa', onMap: 'No mapa', showAll: 'Mostrar tudo', shows: { trains: 'Comboios', stations: 'Estações', names: 'Nomes das estações', tracks: 'Linhas do metro', colours: 'Cores das linhas', build: 'Edifícios em 3D', areas: 'Nomes das zonas', streets: 'Nomes das ruas' }, buzz: 'Vibrar ao tocar', language: 'Idioma',
    line: l => `Linha ${l}`, showLine: l => `Mostrar a linha ${l}`, showWhole: 'Mostrar a linha completa', station: s => `Estação ${s}`, save: 'Guardar estação', back: 'Voltar',
    trains: n => plural(n, 'comboio', 'comboios'), running: (n, shown) => plural(n, 'comboio a circular', 'comboios a circular', shown), stops: n => plural(n, 'estação', 'estações'),
    trainTo: h => `Comboio para ${h}`, towards: 'Comboio para', trainAria: (l, h, s) => `Comboio da linha ${l} para ${h}: ${s}`, atStation: s => `${s} · na estação`,
    firstTrains: t => `Primeiros comboios às ${t}.`, resumes: 'O serviço recomeça de manhã.', strikeDay: 'Greve a 31 de dezembro', strike: 'O Metro fecha das 6:30 às 19:00. Depois circulam poucos comboios até às 3:00, só em 18 estações.', strikeLive: 'Só mostramos os comboios que o Metro confirmar.', openThen: 'Estações abertas, das 19:00 às 3:00', strikeOpen: 'Greve a 31 de dezembro: aberta das 19:00 às 3:00', strikeClosed: 'Greve a 31 de dezembro: esta estação não abre', saved: 'Guardadas', lines: 'Metro', noMatch: 'Não encontrámos nada com esse nome.',
    fromYou: d => `a ${d} de ti`, arrivals: 'Chegadas', liveTag: 'em direto', ttTag: 'horário', noTrains: 'Sem comboios anunciados neste momento.',
    now: 'agora', gone: 'Sem dados deste comboio', leaves: (s, t) => `Parte às ${t}: ${s}`, arrived: s => `Chegou: ${s}`, stopped: s => `Parado: ${s}`,
    waiting: s => `À espera · próxima: ${s}`, moving: (s, t) => `Próxima: ${s} · ${t}`,
    stop: 'Parar', follow: 'Seguir', stopFollow: 'Parar de seguir', wholeLine: 'Ver linha', nextStops: 'Próximas estações',
    footLive: 'Tempos do Metro. Entre estações, a posição é estimada.', footTt: 'Segundo o horário. As posições entre estações são estimadas.', stations: 'Estações',
    noGeo: 'A localização não está disponível neste navegador.', geoFail: 'A partilha de localização está desligada.', geoMiss: 'Não encontrámos a tua localização.', retry: 'Tentar de novo', searchStations: 'Procurar estação', close: 'Fechar', arrivesIn: t => t === 'agora' ? 'a chegar' : t.includes(':') ? `chega às ${t}` : `chega em ${t}`, showTimes: 'Ver a hora de chegada', showLeft: 'Ver quantos minutos faltam',
    counts: { trains: ['metro', 'metros'], buses: ['autocarro', 'autocarros'], bikes: ['bicicleta', 'bicicletas'], docks: ['estação', 'estações'] },
    srcTt: ['Posições pelo horário, sem GPS', 'Horário'], srcLive: ['Chegadas em direto do Metro de Lisboa', 'Em direto'], srcOld: s => [`Em direto, há ${s} s`, `há ${s} s`],
    pushHead: 'Notificações', pushSub: `Metro, autocarros${CONFIG.gira ? ', Gira' : ''} e lembretes dos teus trajetos`, pushOn: 'Receber notificações', pushLines: 'Quando houver problemas na linha', pushBuses: 'Autocarros', pushBus: 'Avisos da Carris Metropolitana', pushBusSub: 'Desvios, atrasos e paragens que mudam', allBuses: 'Todas as linhas perto do metro', addLine: 'Escolher linhas', dropLine: l => `Linha ${l}: deixar de avisar`, pushCarris: 'A Carris só publica os avisos no site dela, por isso desses não te podemos avisar.', pushTabs: ['Metro', 'Autocarros', 'Gira'], pushGood: ['De volta ao normal', 'Quando o problema acabar'], hours: 'Só a certas horas', anyTime: 'Agora é a qualquer hora', hoursFrom: 'Das', hoursTo: 'Às', pushGira: 'Avisar-me quando', pushDock: { nobikes: 'Não houver bicicletas', bikes: 'Voltar a haver bicicletas', nodocks: 'Não houver docas livres', docks: 'Voltar a haver docas livres', idle: 'Ficar fora de serviço, ou voltar' }, dockHead: 'Estações a vigiar', dockNote: 'Escolhe as estações aqui ou no sino da própria estação.', dockHours: 'O aviso chega poucos minutos depois de acontecer.', checks: 'A uma hora certa', checksNote: 'À hora que escolheres: se a estação está em serviço, quantas bicicletas tem e quantas docas estão livres.', addCheck: 'Adicionar hora', rack: 'Estação', at: 'Hora', ridesHead: 'Lembretes de autocarros', ridesNote: 'À hora que escolheres, dizemos-te os próximos autocarros de uma linha numa estação de metro.', removeOne: 'Remover', addDock: 'Adicionar estação', dropDock: n => `Deixar de vigiar ${n}`, bell: 'Avisar-me desta estação', busLine: 'Linha', addRide: 'Adicionar autocarro', pushLine: l => `Avisar-me da linha ${l}`,
    pushNote: { busy: 'A ligar…', denied: 'As notificações estão bloqueadas. Dá autorização a este site nas definições do navegador ou do telemóvel.', failed: 'Não foi possível ligá-las agora. Tenta daqui a pouco.', unsaved: 'Não foi possível guardar no servidor. Voltamos a tentar quando abrires a página.', none: 'Este navegador não mostra notificações.' },
    get: { title: 'Instalar a app', why: 'Fica com ícone próprio e abre em ecrã inteiro.', need: 'No iPhone e no iPad, as notificações só funcionam com a app instalada.', now: 'Instalar', how: 'Como instalar', hide: 'Esconder os passos', done: 'App instalada', doneSub: 'Abre-a pelo ícone novo.', os: ['iPhone', 'Android', 'Computador'], steps: {
      ios: ['No Safari, toca em Partilhar. Se não o vires, está nos três pontos.', 'Escolhe «Adicionar ao ecrã principal».', 'Toca em «Adicionar», abre a app pelo ícone novo e liga lá as notificações.'],
      android: ['No Chrome, abre o menu dos três pontos.', 'Toca em «Adicionar ao ecrã principal» ou «Instalar app».', 'Confirma em «Instalar» e abre a app pelo ícone novo.'],
      pc: ['No Chrome ou no Edge, clica no ícone de instalar, no fim da barra do endereço.', 'Confirma em «Instalar».', 'No Safari do Mac: menu Ficheiro, «Adicionar à Dock».'] } },
    trips: 'Trajetos favoritos', tripsNote: 'À hora que escolheres, dizemos-te os próximos comboios e se há problemas no caminho.', addTrip: 'Adicionar trajeto', tripFromHere: 'Lembrar-me de um trajeto a partir daqui', from: 'De', dest: 'Para', when: 'Hora de partida', days: 'Dias', tell: 'Avisar', aheads: ['À hora', '15 m', '30 m', '1 h', '2 h'], ahead: s => `${s} antes`,
    dayNames: ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'], everyDay: 'Todos os dias', allDays: 'Todos', times: 'Escolher a hora', weekdays: 'Dias úteis', weekend: 'Fim de semana', saveTrip: 'Guardar', removeTrip: 'Remover trajeto', cancel: 'Cancelar',
    around: {
      dec: ',', locale: 'pt-PT', names: { carris: 'Carris', cm: 'Carris Metropolitana', gira: 'Gira' }, tiles: { gira: 'Gira', carris: 'Carris', cm: 'Carris M.' }, noticeWord: n => n === 1 ? 'aviso' : 'avisos', noNotices: 'Sem avisos nas linhas perto do metro.', carrisSite: 'Avisos no site da Carris', noticesHead: 'Avisos', onSite: 'no site oficial', idleDocks: n => `${plural(n, 'estação', 'estações')} fora de serviço`, allDocks: 'Todas as estações estão em serviço.', until: d => `até ${d}`, fromDay: d => `a partir de ${d}`, effects: { detour: 'Desvio', delays: 'Atrasos', fewer: 'Menos autocarros', none: 'Sem serviço', changed: 'Serviço alterado', more: 'Alteração de horário', stop: 'Paragem mudada' }, nearHead: 'Mais perto do centro do mapa', running: { carris: () => 'a circular', cm: () => 'a circular', gira: n => n === 1 ? 'bicicleta livre' : 'bicicletas livres' }, stationWord: n => n === 1 ? 'estação' : 'estações', idleWord: n => n === 1 ? 'estação fora de serviço' : 'estações fora de serviço', what: { carris: 'Autocarros e elétricos da cidade', cm: 'Autocarros à volta de Lisboa', gira: 'Bicicletas e ciclovias' }, none: 'Sem dados neste momento',
      kinds: { bus: 'Autocarro', tram: 'Elétrico', lift: 'Ascensor' }, seen: s => `Posição de há ${s < 60 ? Math.round(s / 5) * 5 + ' s' : Math.round(s / 60) + ' min'}`, giraNo: n => `Estação Gira ${n}`, open: (a, b) => `das ${a} às ${b}`, bikes: n => plural(n, 'bicicleta', 'bicicletas'),
      near: 'Autocarros aqui perto', nearGira: 'Gira mais próxima', live: 'Em direto', timetable: 'horário', more: n => `Mais ${n}`, fewer: 'Menos', wait: 'À procura de autocarros…', noBuses: 'Sem autocarros na próxima hora e meia.', noneOf: n => `Sem dados da ${n} neste momento.`, over: 'O horário da Carris que temos já acabou.',
      others: 'Outros transportes', routes: 'Carreiras', stopsHead: 'Paragens', docksHead: 'Estações Gira', seeking: 'A procurar…', notAll: 'Não foi possível carregar alguns resultados. Tenta de novo daqui a pouco.', noRoute: 'Não há nenhuma carreira com esse número.', noStops: 'Não temos as paragens desta carreira.', heads: 'Para onde vai', onRoute: () => 'a circular agora', stopCount: n => plural(n, 'paragem', 'paragens'),
      called: { gira: ['Gira', 'bicicletas', 'bikes'], carris: ['Carris', 'autocarros', 'elétricos', 'ascensores', 'elevadores'], cm: ['Carris Metropolitana', 'autocarros'] }, // what each answers to in the search
      parts: { bus: 'Autocarros', tram: 'Elétricos e ascensores', numbers: 'Números das linhas', stops: 'Paragens', docks: 'Estações', idle: 'Estações fora de serviço', lanes: 'Ciclovias', quiet: 'Ruas partilhadas com carros' },
      nextStop: (s, m) => `Próxima: ${s} · ${m}`, nextStops: 'Próximas paragens', estimate: 'estimativa', moreStops: (n, m, h) => `Mais ${plural(n + m, 'paragem', 'paragens')} até ${h}`, beyond: n => `E mais ${plural(n, 'paragem', 'paragens')} fora deste mapa.`,
      lostHead: 'Já não está no mapa', lost: 'Deixou de dizer onde está.', offWay: 'Fora do percurso habitual.', loading: 'A ver o percurso…', foot: n => `Posição em direto da ${n}, mostrada com alguns segundos de atraso. Os minutos são uma estimativa nossa, à velocidade do horário.`,
      docks: 'Docas', hours: 'Horário', isOpen: 'Aberta agora', isShut: 'Fechada agora', nearMetro: 'Metro mais próximo', noBikes: 'Não sabemos quantas bicicletas há neste momento.', counting: 'A contar as bicicletas…', giraOff: 'Liga a Gira em Mapa e definições para veres quantas bicicletas há.', outOfUse: 'Fora de serviço',
      reported: s => `Em direto · ${s < 60 ? 'agora mesmo' : 'há ' + Math.round(s / 60) + ' min'}`, bikeWord: n => n === 1 ? 'bicicleta' : 'bicicletas', dockWord: n => n === 1 ? 'doca livre' : 'docas livres', split: (e, c) => `${plural(e, 'elétrica', 'elétricas')}, ${plural(c, 'clássica', 'clássicas')}`, electric: 'Elétricas', classic: 'Clássicas', bikesKey: 'Bicicletas', freeKey: 'Livres', idleKey: n => `${n} ${n === 1 ? 'indisponível' : 'indisponíveis'}`,
      credits: (d, live) => `Autocarros e elétricos: Carris e Transportes Metropolitanos de Lisboa (Carris Metropolitana), posições em direto e horários. Estações Gira: <a href="https://dados.emel.pt" target="_blank" rel="noopener">EMEL</a>${d ? `, ${d}` : ''}, resumidas, <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.pt" target="_blank" rel="noopener">CC BY-SA 4.0</a>. ${live ? 'Bicicletas e docas livres: o próprio serviço da Gira, cerca de uma vez por minuto; não são dados abertos. ' : ''}Ciclovias na cidade e número de docas de cada estação: <a href="https://geodados-cml.hub.arcgis.com" target="_blank" rel="noopener">Câmara Municipal de Lisboa</a>.`
    },
    hype: {
      open: 'Dar Hype ao projeto', title: 'Gostas deste mapa?', close: 'Fechar', many: 'Hype', first: 'Dá o primeiro!', give: 'Dar Hype', thanks: 'Obrigado!',
      what: 'Mostra que sim! Se o Hype encher a carruagem, a próxima paragem pode ser uma app nativa.',
      full: 'Já houve muito Hype desta ligação hoje. Tenta outra vez amanhã.', failed: 'O teu Hype não foi contado. Tenta outra vez daqui a pouco.'
    },
    news: {
      title: 'Novidades', version: 'Versão 2', row: 'Novidades', close: 'Fechar', done: 'Ir para o mapa',
      lead: 'A versão 2 traz uma nova interface e acrescenta autocarros, elétricos e bicicletas ao mapa do metro. Seguem-se as principais alterações.',
      thanks: 'Agradecimento especial', role: 'Contribuidor desta versão', site: 'Site pessoal',
      all: ['Obrigado à comunidade', 'Um agradecimento especial a todos pelo feedback e pelo acolhimento dado a este projeto.'],
      says: [CONFIG.gira ? ['Gira 407: já há bicicletas', '3 bicicletas e 11 docas livres.'] : ['Linha Amarela: perturbações', 'Existem perturbações na circulação.'], ['Autocarro 1706 · Colégio Militar/Luz', 'Para Casal Mira: 4 min, 19 min, 34 min.']],
      parts: [
        ['Nova interface', 'A interface foi redesenhada e está mais clara e fluida.', `No telemóvel, o painel acompanha o dedo e toda a experiência foi melhorada. Os cartões das estações, das linhas e dos comboios foram refeitos, o modo escuro está disponível em toda a aplicação e as transições entre páginas, ambientes e temas são mais suaves. Foram acrescentados atalhos de teclado, e a página inicial indica quantos comboios, autocarros${CONFIG.gira ? ', bicicletas' : ''} e estações existem no momento.`, ''],
        ['Autocarros e elétricos', 'Os veículos da Carris e da Carris Metropolitana aparecem no mapa, em direto e em 3D.', 'É possível seguir qualquer um deles, com a linha e as próximas paragens. Cada estação de metro apresenta os autocarros que param nas proximidades, e são indicados os desvios e as paragens alteradas da Carris Metropolitana.', 'Seguir um autocarro'],
        ['Gira', 'De perto, as estações são apresentadas em 3D, com as docas.', `Ao abrir uma estação, o mapa aproxima-se até se ver cada doca. As ciclovias da cidade também estão no mapa.${CONFIG.gira ? ' As estações fora de serviço estão assinaladas e podem ser ocultadas.' : ''}`, 'Ver uma estação'],
        ['Metro', 'O comboio que está a ser seguido tem um cartão próprio, com as próximas paragens.', 'Foram acrescentados os símbolos das linhas, também em cima dos comboios. Os comboios circulam pela esquerda, como na realidade, e onde duas linhas se cruzam uma delas passa em viaduto. Foram adicionados os avisos de serviço e o estado dos transportes, no topo da página inicial. Há também um novo modo de visualização das chegadas, de metro e de autocarro: a hora ou o tempo que falta para chegar. A partilha de um comboio inclui a linha, o destino e a posição. À noite, a aplicação indica que o metro está encerrado. O horário é válido até 31 de julho de 2027 e tem em conta os feriados.', 'Seguir um comboio'],
        ['Mapa e ambientes', 'O mapa inclui customizações avançadas, desde o relevo a ambientes.', 'Nas definições é possível escolher o que aparece no mapa de ponta a ponta, incluindo os nomes das zonas e ruas, construções em 3D, detalhes do mapa e meios de transporte ao detalhe, como ciclovias, estações, paragens de autocarro e muito mais. O modo Explorar permite relaxar e percorrer a cidade numa vista 3D de transportes. E não podia faltar um toque especial: as pontes que ligam as margens do Tejo foram personalizadas.', 'Explorar a cidade'],
        ['Notificações', 'É possível receber alertas e informações sobre os transportes.', `As notificações avisam sobre problemas nas linhas de metro, nas estações e nos autocarros da Carris Metropolitana. Há também notificações para os trajetos favoritos, com os próximos comboios à hora de partida, e para os próximos autocarros, a uma hora definida.${CONFIG.gira ? ' Nas estações Gira, é possível saber quando uma fica sem bicicletas ou sem docas livres, volta a ter ou fica fora de serviço, ou receber o estado de uma estação a uma hora personalizada.' : ''}`, 'Escolher notificações'],
        ['No telemóvel', 'Uma experiência que parece mais viva e nativa.', `As transições, os botões, os gestos e tudo o resto parecem mais suaves e responsivos. A pesquisa abre com todas as linhas e estações listadas. A aplicação web (PWA) pode ser instalada no telemóvel${CONFIG.push ? ', permitindo receber notificações' : ''}, no iPhone a visualização é de ponta a ponta do ecrã, e muito mais!`, '']
      ]
    },
    about: 'Sobre', tag: 'Os transportes de Lisboa, em direto.', lead: 'Metro, autocarros, elétricos e bicicletas, no sítio onde estão agora. Toca num e segue viagem com ele.',
    howHead: 'Como funciona', howText: 'O Metro publica quando os próximos comboios chegam a cada cais, e o mapa calcula onde vai cada um. Entre estações é uma estimativa. Sem dados em direto, segue o horário.',
    expired: 'O horário que usamos já acabou. Sem dados em direto, os comboios podem estar no sítio errado.',
    privacyHead: 'Privacidade', privacyText: `A tua localização nunca sai do teu dispositivo. Sem cookies nem contas. ${CONFIG.push ? 'Se ligares as notificações, o nosso servidor guarda as linhas e os trajetos que escolheste e o endereço do teu navegador para as receber, até as desligares. ' : ''}A Cloudflare conta as visitas.`,
    dataHead: 'Dados', dataText: (osm, ofm, omt, dem) => `Metropolitano de Lisboa (chegadas em direto, CC BY 4.0, e horário), © contribuidores do ${osm}, ${ofm}, © ${omt}. Altitudes: ${dem}. Sem qualquer ligação ao Metropolitano de Lisboa.`,
    people: 'Contribuidores', profile: n => `${n} no GitHub`, source: 'Código-fonte',
    keysHead: 'Atalhos', keys: ['Perto de mim', 'Seguir o comboio selecionado', 'Procurar', 'Voltar', 'Mover (ou as setas)', 'Rodar', 'Mais depressa', 'Zoom', 'Atalhos'], or: 'ou'
  }
};
// the saved choice, else Portuguese on /pt, else whichever of Portuguese or English the browser lists first
let lang;
try { lang = localStorage.getItem('lang'); } catch {}
if (lang !== 'pt' && lang !== 'en') lang = location.pathname === '/pt' || /^pt/i.test(navigator.languages.find(l => /^(pt|en)\b/i.test(l))) ? 'pt' : 'en';
let tr = TXT[lang];
const km = m => (m / 1000).toFixed(1).replace('.', tr.dec) + ' km';
const narrow = () => innerWidth <= 600;

// ---------- geometry ----------
// distances along a line use the timetable build's metric (KX, KY); positions are metres in the renderer's Mercator frame
const LAT0 = 38.73, KX = 111320 * Math.cos(LAT0 * Math.PI / 180), KY = 110540;
const TL = window.TrainLayer, { toXY, toLL } = TL.frame;
const TRAIN_LEN = 105, NCARS = 6, CAR = TL.LEN, STEP = CAR + 0.95;

const G = {};
for (const id of LINE_IDS) {
  const pts = M.lines[id].pts, cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot((pts[i][0] - pts[i - 1][0]) * KX, (pts[i][1] - pts[i - 1][1]) * KY));
  // round the corners (Chaikin), carrying the distance along so timetable positions still match
  let q = pts.map((p, i) => [...toXY(p), cum[i]]);
  for (let n = 0; n < 2; n++) q = [q[0], ...q.slice(1).flatMap((b, i) => [0.25, 0.75].map(f => b.map((v, j) => q[i][j] + (v - q[i][j]) * f))), q[q.length - 1]];
  G[id] = { xs: q.map(p => [p[0], p[1]]), cum: q.map(p => p[2]), len: cum[cum.length - 1] };
}
function at(g, m) {
  m = Math.max(0, Math.min(g.len, m));
  let lo = 0, hi = g.cum.length - 1;
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (g.cum[mid] <= m) lo = mid; else hi = mid; }
  const t = (m - g.cum[lo]) / ((g.cum[hi] - g.cum[lo]) || 1);
  const a = g.xs[lo], b = g.xs[hi];
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}
function clampHead(line, head, dir) { const g = G[line]; return dir > 0 ? Math.max(head, TRAIN_LEN) : Math.min(head, g.len - TRAIN_LEN); }
// piece of track between two distances, shifted `off` metres to the right of the way it goes: [x, y, dirX, dirY]
function piece(g, m0, m1, off) {
  const a = at(g, m0), b = at(g, m1), dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy) || 1, ux = dx / n, uy = dy / n;
  return [(a[0] + b[0]) / 2 + uy * off, (a[1] + b[1]) / 2 - ux * off, ux, uy];
}
// what the ride camera looks at (just behind the front car) and the compass heading there
function trainPose(t) {
  if (t.pose) return t.pose(); // a bus (around.js)
  const g = G[t.p.line], dir = t.p.dir, m = clampHead(t.p.line, t.m, dir) - dir * 30, [x, y] = piece(g, m - dir * 25, m + dir * 25, OFF);
  const [, , ux, uy] = piece(g, m - dir * 40, m + dir * 40, 0);
  return { center: toLL([x, y]), bearing: Math.atan2(ux, uy) * 180 / Math.PI };
}
// trains are drawn at real size up close and thicker when zoomed out, so they stay visible
// the metro runs on the left, on all four lines, as Portugal's railways do
const OFF = -1.75, WPX = [[9, 1.6], [10.5, 3], [12, 4.6], [13, 5.8], [14, 7], [15, 8.4], [16, 9]];
function trainScale(z) {
  let w = z <= WPX[0][0] ? WPX[0][1] : 9;
  for (let i = 1; i < WPX.length; i++) if (z > WPX[i - 1][0] && z <= WPX[i][0]) w = WPX[i - 1][1] + (WPX[i][1] - WPX[i - 1][1]) * (z - WPX[i - 1][0]);
  return Math.max(1, w * MPP / 2 ** z / 2.8);
}
const MPP = 40075016.686 * Math.cos(38.745 * Math.PI / 180) / 512; // metres per pixel at zoom 0
const mpx = (m, z) => m / (MPP / 2 ** z);
// half the width of the track bed in metres, as the map draws it
const BED = [...WPX.map(([z, w]) => [z, w * 2.3]), [17, mpx(9.4, 17)]];
function bedHalf(z) {
  const i = BED.findIndex(b => z < b[0]);
  if (i < 0) return 4.7;
  const [z0, a] = BED[Math.max(0, i - 1)], [z1, b] = BED[i], f = i ? (2 ** (z - z0) - 1) / (2 ** (z1 - z0) - 1) : 0;
  return (a + (b - a) * f) * MPP / 2 ** z / 2;
}
// where lines cross one goes over the other; the viaducts flatten out as you zoom away
const BRIDGES = Bridges.find(G);
function fitBridges(z) { const f = Math.min(1, Math.max(0, (z - 14.2) / 0.8)); for (const b of BRIDGES) Bridges.fit(b, trainScale(z), bedHalf(z), f * f * (3 - 2 * f)); }
// a line for the map, cut where a viaduct takes its place: those parts (span) only show from afar
const SPAN = 90; // metres each way: more than the gap under any viaduct, less than its ramps
function trackParts(id) {
  const g = G[id], cuts = BRIDGES.filter(b => b.line === id).map(b => b.m).sort((a, b) => a - b).flatMap(m => [m - SPAN, m + SPAN]), ms = [0, ...cuts, g.len];
  return ms.slice(1).map((to, i) => ({
    type: 'Feature', properties: { id, color: COLOR[id], ...(i % 2 ? { span: 1 } : {}) },
    geometry: { type: 'LineString', coordinates: [at(g, ms[i]), ...g.xs.filter((_, k) => g.cum[k] > ms[i] && g.cum[k] < to), at(g, to)].map(toLL) }
  }));
}
const rise = (line, m) => { let h = 0; for (const b of BRIDGES) if (b.line === line) h = Math.max(h, Bridges.height(b, m)); return h; };

// ---------- stations & patterns ----------
const ST = Object.fromEntries(M.stations.map(s => [s.id, s]));
// put each station on the drawn track; interchanges whose platforms are far apart get a second dot (alt)
for (const s of M.stations) {
  const [a, b] = s.lines.sort().map(l => toLL(at(G[l], M.lines[l].m[s.id])));
  const near = b && distM(a, b) <= 12;
  [s.lon, s.lat] = near ? [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] : a;
  if (b && !near) s.alt = b;
}
const LO = {};
for (const l of LINE_IDS) LO[l] = Object.entries(M.lines[l].m).sort((a, b) => a[1] - b[1]);
const rank = (l, id) => LO[l].findIndex(e => e[0] === id);
const nb = (l, id, dir) => LO[l][rank(l, id) + dir]?.[0];
const P = M.patterns.map(([line, st, times]) => {
  const head = ST[st[st.length - 1]].name;
  const ms = st.map(s => M.lines[line].m[s]);
  const idx = Object.fromEntries(st.map((s, i) => [s, i]));
  return { line, st, times, head, ms, idx, dur: times[times.length - 1], dir: Math.sign(ms[ms.length - 1] - ms[0]) };
});
const ends = Object.fromEntries(LINE_IDS.map(l => [l, [ST[LO[l][0][0]].name, ST[LO[l][LO[l].length - 1][0]].name]]));

// ---------- Lisbon time ----------
let tzOff = 0;
function calcTz() {
  const d = new Date();
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Lisbon', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(d).map(x => [x.type, x.value]));
  tzOff = Date.UTC(+p.year, p.month - 1, +p.day, +p.hour, +p.minute, +p.second) - Math.floor(d.getTime() / 1000) * 1000;
}
calcTz(); setInterval(calcTz, 60000);
function now() { const w = Date.now() + tzOff; const day = Math.floor(w / 864e5); return { day, sec: (w - day * 864e5) / 1000 }; }
const pad = n => String(n).padStart(2, '0');
function ymd(day) { const d = new Date(day * 864e5); return d.getUTCFullYear() + pad(d.getUTCMonth() + 1) + pad(d.getUTCDate()); }
function dayType(day) {
  if (M.holidays.includes(ymd(day))) return 'we';
  const w = new Date(day * 864e5).getUTCDay();
  return w === 0 || w === 6 ? 'we' : 'wd';
}
const hhmm = s => { s = ((Math.round(s / 60) % 1440) + 1440) % 1440; return pad(Math.floor(s / 60)) + ':' + pad(s % 60); };

// all runs of the service days touching "now": [day, offset] where offset shifts that day's clock to today's
function serviceDays(day) { return [[day - 1, -86400], [day, 0], [day + 1, 86400]]; }

function posOf(p, rel) {
  const T = p.times, n = p.st.length;
  for (let i = 0; i < n; i++) {
    const a = T[2 * i], d = T[2 * i + 1];
    if (rel <= d) {
      if (rel >= a || i === 0) return { m: p.ms[i], i, dwell: true };
      const pd = T[2 * i - 1], f = (rel - pd) / ((a - pd) || 1);
      const e = 0.5 - 0.5 * Math.cos(Math.PI * f);
      return { m: p.ms[i - 1] + (p.ms[i] - p.ms[i - 1]) * e, i, dwell: false };
    }
  }
  return { m: p.ms[n - 1], i: n - 1, dwell: true };
}

// days with a Metro strike, each with the stations that open: no timetable trains, only the ones Metro reports live
const STRIKES = { '20261231': ['RB', 'PO', 'CM', 'JZ', 'SS', 'MP', 'BC', 'SP', 'OD', 'CG', 'SA', 'RA', 'TE', 'AM', 'RO', 'CS', 'AP', 'OR'] };
const strike = day => ymd(day) in STRIKES;
// a day's service ends at 3:00 the next night
const serviceDay = () => { const { day, sec } = now(); return sec < 3 * 3600 ? day - 1 : day; };
// the strike to tell about, from 14:00 the day before: its open stations, and whether it is in force
function strikeNow() {
  const { day, sec } = now(), on = strike(serviceDay());
  const d = on ? serviceDay() : strike(day) ? day : sec >= 14 * 3600 && strike(day + 1) ? day + 1 : null;
  return d === null ? null : { on, open: STRIKES[ymd(d)] };
}
// nights Metro shuts early, in seconds of that day: no timetable trains after it
const EARLY = { '20261230': 23 * 3600 };
const shutEarly = () => { const { day, sec } = now(), d = serviceDay(); return sec + (day - d) * 86400 >= EARLY[ymd(d)]; };

function activeTrains() {
  const { day, sec } = now();
  const out = [];
  for (const [d, off] of serviceDays(day).slice(0, 2)) {
    if (strike(d) || shutEarly()) continue;
    const t = sec - off;
    for (const [pi, t0] of M.trips[dayType(d)]) {
      if (t0 > t) break;
      const p = P[pi];
      if (t > t0 + p.dur) continue;
      out.push({ key: d + ':' + pi + ':' + t0, d, pi, t0, p, rel: t - t0, ...posOf(p, t - t0) });
    }
  }
  return out;
}
// ---------- live trains ----------
// each live train becomes a short pattern of its own, with times in unix seconds, so posOf drives it like a timetable one
const DW = 22, VMAX = 25; // seconds at a stop; fastest a train is shown moving, m/s
const RUN = { A: {}, B: {}, C: {}, D: {} }; // seconds from leaving a stop to reaching the next
for (const [l, st, times] of M.patterns) for (let i = 1; i < st.length; i++) RUN[l][st[i - 1] + '>' + st[i]] = times[2 * i] - times[2 * i - 1];
const run = (l, a, b) => RUN[l][a + '>' + b] || 80;
const LT = new Map();
let feed = null, skew = 0, isLive = false; // isLive: at least one line is
let on = {}; // which lines are live; the others follow the timetable
const srv = () => Date.now() + skew;
function pattern(line, rows, dir, head) { // rows: [stop, arrival, departure]
  const st = rows.map(r => r[0]);
  return { line, st, times: rows.flatMap(r => [r[1], r[2]]), head, ms: st.map(s => M.lines[line].m[s]), idx: Object.fromEntries(st.map((s, i) => [s, i])), dur: rows[rows.length - 1][2], dir };
}
function liveTrip(train) {
  const l = train.line, m = M.lines[l].m, [first, t0, dir, dest] = train.s[0], leg = [[first, t0]];
  let j = 1;
  for (; j < train.s.length && train.s[j][2] === dir; j++) if ((m[train.s[j][0]] - m[leg[leg.length - 1][0]]) * dir > 0) leg.push(train.s[j]);
  // most termini list only the departure: estimate the arrival there
  const [end, endAt] = leg[leg.length - 1], turn = train.s[j]?.[0];
  if (turn && turn !== end && nb(l, end, dir) === turn) leg.push([turn, endAt + DW + run(l, end, turn)]);
  const back = nb(l, first, -dir), ahead = nb(l, first, dir);
  if (!back && leg.length < 2) leg.push([ahead, t0 + run(l, first, ahead)]);
  const rows = leg.map(([s, a], i) => [s, a, !i && !back ? a : a + Math.min(DW, 0.3 * ((leg[i + 1]?.[1] ?? Infinity) - a))]);
  const q = train.p;
  if (back) { // leaves the stop behind when it really did, if known, and otherwise at the usual running time
    const r = run(l, back, first), d = q && q[0] === back && q[2] === dir ? Math.min(t0 - 0.8 * r, Math.max(t0 - 1.8 * r, q[1] + DW)) : t0 - r;
    rows.unshift([back, d, d]);
  }
  // about to start from a terminus it may still be rolling into: show that last stretch first
  let roll = null;
  if (!back && q && q[2] === -dir && q[0] === ahead) {
    const a = q[1] + DW + run(l, ahead, first);
    roll = { until: a + 5, p: pattern(l, [[ahead, q[1], q[1] + DW], [first, a, a]], q[2], ST[first].name) };
  }
  return { trip: pattern(l, rows, dir, ST[dest].name), roll, idle: !back && !q && t0 - srv() / 1000 > 600 };
}
// where a live train is shown: eases towards its estimate, and waits rather than reverse over small corrections
function step(t) {
  const rel = srv() / 1000, p = t.roll && rel < t.roll.until ? t.roll.p : t.trip, pos = posOf(p, rel), T = performance.now();
  let { m, i, dwell } = pos, held = false;
  const gap = t.p ? (m - t.m) * p.dir : 0;
  if (t.p && t.p.dir === p.dir && Math.abs(gap) <= 800) {
    held = gap < -20;
    const dt = T - t.T;
    m = gap >= 0 ? t.m + p.dir * Math.min(gap * (1 - Math.exp(-dt / 1500)), VMAX * dt / 1000) : gap > -150 ? t.m : t.m + (m - t.m) * (1 - Math.exp(-dt / 3000));
  }
  if (Math.abs(m - pos.m) > 1) { // next stop as seen from the shown position
    i = 0; while (i < p.st.length - 1 && (p.ms[i] - m) * p.dir < -2) i++;
    const d = Math.abs(p.ms[i] - m);
    dwell = d < 3 || (pos.dwell && pos.i === i && d < 30);
  }
  Object.assign(t, { p, rel, m, i, dwell, held: held && !dwell, T });
}
// a line is live when Metro was read recently; one without trains only counts if that is believable.
// When Metro says it is closed there are no trains to show, except at night: there the timetable has the first ones of the morning
function liveLines(tt) {
  const fresh = !!feed && srv() - feed.at < 120000, has = new Set();
  for (const [k, t] of LT) if (!t.gone) has.add(k.slice(-1));
  return Object.fromEntries(LINE_IDS.map(l => [l, fresh && (feed.closed ? tt.length > 0 : has.has(l) || !tt.some(t => t.p.line === l) || !!feed.lines?.[l])]));
}
// Metro's notices, joined and explained (alerts.js); null while Metro isn't telling us
let noticesFor = null, noticesNow = null;
function notices() {
  if (!feed?.lines || srv() - feed.at > 600000) return null;
  if (noticesFor !== feed.lines) { noticesFor = feed.lines; noticesNow = Notices.list(feed.lines, l => LO[l].map(([id]) => [id, ST[id].name])); }
  return noticesNow;
}
// what needs attention: not a line that is just closed for the night; a strike counts, even without live data
const strikeAlert = st => st ? [{ kind: 'strike', lines: [], text: tr.strike + (st.on ? ' ' + tr.strikeLive : ''), cause: '', between: null, open: st.open }] : [];
const alerts = () => [...strikeAlert(strikeNow()), ...(notices() || []).filter(n => n.kind !== 'closed')];
const alertOf = l => alerts().find(n => n.lines.includes(l));
const alertTone = n => n.kind === 'halted' || n.kind === 'strike' ? 'bad' : n.kind === 'special' || n.kind === 'notice' ? 'info' : 'old';
const alertDot = n => `<span class="dot ${alertTone(n)}"></span>`;
const alertTitle = n => (n.kind === 'strike' ? tr.strikeDay : tr.kinds[n.kind]) + (n.cause ? ' · ' + tr.causes[n.cause] : '');
// back from another app, the live data needs a moment before a ride is judged lost
let shownAt = 0, gotAt = 0; // gotAt: when the last answer came in
document.addEventListener('visibilitychange', () => { shownAt = Date.now(); });
// pick the source of trains and drop the ones that stopped reporting
function refresh() {
  for (const [k, t] of LT) if (!t.here && Date.now() - t.seen > 30000) { t.gone = true; t.held = t.dwell = false; if (k !== S.train) LT.delete(k); }
  const tt = activeTrains();
  on = liveLines(tt); isLive = LINE_IDS.some(l => on[l]);
  live = [...[...LT.values()].filter(t => !t.gone && !t.idle && on[t.trip.line]), ...tt.filter(t => !on[t.p.line])];
  for (const t of live) if (t.live) step(t);
  // the selected train belongs to the other source: fall back to its line, leaving the camera alone
  const l = S.train && !isBus(S.train) && findTrain(S.train).p.line;
  if (l && !document.hidden && (S.train[0] === 'L') !== on[l] && Date.now() - shownAt > (gotAt > shownAt ? 5000 : 30000)) {
    if ((over(S.view) ? S.under : S.view) !== 'train') { S.train = null; S.follow = false; }
    else if (!over(S.view)) pickLine(l, true);
    else { S.under = 'line'; S.line = l; S.train = null; S.follow = false; applyLine(); }
  }
  paintSrc();
}
const bar = document.getElementById('bar'), statusEl = document.getElementById('status'), alertBtn = document.getElementById('alertBtn');
function paintSrc() {
  const age = isLive ? Math.round((srv() - feed.at) / 1000) : 0, old = age > 45;
  const [long, short] = !isLive ? tr.srcTt : old ? tr.srcOld(age) : tr.srcLive;
  const dot = 'dot' + (!isLive ? ' off' : old ? ' old' : ''), src = document.querySelector('.run .src');
  for (const d of document.querySelectorAll('.status .dot, .run .dot')) if (d.className !== dot) d.className = dot;
  if (src.textContent !== short) src.textContent = short;
  const al = alerts(), n = al.length, mark = alertBtn.lastElementChild;
  // on phones there is no clock: the dot is on this button, and turns to the colour of a notice
  const sign = n ? 'dot ' + alertTone(al[0]) : dot;
  if (mark.previousElementSibling.className !== sign) mark.previousElementSibling.className = sign;
  mark.hidden = !n;
  if (mark.textContent !== String(n)) mark.textContent = n;
  alertBtn.setAttribute('aria-label', (n ? tr.nAlerts(n) : tr.alerts) + (narrow() ? `. ${long}` : ''));
  if (statusEl.title !== long) { statusEl.title = long; statusEl.setAttribute('aria-label', `${long}. ${tr.aboutBtn}`); }
}
function receive(j) {
  if (!Array.isArray(j.trains)) return;
  gotAt = Date.now(); skew = j.now - gotAt; feed = j;
  for (const t of LT.values()) t.here = false;
  for (const train of j.trains) {
    const key = 'L' + train.id;
    let t = LT.get(key);
    if (!t) LT.set(key, t = { key, live: true });
    Object.assign(t, liveTrip(train), { here: true, gone: false, seen: Date.now() });
    step(t);
  }
  refresh(); render();
}
async function poll() {
  try {
    const r = await fetch('/api/live', { signal: AbortSignal.timeout?.(8000) });
    if (r.ok) receive(await r.json());
  } catch {}
}
// one WebSocket per visit, closed while the page is hidden; the server sends an answer about every 10 s
let ws = null, heard = 0, tries = 0, again = 0, gotFirst;
const first = new Promise(r => { gotFirst = r; });
function connect() {
  clearTimeout(again);
  if (ws || document.hidden) return;
  const s = ws = new WebSocket(location.origin.replace('http', 'ws') + '/api/live');
  heard = Date.now();
  s.onmessage = e => { if (ws !== s) return; heard = Date.now(); tries = 0; receive(JSON.parse(e.data)); gotFirst(); };
  s.onclose = () => { if (ws === s) lost(); };
}
// try again after 2, 4, 8... up to 60 s, not everyone at once; meanwhile ask for a single answer if ours is old
function lost() {
  ws = null;
  if (document.hidden) return;
  if (!feed || srv() - feed.at > 30000) poll().then(gotFirst);
  again = setTimeout(connect, Math.min(60, 2 ** ++tries) * 1000 * (0.75 + Math.random() / 2));
}
function hangUp() { const s = ws; ws = null; clearTimeout(again); s?.close(); }
setInterval(() => { if (ws && Date.now() - heard > 45000) { hangUp(); lost(); } }, 5000); // a phone that changed network may never hear that the connection died
document.addEventListener('visibilitychange', () => { if (document.hidden) hangUp(); else connect(); });

// move already-known trains to the current second without rescanning the timetable
function advance(ts) {
  const { day, sec } = now();
  for (const t of ts) if (t.live) { if (!t.gone) step(t); } else { t.rel = sec + (day - t.d) * 86400 - t.t0; Object.assign(t, posOf(t.p, Math.min(t.rel, t.p.dur))); }
}
const isBus = key => key?.[0] === 'B'; // S.train can also be a bus or a tram, 'B:carris:2766': the ride is the same
function findTrain(key) {
  if (isBus(key)) return around.ride(key);
  if (key[0] === 'L') { const t = LT.get(key); if (!t.gone) step(t); return t; }
  const [d, pi, t0] = key.split(':').map(Number);
  const { day, sec } = now();
  const p = P[pi];
  const rel = sec + (day - d) * 86400 - t0;
  return { key, d, pi, t0, p, rel, done: rel > p.dur, ...posOf(p, Math.min(rel, p.dur)) };
}

// ---------- static text ----------
// what index.html holds; runs before the first paint of the panel and again on a language switch
// what the location button shows: where you are, or the nearest station
const NEARS = ['me', 'station'];
let nearPick = 'me'; try { if (localStorage.getItem('near') === 'station') nearPick = 'station'; } catch {}
function applyStatic() {
  const $ = s => document.querySelector(s), label = (s, v) => $(s).setAttribute('aria-label', v);
  document.documentElement.lang = tr.code;
  document.title = tr.title;
  label('#map', tr.map); label('#handle', tr.panel); label('#q', tr.search); label('#sclose', tr.closeSearch);
  label('#compass', tr.north); label('#setBtn', tr.settings); label('#near', nearPick === 'me' ? tr.here : tr.nearest); label('#bar', tr.canvas); label('#credit', tr.aboutBtn); label('#name', CONFIG.name + '. ' + tr.aboutBtn); label('#gear', tr.settings); $('#gear').title = tr.settings;
  for (const [id, v] of [['#compass', tr.north], ['#setBtn', tr.settings], ['#alertBtn', tr.alerts], ['#near', nearPick === 'me' ? tr.here : tr.nearest]]) $(id).title = v;
  for (const [id, v] of [['#near', nearPick === 'me' ? tr.here : tr.near], ['#alertBtn', tr.alertsBtn], ['#setBtn', tr.canvas]]) $(id + ' span').textContent = v;
  $('#q').placeholder = tr.placeholder;
  paintSrc();
  document.documentElement.classList.add('ready');
}
{ const mark = Wordmark(CONFIG.name), name = document.getElementById('name'); if (mark) name.innerHTML = mark; else { name.textContent = CONFIG.name; name.classList.add('said'); } }
applyStatic();
boot('panel');

// ---------- light or dark, flat or terrain ----------
const kept = (k, all) => { try { const v = localStorage.getItem(k); return all.includes(v) ? v : all[0]; } catch { return all[0]; } };
const keep = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
const THEMES = ['auto', 'light', 'dark'], MAPS = ['standard', 'terrain'], SYS = matchMedia('(prefers-color-scheme: dark)');
let themePick = kept('theme', THEMES), mapType = kept('map', MAPS);
let byClock = kept('times', ['left', 'at']) === 'at'; // arrivals as the time of day, not as the minutes left
let scenePick = kept('scene', Scene.ALL), scene = Scene.now(scenePick);
// sunset and night are dark by nature; the other scenes come in both
const theme = () => Scene.dark(scene) ? 'dark' : themePick !== 'auto' ? themePick : SYS.matches ? 'dark' : 'light';
const lit = () => scene !== 'plain' && theme() === 'dark'; // windows and trains lit
// what the visitor took off the map: kinds of things and lines. What they open shows all the same
const SHOWS = ['trains', 'stations', 'names', 'tracks', 'colours']; // of the metro; colours belongs to tracks. 'metro' is all of it
const CITY = ['build', 'areas', 'streets']; // of the city under it: the 3D buildings and the names
const WORDS = { areas: /^(label_|airport$|water)/, streets: /^highway-name/ }; // the layers with those names
const off = new Set();
try { for (const k of JSON.parse(localStorage.getItem('off')) || []) if (SHOWS.includes(k) || LINE_IDS.includes(k) || k === 'metro' || CITY.includes(k)) off.add(k); } catch {}
const lineOn = l => (!off.has(l) && !off.has('metro')) || S.line === l;
const trainOn = t => t.key === S.train || (!off.has('trains') && lineOn(t.p.line));
const stationOn = s => s.id === S.station || (!off.has('stations') && s.lines.some(lineOn));
function setOff(k) {
  if (!k) { for (const x of off) if (!CITY.includes(x) && x !== 'metro') off.delete(x); around.whole(); } else if (!off.delete(k)) off.add(k);
  keep('off', JSON.stringify([...off]));
  document.getElementById('setBtn').classList.toggle('cut', off.size > 0);
  // each thing fades by itself, so the page stays still
  applyLine(); lastLab = 0; render();
  if (WORDS[k]) return words(k, true);
  if (k !== 'build') return;
  if (off.has('build')) { solid(); setTimeout(() => { if (off.has('build')) dress(); }, 400); } else dress();
}
// the names of the city, one kind at a time: they fade, and only then does the map stop laying them out
function words(k, soft) {
  const none = off.has(k), layers = map.getStyle().layers.filter(l => l.type === 'symbol' && WORDS[k].test(l.id)).map(l => l.id);
  const show = v => { for (const id of layers) map.setLayoutProperty(id, 'visibility', v); };
  if (!none) show('visible');
  for (const id of layers) map.setPaintProperty(id, 'text-opacity', none ? 0 : MapStyle.paintOf(id, theme(), mapType, scene)?.['text-opacity'] ?? 1);
  if (none && soft) setTimeout(() => { if (off.has(k)) show('none'); }, 400); else if (none) show('none');
}
// buildings step back while you ride along; with lit windows they stay whole, or you'd see one house through the next
const solid = () => {
  const none = off.has('build');
  map.setPaintProperty('b3d', 'fill-extrusion-opacity', none ? 0 : scene !== 'plain' ? 1 : faded ? 0.7 : 0.85);
  map.setPaintProperty('roofs', 'fill-extrusion-opacity', none ? 0 : 1);
  Scene.lower(map, tour.on || (faded && scene !== 'plain'));
};
function dress() {
  document.documentElement.dataset.theme = theme();
  document.querySelector('meta[name=theme-color]').content = MapStyle.paintOf('background', theme(), mapType, scene)['background-color'];
  document.getElementById('setBtn').classList.toggle('cut', off.size > 0);
  if (!map.getLayer('track')) return;
  MapStyle.apply(map, theme(), mapType, scene);
  trainGL.night(lit() ? 1 : 0); solid();
  if (off.has('build')) for (const l of ['b3d', 'roofs']) map.setLayoutProperty(l, 'visibility', 'none');
  for (const k in WORDS) if (off.has(k)) words(k);
  map.setLayerZoomRange('building', 13, off.has('build') ? 24 : 15); // without the 3D ones their outlines stay on the ground
  around.dress();
}
// a picture of the map as it was lies over it until the new look has loaded, then melts away. The page itself stays live,
// and its colours turn along with it (--ink and the others in app.css)
let was = null;
function soften(change) {
  if (RM.matches || document.hidden || !map.getLayer('track')) return change();
  const real = map.getCanvas(), pic = document.createElement('canvas'), g = pic.getContext('2d');
  pic.className = 'was'; pic.width = real.width; pic.height = real.height; pic.style.cssText = `width:${real.style.width};height:${real.style.height}`;
  map.redraw(); g.drawImage(real, 0, 0); // a WebGL picture can only be copied right after it is drawn
  if (was) { g.globalAlpha = +getComputedStyle(was).opacity; g.drawImage(was, 0, 0); was.remove(); }
  was = pic; real.after(pic);
  change();
  const t0 = performance.now(); let n = 0;
  const wait = () => {
    if (was !== pic) return;
    const moving = map.isMoving(), T = performance.now() - t0;
    if (!moving && T < 500 && (++n < 4 || !map.areTilesLoaded())) return requestAnimationFrame(wait);
    const end = () => { pic.remove(); if (was === pic) was = null; };
    pic.animate([{ opacity: 1 }, { opacity: 0 }], { duration: moving ? 450 : 900, easing: 'cubic-bezier(.45,0,.3,1)', fill: 'forwards' }).onfinish = end; // an old picture of a moving map goes sooner
  };
  requestAnimationFrame(wait);
}
SYS.addEventListener?.('change', () => soften(dress));
function setScene(k) { scenePick = k; keep('scene', k); scene = Scene.now(k); soften(() => { dress(); render(); }); }
setInterval(() => { const s = Scene.now(scenePick); if (s !== scene) { scene = s; soften(dress); } }, 60000); // the sun goes down while you watch

// ---------- map ----------
const mapEl = document.getElementById('map');
const RM = matchMedia('(prefers-reduced-motion: reduce)');
const mo = o => RM.matches ? { ...o, duration: 0 } : o;
const hasCam = /[#&][cs]=/.test(location.hash);
// after our own back arrow the map stays where it is; registered before MapLibre's listener, which would move it
addEventListener('hashchange', e => { if (new URL(e.newURL).hash !== location.hash) e.stopImmediatePropagation(); }, true);
let last = null; // where this browser last looked, kept on the device
try { const a = JSON.parse(localStorage.getItem('view')); if (Array.isArray(a) && a.length === 5 && a.every(Number.isFinite)) last = a; } catch {}
const [lon0, lat0, zoom0, pitch0, bearing0] = last || [ST.BC.lon, ST.BC.lat, 14.6, 50, -20];
const map = new maplibregl.Map({
  container: 'map', antialias: devicePixelRatio < 2,
  center: [lon0, lat0], zoom: zoom0, pitch: pitch0, bearing: bearing0, maxPitch: 75,
  // phones: room south for the camera to centre a line above the sheet
  maxBounds: [[-10, 38.2], [-8.3, 39.3]], minZoom: 9, keyboard: false,
  hash: 'c', attributionControl: false // the credits are in About, behind our own link
});
map.setStyle('style.json', { transformStyle: (_, next) => {
  const style = MapStyle.themed(next, theme(), mapType, M.stations.flatMap(s => s.name.split(' / ')), scene);
  for (const l of style.layers) if (l.type === 'symbol' && Object.keys(WORDS).some(k => off.has(k) && WORDS[k].test(l.id))) l.layout.visibility = 'none';
  return style;
} });
dress();
boot('map');
// phones drop the graphics of a page left in the background, and the tracks and trains don't come back by themselves
map.on('webglcontextrestored', () => location.reload());
// a tile that fails once stays blank: ask for it again after 2, 5 and 15 s
map.on('error', e => {
  console.error(e.error); // listening replaces MapLibre's own log
  const t = e.tile, wait = t && [2000, 5000, 15000][t.retries || 0];
  if (!wait) return;
  t.retries = (t.retries || 0) + 1;
  setTimeout(() => {
    const cache = map.style.sourceCaches[e.sourceId];
    // 'expired' makes the vendored source fetch it afresh; a tile dropped meanwhile is left alone
    if (cache?._tiles[t.tileID.key] === t && t.state === 'errored') cache._reloadTile(t.tileID.key, 'expired');
  }, wait);
});

document.addEventListener('visibilitychange', () => {
  if (!document.hidden || tour.on || (S.follow && S.train)) return; // the ride camera is too close to come back to
  const c = map.getCenter();
  try { localStorage.setItem('view', JSON.stringify([c.lng, c.lat, map.getZoom(), map.getPitch(), map.getBearing()])); } catch {}
});
// start view: the last one, else the centre (see glideIn); the user's spot if location is already granted (never prompts)
let moved = false; // from here on the camera is the user's
for (const e of ['mousedown', 'touchstart', 'wheel']) map.once(e, () => { moved = true; });
const me = Me.create({ map, mpp: MPP }); me.paint(tr.here);
if (navigator.geolocation) {
  navigator.permissions?.query({ name: 'geolocation' }).then(r => {
    if (r.state !== 'granted') return;
    if (nearPick === 'me') me.find().catch(() => {}); // it was allowed before: the dot is there from the start
    if (!hasCam) navigator.geolocation.getCurrentPosition(pos => {
      const u = [pos.coords.longitude, pos.coords.latitude];
      if (!moved && map.getMaxBounds().contains(u)) { moved = true; map.jumpTo({ center: u, zoom: 15, pitch: 50 }); }
    }, () => {}, { timeout: 8000 });
  }).catch(() => {});
}

const S = { view: 'home', under: 'home', station: null, train: null, follow: false, settle: 0, tz: null, tp: null, line: null, prev: null, pl: false, ret: null, list: 0, all: false, open: null, q: '', userPos: null };

// the two bridges over the river (spans.js)
const spans = Spans.create({
  ground: p => ground(p), lit: () => lit(), off: () => off.has('build'),
  colours: () => { const p = id => MapStyle.paintOf(id, theme(), mapType, scene); return { building: p('b3d')['fill-extrusion-color'], road: p('highway_major_inner')['line-color'], roadEdge: p('highway_major_casing')['line-color'] }; }
});

// not on 'load': that one waits for every last tile, so a single slow one left the map without tracks or trains
map.once('style.load', () => { try { start(); boot('trains'); } catch (e) { setTimeout(() => { throw e; }); } }); // thrown again, or MapLibre keeps it from boot.js
map.once('load', () => boot('done')); // from here on an error no longer means it didn't start
function start() {
  const layers = map.getStyle().layers;
  const firstSym = layers.find(l => l.type === 'symbol')?.id;
  const bsrc = layers.find(l => l['source-layer'] === 'building')?.source || 'openmaptiles';
  map.addLayer({
    id: 'b3d', type: 'fill-extrusion', source: bsrc, 'source-layer': 'building', minzoom: 14,
    paint: {
      'fill-extrusion-height': ['interpolate', ['linear'], ['zoom'], 14, 0, 15, ['coalesce', ['get', 'render_height'], 8]],
      'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0],
      'fill-extrusion-opacity': 0.8
    }
  }, firstSym);
  Scene.add(map, bsrc, firstSym);
  map.addLayer(spans.layer, 'forget');
  if (spans.works) spans.clear(map, ['highway_motorway_bridge_casing', 'highway_motorway_bridge_inner', 'railway', 'railway_dashline'], ['b3d', 'roofs', 'building']);

  map.addSource('tracks', { type: 'geojson', promoteId: 'id', data: { type: 'FeatureCollection', features: LINE_IDS.flatMap(trackParts) } });
  const wz = (...s) => ['interpolate', ['exponential', 2], ['zoom'], ...s];
  const metres = (m, from = 17) => wz(from, mpx(m, from), 22, mpx(m, 22));
  // track bed: wide enough for both directions at every zoom, real metres from z17
  const bed = extra => ['interpolate', ['exponential', 2], ['zoom'], ...WPX.flatMap(([z, w]) => [z, w * 2.3 + extra]), 17, mpx(9.4, 17) + extra, 22, mpx(9.4, 22) + extra];
  const round = { 'line-join': 'round', 'line-cap': 'round' };
  map.addLayer({ id: 'track-edge', type: 'line', source: 'tracks', layout: round, paint: { 'line-width': bed(3), 'line-opacity': 0.9 } });
  map.addLayer({ id: 'track-case', type: 'line', source: 'tracks', layout: round, paint: { 'line-width': bed(0) } });
  for (const s of [-1, 1]) {
    map.addLayer({ id: 'ties' + s, type: 'line', source: 'tracks', minzoom: 17, paint: { 'line-width': metres(2.3), 'line-offset': metres(s * OFF), 'line-dasharray': [0.12, 0.2], 'line-opacity': ['interpolate', ['linear'], ['zoom'], 17, 0, 17.6, SEEN] } });
    for (const r of [-0.72, 0.72]) map.addLayer({ id: 'rail' + s + r, type: 'line', source: 'tracks', minzoom: 16.5, paint: { 'line-width': wz(17, 0.7, 22, mpx(0.11, 22)), 'line-offset': metres(s * OFF + r), 'line-opacity': ['interpolate', ['linear'], ['zoom'], 16.5, 0, 17.2, SEEN] } });
  }
  map.addLayer({ id: 'track', type: 'line', source: 'tracks', layout: round, paint: { 'line-color': ['get', 'color'], 'line-width': wz(11, 2, 13, 2.2, 15, 2.8, 17, 3, 22, mpx(0.5, 22)), 'line-opacity': ['interpolate', ['linear'], ['zoom'], 13, 0.85, 15, 1] } });
  map.addLayer(trainGL.layer, 'weather'); // the snow falls in front of the trains
  dress(); // the colours of the layers above
  map.on('render', placeBadges);
  // stations appear together with the tracks, not before them
  const reveal = () => { if (map.isSourceLoaded('tracks')) { map.off('render', reveal); mapEl.classList.add('drawn'); } };
  map.on('render', reveal);
  applyLine();
  limitZoom();
  requestAnimationFrame(frame);
}

// station markers
const markers = {}, dots = []; // markers: the labelled one per station; dots: every marker as [station, element]
const LIFTED = []; // the dots on a viaduct
const placed = []; // every marker
function addDot(s, lngLat, html) {
  const el = document.createElement('button');
  el.className = s.lines.length > 1 ? 'st hub' : 'st';
  el.innerHTML = html;
  el.addEventListener('click', e => { e.stopPropagation(); openStation(s.id, true); });
  dots.push([s, el]);
  const over = s.lines.map(l => [l, M.lines[l].m[s.id]]).filter(([l, m]) => distM(toLL(at(G[l], m)), lngLat) <= 12 && BRIDGES.some(b => b.line === l && Math.abs(b.m - m) < 400));
  const m = new maplibregl.Marker({ element: el, anchor: 'top-left', offset: [-6, -9], subpixelPositioning: true }); // see sharpen()
  placed.push(m);
  // on the terrain map MapLibre reads the screen back for every marker on every frame, to fade those behind a hill.
  // Stations always show, and the wait for the GPU held up everything else, timers included.
  m._updateOpacity = () => {};
  m.setLngLat(lngLat).addTo(map);
  if (over.length) LIFTED.push({ m, el, over, xy: toXY(lngLat), up: 0 });
  return el;
}
for (const s of M.stations) {
  const el = markers[s.id] = addDot(s, [s.lon, s.lat], `<i></i><div><span class="syms" style="--n:${s.lines.length}">${s.lines.map(l => `<span class="${l}">${symbol(l)}</span>`).join('')}</span><b></b></div>`);
  el.querySelector('b').textContent = s.name;
  if (s.alt) { const twin = addDot(s, s.alt, '<i></i>'); twin.setAttribute('aria-hidden', 'true'); twin.tabIndex = -1; twin.removeAttribute('aria-label'); }
}
// the labels MapLibre's own elements and the station markers carry
function mapLang() {
  map.getCanvas().setAttribute('aria-label', tr.canvas);
  for (const s of M.stations) markers[s.id].setAttribute('aria-label', tr.station(s.name));
}
mapLang();
// MapLibre puts markers on whole pixels each time the map stops, and on a ride it "stops" on every frame: names and dots shook.
// They go exactly where they belong while it moves, and on whole pixels, where text is sharpest, only once it has really stopped
let sharp = 0;
function sharpen() { for (const m of placed) { m.setSubpixelPositioning(false); m._update(); m.setSubpixelPositioning(true); } }
// the address says where the map is, and for the same reason MapLibre wrote it three times a second on a ride. Chrome takes each one
// for a visit to a page and starts the mouse's cursor over, which then blinks: it is also written only once the map has stopped
const addr = map._hash;
map.off('moveend', addr._updateHash);
map.on('move', () => { clearTimeout(sharp); sharp = setTimeout(() => { sharpen(); addr._updateHashUnthrottled(); }, 200); });
document.fonts?.ready.then(() => { for (const id in markers) markers[id].w = 0; }); // measured in the fallback font
// how much the map says at each zoom: every name up close, then interchanges only, then no other dots, and at last
// only the trains, as lights. What goes fades on the way, so nothing drops out at once
const MID = 13.4, FAR = 12.3, LIGHTS = 10.9, NAMES = 11.1, HERE = 12.2; // HERE: from here in, the dot of where you are shows in full
const FADES = { '--syms': [12.9, 12.901], '--names': [NAMES, 11.4], '--mark': [12.4, 13.2], '--pin': [11.6, 13.4], '--light': [12.5, 10.7], '--me': [11, HERE] };
const zoomCls = () => {
  const z = map.getZoom();
  mapEl.classList.toggle('mid', z < MID); mapEl.classList.toggle('far', z < FAR); mapEl.classList.toggle('lights', z < LIGHTS);
  for (const k in FADES) { const [a, b] = FADES[k], v = Math.max(0, Math.min(1, (z - a) / (b - a))).toFixed(2); if (mapEl.style.getPropertyValue(k) !== v) mapEl.style.setProperty(k, v); }
};
map.on('zoom', zoomCls); zoomCls();
map.on('dragstart', e => { if (!(e.originalEvent?.touches?.length > 1)) S.follow = false; });
// the compass is only there when the map is turned
const compass = document.getElementById('compass'), toast = document.getElementById('toast');
function turn() { const b = map.getBearing(); compass.firstElementChild.style.transform = `rotate(${-b}deg)`; compass.classList.toggle('north', Math.abs(b) < 1); }
map.on('rotate', turn); turn();

// ---------- trains on the map ----------
const RGB = Object.fromEntries(LINE_IDS.map(l => [l, [1, 3, 5].map(i => parseInt(COLOR[l].slice(i, i + 2), 16) / 255)]));
boot('markers');
const trainGL = TL.create(), BLACK = [0.05, 0.06, 0.08], BEAM = [1, 0.96, 0.82];
let live = activeTrains(), shown = live;

// height of the ground as drawn, in metres: 0 on the flat map
const LLc = maplibregl.LngLat;
const ground = ([x, y]) => map.terrain ? map.terrain.getElevationForLngLatZoom(new LLc(...toLL([x, y])), map.transform.tileZoom) : 0;
function drawTrain(t, s, z) {
  const g = G[t.p.line], dir = t.p.dir, head = clampHead(t.p.line, t.m, dir), rgb = RGB[t.p.line], off = OFF * s;
  const a = (S.line && S.line !== t.p.line ? 0.28 : 1) * (sight.get(t.key) ?? 1), moving = !t.dwell && !t.held && !t.gone;
  t.xy = [];
  // the ground where the cars meet; from afar one height does for the whole train
  const near = map.terrain && z > 14, z0 = ground(at(g, head)), hs = Array.from({ length: NCARS + 1 }, (_, k) => near && k ? ground(at(g, head - dir * k * STEP)) : z0);
  const lift = m => rise(t.p.line, m);
  for (let k = 0; k <= NCARS; k++) hs[k] += lift(head - dir * k * STEP);
  t.z = hs;
  // the trail: 192 m in pieces that each end right where the next one starts, or the track shows between them. Up close they are shorter, for the curves
  if (moving && z > 11.5) for (let k = 0, n = z > 17 ? 32 : 8, d = 192 / n, zf = hs[NCARS], p; k <= n; k++) {
    const m = Math.max(0, Math.min(g.len, head - dir * (NCARS * STEP + k * d))), [x, y] = piece(g, m - dir * 2, m + dir * 2, off), zb = k ? (near ? ground(at(g, m)) : z0) + lift(m) : zf, dx = k && p[0] - x, dy = k && p[1] - y, len = Math.hypot(dx, dy);
    if (len > 0.01) trainGL.flat(2, (p[0] + x) / 2, (p[1] + y) / 2, dx / len, dy / len, len / 2, 0.9 * s, rgb, a * 0.6 * (1 - k / n), a * 0.6 * (1 - (k - 1) / n), zf, zb);
    p = [x, y]; zf = zb;
  }
  for (let k = 0; k < NCARS; k++) {
    const m = head - dir * k * STEP, [x, y, ux, uy] = piece(g, m - dir * CAR, m, off);
    t.xy.push([x, y]);
    if (trainGL.dark && z > 14.5) trainGL.flat(3, x, y, ux, uy, CAR / 2 + 4, 6.5 * s, BEAM, 0.34 * a, 0.34 * a, hs[k], hs[k + 1]);
    trainGL.flat(0, x, y, ux, uy, CAR / 2 + 0.7, 2.3 * s, BLACK, 0.42 * a, 0.42 * a, hs[k], hs[k + 1]);
    trainGL.car(x, y, ux, uy, rgb, a, k === 0 ? 1 : k === 3 ? 3 : 0, k === 5 ? 2 : k === 2 ? 3 : 0, hs[k], hs[k + 1]);
    if (k === 0) { t.dir = [ux, uy]; if (z > 15) trainGL.flat(1, x + ux * (CAR / 2 + 15), y + uy * (CAR / 2 + 15), ux, uy, 15, 2.6 * s, BEAM, (trainGL.dark ? 0.8 : 0.55) * a, (trainGL.dark ? 0.8 : 0.55) * a, (near ? ground([x + ux * (CAR / 2 + 30), y + uy * (CAR / 2 + 30)]) : z0) + lift(head + dir * 30), hs[0]); }
  }
}

// the colours the tracks have on the map now
const rgbOf = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255);
function deckLook(z) {
  const p = id => MapStyle.paintOf(id, theme(), mapType, scene)['line-color'], far = p('track-case'), f = Math.min(1, Math.max(0, (z - far[3]) / (far[5] - far[3]))), a = rgbOf(far[4]), b = rgbOf(far[6]);
  const ramp = (from, to) => Math.min(1, Math.max(0, (z - from) / (to - from)));
  return { uBed: a.map((v, i) => v + (b[i] - v) * f), uEdge: rgbOf(p('track-edge')), uTie: rgbOf(p('ties1')), uRail: rgbOf(p('rail1')), uPx: MPP / 2 ** z, uFar: [ramp(17, 17.6), ramp(16.5, 17.2)] };
}
function drawBridges(z, box) {
  const look = deckLook(z);
  for (const b of BRIDGES) {
    const { seen, inked } = tracks[b.line], alpha = seen * (S.line && S.line !== b.line ? 0.22 : 1), g = G[b.line], p = at(g, b.m), [lo, la] = toLL(p);
    if (!alpha || (box && (lo < box.getWest() - .005 || lo > box.getEast() + .005 || la < box.getSouth() - .004 || la > box.getNorth() + .004))) continue;
    trainGL.deck(Bridges.mesh(b, m => at(g, m), ground), { ...look, uLine: RGB[b.line], uHalf: b.half, uAlpha: alpha, uInk: inked });
    const [x, y, ux, uy] = piece(g, b.m - 5, b.m + 5, 0), h = ground(p);
    trainGL.flat(0, x, y, ux, uy, b.open + b.half, b.half * 1.3, BLACK, 0.6 * alpha, 0.6 * alpha, h, h);
  }
}

// on a ride the left button of the mouse leaves the map alone: a slip of the hand would end it. Trains and stations can still be clicked,
// and a finger still takes the map away
function leftButton(on) {
  for (const h of [map.dragPan._mousePan, map.doubleClickZoom._clickZoom, map.boxZoom]) h[on ? 'enable' : 'disable']();
  mapEl.classList.toggle('riding', !on);
}
// ride camera: flies in once, then stays with the train; zooming or rotating by hand changes the viewpoint and keeps following
let fly = null, look = { tb: 148, head: null, key: null }, holdUntil = 0, held = false, press = 0;
const wrap = d => ((d % 360) + 540) % 360 - 180;
const hold = ms => { if (S.follow && S.train) { held = true; holdUntil = performance.now() + ms; } };
// moving the camera cancels a drag before it starts, so it waits while one finger or the left button is down
const release = () => { if (press && fly) fly.t0 += performance.now() - press; press = 0; };
function rideCam(t, dt) {
  if (press) return;
  let { center, bearing, high = 0 } = trainPose(t); const T = performance.now();
  if (look.key !== t.key) { look = { tb: 148, head: null, key: t.key, dz: look.dz || 0 }; fly = null; }
  look.head = look.head === null || RM.matches ? bearing : look.head + wrap(bearing - look.head) * (1 - Math.exp(-dt / 600));
  if (held) {
    if (T < holdUntil) return;
    held = false; look.tb = wrap(map.getBearing() - look.head); S.settle = 500; S.tz = map.getZoom() + look.dz; S.tp = map.getPitch(); fly = null;
  }
  const b = look.head + look.tb, base = S.tz ?? map.getZoom() + look.dz, had = look.dz;
  // on a bridge over the river: the map is looked at farther ahead and from farther away, so that the bus up there is where it would be on the ground
  if (high > .5) {
    const p = (S.tp ?? map.getPitch()) * Math.PI / 180, far = high * Math.tan(p), [x, y] = toXY(center), a = b * Math.PI / 180, d = map.transform.cameraToCenterDistance * MPP / 2 ** base;
    center = toLL([x + Math.sin(a) * far, y + Math.cos(a) * far]); look.dz = Math.log2(1 + high / Math.cos(p) / d);
  } else look.dz = 0;
  if (S.settle > 0 && !fly) {
    const c = map.getCenter(), d = distM([c.lng, c.lat], center) / (MPP / 2 ** map.getZoom()) / Math.max(innerWidth, innerHeight);
    fly = { c: [c.lng, c.lat], z: map.getZoom(), p: map.getPitch(), b: map.getBearing(), dip: Math.min(3, Math.log2(1 + d)), pd: map.getPadding(), to: pad4(), t0: T, T: RM.matches ? 0 : S.settle + Math.min(1400, d * 300) };
    S.settle = 0;
  }
  if (!fly) return map.jumpTo({ center, bearing: b, ...(look.dz || had ? { zoom: map.getZoom() + had - look.dz } : {}) });
  const f = fly.T ? Math.min(1, (T - fly.t0) / fly.T) : 1, e = f < 0.5 ? 4 * f ** 3 : 1 - (2 - 2 * f) ** 3 / 2, mix = (x, y) => x + (y - x) * e;
  const padding = Object.fromEntries(['top', 'bottom', 'left', 'right'].map(k => [k, mix(fly.pd[k] || 0, fly.to[k])]));
  map.jumpTo({ padding, center: [mix(fly.c[0], center[0]), mix(fly.c[1], center[1])], zoom: mix(fly.z, (S.tz ?? fly.z) - look.dz) - fly.dip * Math.sin(Math.PI * e), pitch: mix(fly.p, S.tp ?? fly.p), bearing: fly.b + wrap(b - fly.b) * e });
  if (f === 1) fly = null;
}
{
  const el = map.getCanvasContainer(), many = e => e.touches.length > 1;
  el.addEventListener('wheel', () => hold(250), { capture: true, passive: true });
  const down = new Set(); // fingers on the map only, since another can be resting on the panel
  el.addEventListener('pointerdown', e => { if (!e.button && !e.ctrlKey && !(faded && e.pointerType === 'mouse')) { down.add(e.pointerId); press ||= performance.now(); } }, true);
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (down.delete(e.pointerId) && !down.size) release(); }, true);
  addEventListener('blur', () => { down.clear(); release(); });
  el.addEventListener('mousedown', e => { if (e.button === 2 || e.ctrlKey) { hold(1e9); addEventListener('mouseup', () => hold(60), { once: true }); } }, true);
  el.addEventListener('touchstart', e => { if (many(e)) hold(1e9); }, { capture: true, passive: true });
  for (const n of ['touchend', 'touchcancel']) el.addEventListener(n, e => { if (held && !many(e)) hold(120); }, { capture: true, passive: true });
}

let lastT = performance.now(), lastUp = 0, faded = false;
const sight = new Map(); // how much of a train is seen while it comes or goes, by the switches in the settings
let fading = false;
function frame() {
  requestAnimationFrame(frame);
  const T = performance.now();
  if (document.hidden) { lastT = T; return; }
  around.beat(T);
  const z = map.getZoom(), following = tour.on || (S.follow && S.train);
  // every frame while riding, otherwise about as often as the fastest train moves one pixel (75 ms at zoom 15)
  if (T - lastUp < (following || fading ? 0 : Math.min(95, Math.max(30, 75 * 2 ** (15 - z))))) { if (Scene.falling) map.triggerRepaint(); return; }
  lastUp = T; around.step(T);
  const dt = Math.min(T - lastT, 250); lastT = T;
  advance(live);
  // a selected train that finished its run or stopped reporting stays parked until you leave it
  shown = !S.train || isBus(S.train) || live.some(t => t.key === S.train) ? live : [...live, findTrain(S.train)];
  fading = false;
  for (const t of shown) {
    const to = +trainOn(t), was = sight.get(t.key) ?? to, is = RM.matches ? to : was + Math.sign(to - was) * Math.min(Math.abs(to - was), Math.min(dt, 50) / 300);
    sight.set(t.key, is);
    if (is !== to) fading = true;
  }
  if (sight.size > shown.length) for (const k of sight.keys()) if (!shown.some(t => t.key === k)) sight.delete(k);
  shown = shown.filter(t => sight.get(t.key) > 0);
  if (tour.on) tour.step(T, dt);
  else if (following) { const t = isBus(S.train) ? findTrain(S.train) : shown.find(x => x.key === S.train); if (t) rideCam(t, dt); } else fly = null;
  const fade = !!following && !tour.on;
  if (fade !== faded) { faded = fade; solid(); leftButton(!fade); }
  const s = trainScale(map.getZoom()), b = z > 14 ? map.getBounds() : null;
  trainGL.begin(s); fitBridges(map.getZoom());
  if (z > 14.2) drawBridges(z, b);
  for (const t of shown) {
    if (b) { const [lo, la] = toLL(at(G[t.p.line], t.m)); if (lo < b.getWest() - .004 || lo > b.getEast() + .004 || la < b.getSouth() - .003 || la > b.getNorth() + .003) { t.xy = null; continue; } }
    drawTrain(t, s, z);
  }
  map.triggerRepaint();
}

// ---------- train badges: a small pin that points ahead, and a tag for the train under the mouse or the chosen one ----------
const tb = document.createElement('div'); tb.className = 'tbs'; mapEl.appendChild(tb);
const badges = new Map(); let lastLab = 0;
const mTxt = m => m < 995 ? Math.max(10, Math.round(m / 10) * 10) + ' m' : km(m);
const DOTS = M.stations.flatMap(s => [[s, [s.lon, s.lat], true], ...(s.alt ? [[s, s.alt]] : [])]); // main dot, then the one of the other platform
const TAGS = [...M.stations].sort((a, b) => b.lines.length - a.lines.length);
const hit = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
// the train under the mouse, by its pin or anywhere along its cars; a finger opens it at once instead
let mouse = null, onPin = null, hov = null;
const point = () => { const k = onPin || (mouse && trainAt(mouse)) || null; if (k !== hov) { hov = k; lastLab = 0; } };
// what the tag says: everything while pointed at, one short line otherwise
function tagOf(t, open, far) {
  const next = ST[t.p.st[t.i]].name, dist = mTxt(Math.abs(t.p.ms[t.i] - t.m)), at = t.dwell ? tr.atStation(next) : '';
  const line = at ? `<b>${esc(at)}</b>` : `<b>${esc(next)}</b> · ${dist}`;
  if (!open) return line;
  if (far) return `<em class="one">${symbol(t.p.line)}<span>${line}</span></em>`;
  return `<b>${esc(tr.to(t.p.head))}</b><em>${at ? esc(at) : `${tr.next} ${esc(next)} · ${dist} · ${trainInfo(t).eta(t.i)}`}</em>`;
}
function liftDots() {
  for (const d of LIFTED) {
    const h = Math.max(...d.over.map(([l, m]) => rise(l, m))), g = h && ground(d.xy), a = h && trainGL.screen(...d.xy, g), b = a && trainGL.screen(...d.xy, g + h);
    const x = b ? Math.round((b[0] - a[0]) * 50) / 50 : 0, up = b ? Math.round((a[1] - b[1]) * 50) / 50 : 0;
    if (x !== d.x || up !== d.up) { d.x = x; d.up = up; d.el.up = up; d.m.setOffset([x - 6, -9 - up]); }
  }
}
// at a platform, or within a few metres of one: there the symbol on the roof gives way to the station's own
function atPlatform(t) {
  if (t.dwell || t.done) return true;
  const m = M.lines[t.p.line].m, id = t.p.st[t.i], last = nb(t.p.line, id, -t.p.dir);
  return [id, last].some(x => x && Math.abs(m[x] - t.m) < 45);
}
function placeBadges() {
  liftDots();
  const T = performance.now(), z = map.getZoom(), s = trainScale(z), up = 3.6 * s, relabel = T - lastLab > 300, seen = new Set(), far = z < FAR;
  if (relabel) {
    lastLab = T;
    point();
    const covers = [panel, bar, compass, ride, toast, document.getElementById('credit'), hypeEl].map(el => { const r = el.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; });
    // names that would overlap, cover another dot, or be cut by the panel or the edge, move to the other side of their dot. Without room
    // there either they give way: to the open station first, then to interchanges
    {
      for (const [s, el] of dots) el.classList.toggle('gone', !stationOn(s));
      const pts = DOTS.filter(([s]) => stationOn(s)).filter(([s]) => !far || s.lines.length > 1 || s.lines.includes(S.line)).map(([s, at, main]) => { const p = map.project(at); return { own: main && s, b: [p.x - 4, p.y - 4, p.x + 4, p.y + 4] }; });
      const syms = +mapEl.style.getPropertyValue('--syms') || 0; // no room taken once they fold away
      const tags = [...covers], tag = st => {
        const el = markers[st.id], c = el.classList, p = map.project([st.lon, st.lat]), sel = st.id === S.station; p.y -= el.up || 0;
        const w = (el.w ||= el.querySelector('b').offsetWidth) + 18 + (sel ? 1 : syms) * (st.lines.length * 17 + 4);
        // a name keeps its side while it fits, and a hidden one needs a little extra room, so none flickers as the map moves
        const m = c.contains('crowd') ? 6 : 0, left = c.contains('left');
        const box = l => l ? [p.x - w - m, p.y - 9 - m, p.x + 6 + m, p.y + 9 + m] : [p.x - 6 - m, p.y - 9 - m, p.x + w + m, p.y + 9 + m];
        const fits = l => { const b = box(l), name = l ? [b[0], b[1], p.x - 8, b[3]] : [p.x + 8, b[1], b[2], b[3]]; return b[0] >= 0 && b[2] <= innerWidth && !tags.some(o => hit(o, b)) && !pts.some(o => o.own !== st && hit(o.b, name)); };
        const side = fits(left) ? left : fits(!left) ? !left : null, crowd = side === null && !sel;
        c.toggle('crowd', crowd);
        if (crowd) return;
        c.toggle('left', side ?? left);
        tags.push(box(side ?? left));
      };
      if (S.station) tag(ST[S.station]);
      const named = st => stationOn(st) && !off.has('names') && (z >= MID || (z > LIGHTS && st.lines.includes(S.line)) || (z > NAMES && st.lines.length > 1));
      for (const st of TAGS) if (st.id !== S.station) { if (named(st)) tag(st); else markers[st.id].classList.add('crowd'); }
    }
  }
  for (const t of shown) {
    const p = t.xy && trainGL.screen(t.xy[0][0], t.xy[0][1], up + t.z[0]);
    if (!p || p[0] < -60 || p[1] < -40 || p[0] > innerWidth + 60 || p[1] > innerHeight + 40) continue;
    seen.add(t.key);
    let B = badges.get(t.key);
    if (!B) {
      const el = document.createElement('button');
      el.className = 'tb'; el.tabIndex = -1; el.style.setProperty('--c', COLOR[t.p.line]); el.innerHTML = `<i></i><b class="${t.p.line}">${symbol(t.p.line)}</b><span></span>`;
      el.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { onPin = t.key; point(); } });
      el.addEventListener('pointerleave', () => { onPin = null; point(); });
      el.addEventListener('click', e => { e.stopPropagation(); openTrain(t.key, true); });
      tb.appendChild(el); B = { el, pin: el.children[0], lab: el.children[2], txt: '' }; badges.set(t.key, B);
    }
    const q = trainGL.screen(t.xy[0][0] + t.dir[0] * 12 * s, t.xy[0][1] + t.dir[1] * 12 * s, up + t.z[0]);
    B.el.style.transform = `translate(${p[0].toFixed(1)}px,${p[1].toFixed(1)}px)`;
    if (q && z < 15.5) B.pin.style.transform = `rotate(${(Math.atan2(q[1] - p[1], q[0] - p[0]) * 180 / Math.PI + 45).toFixed(0)}deg)`;
    const see = sight.get(t.key) ?? 1, op = see < 1 ? see.toFixed(2) : '';
    if (B.op !== op) { B.op = op; B.el.style.opacity = op; }
    if (!relabel) continue;
    const sel = t.key === S.train, open = t.key === hov, dim = S.line && S.line !== t.p.line, html = sel || open ? tagOf(t, open, far) : '';
    if (html && html !== B.txt) { B.txt = html; B.lab.innerHTML = html; B.w = B.lab.offsetWidth; B.h = B.lab.offsetHeight; }
    if (html) { // stays on the map: clear of the panel and the edges, and under the train when there is no room above
      const r = panel.getBoundingClientRect(), min = !narrow() && p[1] - B.h - 20 < r.bottom ? r.right + 8 : 8, half = B.w / 2;
      B.lab.style.setProperty('--dx', Math.round(Math.max(min + half - p[0], Math.min(0, innerWidth - 8 - half - p[0]))) + 'px');
    }
    B.el.setAttribute('aria-label', tr.trainAria(M.lines[t.p.line].name, t.p.head, t.dwell ? tr.atStation(ST[t.p.st[t.i]].name) : ST[t.p.st[t.i]].name));
    const cls = 'tb' + (sel ? ' sel' : '') + (html ? ' lab' : '') + (open ? ' open' : '') + (html && p[1] < B.h + 24 ? ' below' : '') + (dim ? ' dim' : '') + (far ? ' min' : z < 15.5 ? '' : atPlatform(t) ? ' roof rest' : ' roof');
    if (B.el.className !== cls) B.el.className = cls;
  }
  for (const [k, B] of badges) if (!seen.has(k)) { if (onPin === k) onPin = null; B.el.remove(); badges.delete(k); }
}
// tapping anywhere on a train opens it
function trainAt({ x, y }) {
  const s = trainScale(map.getZoom()), r = Math.max(13, mpx(1.4 * s, map.getZoom()) + 8); let best = null, bd = r;
  for (const t of shown) for (let k = 0; t.xy && k < NCARS; k++) {
    const p = trainGL.screen(t.xy[k][0], t.xy[k][1], 1.8 * s + t.z[k]), q = trainGL.screen(t.xy[Math.max(0, k - 1)][0], t.xy[Math.max(0, k - 1)][1], 1.8 * s + t.z[Math.max(0, k - 1)]);
    if (!p || !q) continue;
    const vx = q[0] - p[0], vy = q[1] - p[1], f = Math.max(0, Math.min(1, ((x - p[0]) * vx + (y - p[1]) * vy) / (vx * vx + vy * vy || 1))), d = Math.hypot(p[0] + vx * f - x, p[1] + vy * f - y);
    if (d < bd) { bd = d; best = t.key; }
  }
  return best;
}
map.on('click', e => { const k = trainAt(e.point); if (k) { Feel.buzz(); around.shut(); openTrain(k, true); } else if (around.tap(e.point)) Feel.buzz(); });
const HOVER = matchMedia('(hover:hover)');
map.on('mousemove', e => { mouse = HOVER.matches && !e.originalEvent.buttons ? e.point : null; point(); map.getCanvas().style.cursor = hov || (mouse && around.over(mouse)) ? 'pointer' : ''; });
map.on('mouseout', () => { mouse = null; point(); });

// ---------- panel ----------
const body = document.getElementById('body');
const q = document.getElementById('q');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
// what visitors type in English
const ENGLISH = { A: 'blueline', B: 'yellowline', C: 'greenline', D: 'redline', AP: 'airport' };
const badge = l => `<span class="bdg ${l}" role="img" aria-label="${esc(tr.line(M.lines[l].name))}">${symbol(l)}</span>`;
const svg = d => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICON = {
  flame: svg('<path d="M12.5 2.500c.6 3.700 5.500 6 5.500 11.500a6 6 0 0 1-12 0c0-2.300 1-4 2.300-5.300.4 1.500 1.200 2.300 2.200 2.600-.5-3.400.2-6.600 2-8.800z" fill="currentColor"/>'),
  back: svg('<path d="m15 5-7 7 7 7"/>'),
  fit: svg('<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>'),
  way: svg('<path d="M6 20v-7a4 4 0 0 1 4-4h9M14.5 4.5 19 9l-4.5 4.5"/>'),
  x: svg('<path d="M6 6l12 12M18 6 6 18"/>'),
  globe: svg('<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c5 5 5 12 0 17c-5-5-5-12 0-17"/>'),
  github: '<svg width="20" height="20" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8"/></svg>',
  share: svg('<path d="M12 15V4M8 7.5 12 3.5l4 4"/><path d="M6 11.5H5v9h14v-9h-1"/>'),
  map: svg('<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>'),
  note: svg('<path d="M9 17.5V5.5l10-2v12"/><circle cx="6.5" cy="17.5" r="2.5"/><circle cx="16.5" cy="15.5" r="2.5"/>'),
  calm: svg('<path d="M3 9c3 0 3 2.5 6 2.5S12 9 15 9s3 2.5 6 2.5M3 14.5c3 0 3 2.5 6 2.5s3-2.5 6-2.5 3 2.5 6 2.5"/>'),
  guitar: svg('<path d="m20.5 3.5-8.2 8.2M18.6 2.6l2.8 2.8M12.6 10.4c-1.6-1.6-3.6-1.4-4.5-.2-.7 1-.6 1.7-1.900 2.100-2.800.9-3.900 3.900-1.900 6.700s5.800 2.500 7.300.2c.8-1.300.7-1.900 1.700-2.500 1.500-.9 1.500-3-.7-6.300z"/><circle cx="9.300" cy="14.700" r="1.400"/>'),
  jolly: svg('<path d="M6 16.500c1.300-1.300 1.500-3 1.500-6a4.500 4.500 0 0 1 9 0c0 3 .2 4.700 1.500 6zM10.200 19.500a2 2 0 0 0 3.600 0M12 6V4"/>'),
  clock: svg('<circle cx="12" cy="12" r="8.500"/><path d="M12 7.500V12l3 2"/>'),
  drop: svg('<path d="m8 10 4-4 4 4M8 14l4 4 4-4"/>'),
  bin: svg('<path d="M4.500 7h15M9.500 7V4.500h5V7M6.500 7l.8 12.500h9.400L17.500 7M10.200 11v5M13.800 11v5"/>'),
  tick: svg('<path d="m5.500 12.500 4.200 4.200 8.800-9.200"/>'),
  sound: svg('<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/>'),
  mute: svg('<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM16 9.5l5 5M21 9.5l-5 5"/>'),
  tour: svg('<circle cx="12" cy="12" r="8.5"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>'),
  aim: svg('<circle cx="12" cy="12" r="3"/><path d="M12 3v4M12 17v4M3 12h4M17 12h4"/>'),
  line: svg('<path d="M7.5 12h9"/><circle cx="5" cy="12" r="2.5"/><circle cx="19" cy="12" r="2.5"/>'),
  out: svg('<path d="M8 16 17 7M9.5 7H17v7.5"/>'),
  star: svg('<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9z"/>'),
  ring: svg('<path d="M6 16.500V11a6 6 0 0 1 12 0v5.500l1.500 1.500h-15z"/><path d="M10 20.500a2.200 2.200 0 0 0 4 0"/>'),
  plus: svg('<path d="M12 5v14M5 12h14"/>'),
  news: svg('<path d="M10.5 5c.8 4 2.5 5.7 6.5 6.5-4 .8-5.7 2.5-6.5 6.5-.8-4-2.5-5.7-6.5-6.5 4-.8 5.7-2.5 6.5-6.500zM18.5 3v4M16.5 5h4M18.5 17v3M17 18.500h3"/>'),
  // a tick for lines that run as they should
  ok: svg('<path d="m5 12.5 4.5 4.5L19 7.5"/>')
};
for (const k in ICON) ICON[k] = ICON[k].replace('<svg', `<svg data-i="${k}"`); // feel.js moves them by name
const backBtn = () => `<button class="ibtn" data-back aria-label="${tr.back}">${ICON.back}</button>`;
const chev = '<svg class="chev" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>';
const timeIn = s => hhmm(Math.floor((now().sec + s + 0.5) / 60) * 60);
const minsTxt = s => byClock ? timeIn(s) : s < 45 ? tr.now : Math.round(s / 60) + ' min';

const panel = document.getElementById('panel');
const handle = document.getElementById('handle');
const sheet = Sheet.create({ panel, body, handle, enabled: narrow, onStop: reframe, onSnap: () => Feel.buzz('snap'), onGrab: () => { if (seek) q.blur(); } });
// the part of the map the sheet or the panel leaves free
const pad4 = () => narrow() ? { top: bar.offsetTop + 50, bottom: Math.min(sheet.visible || innerHeight * 0.35, innerHeight * 0.6), left: 0, right: 0 } : { top: 0, bottom: 0, left: 304, right: 0 };
// on a ride the train stays in the middle of what the sheet leaves free
function reframe() { if (S.follow && S.train) { S.settle = 500; S.tz = map.getZoom() + (look.dz || 0); S.tp = map.getPitch(); fly = null; } }
const over = v => v === 'about' || v === 'settings' || v === 'alerts' || v === 'keys' || v === 'push'; // they open on top of a view and close back to it
// the search box is open. render() turns this into the class `sopen`, once the old view has been put aside
let seek = false;
const clearQ = () => { S.q = ''; q.value = ''; q.blur(); seek = false; };
function openSearch() { seek = true; render(); q.focus({ preventScroll: true }); }
const searching = () => !!S.q || seek;
function closeSearch() { clearQ(); render(); }

// saved stations: kept in memory too, because storage can be blocked
let savedIds = [];
try { const a = JSON.parse(localStorage.getItem('saved')); if (Array.isArray(a)) savedIds = a.filter(id => ST.hasOwnProperty(id)); } catch {}
function toggleSaved(id) {
  savedIds = savedIds.includes(id) ? savedIds.filter(x => x !== id) : [...savedIds, id];
  try { localStorage.setItem('saved', JSON.stringify(savedIds)); } catch {}
  render();
}

// update the DOM in place, so focus, scroll and taps survive the once-a-second redraw
function patch(a, b) {
  const x = [...a.childNodes], y = [...b.childNodes];
  y.forEach((n, i) => {
    const o = x[i];
    if (!o) a.appendChild(n);
    else if (o.nodeName !== n.nodeName) o.replaceWith(n);
    else if (n.nodeType === 3) { if (o.data !== n.data) o.data = n.data; }
    else if (n.nodeType === 1) {
      for (const { name } of [...o.attributes]) if (!n.hasAttribute(name)) o.removeAttribute(name);
      for (const { name, value } of n.attributes) if (o.getAttribute(name) !== value) o.setAttribute(name, value);
      patch(o, n);
    }
  });
  for (const o of x.slice(y.length)) o.remove();
}
function patchHtml(el, h) { const t = document.createElement('template'); t.innerHTML = h; patch(el, t.content); }

// where the sheet stops when a view opens
const REST = { home: 'peek', station: 'mid', dock: 'mid', net: 'mid', route: 'mid', line: 'mid', train: 'peek', search: 'full', about: 'full', settings: 'full', alerts: 'full', lines: 'full', keys: 'full', push: 'full' };
let lastHtml = '', drag = null;
// a view leaves as the next one arrives: deeper ones come in from the right, and Back brings them in from the left.
// Takes the old view out of the panel; what it returns runs once the new one is in place.
let wasDeep = 0;
const EASE = 'cubic-bezier(.32,.72,0,1)', header = ['.brand', '.search', '.run'].map(s => panel.querySelector('header ' + s));
let grow = null;
function leave() {
  const deep = depth(), dx = 14 * Math.sign(deep - wasDeep); wasDeep = deep;
  if (!body.dataset.vk || RM.matches) return null;
  panel.querySelector('.ghost')?.remove();
  const box = panel.getBoundingClientRect(), g = document.createElement('div');
  g.className = 'ghost'; g.inert = true; g.setAttribute('aria-hidden', 'true');
  const pin = (el, like) => {
    const r = like.getBoundingClientRect();
    el.style.cssText = `position:absolute;margin:0;left:${r.left - box.left}px;top:${r.top - box.top}px;width:${r.width}px;height:${r.height}px`;
    g.append(el);
    return el;
  };
  const tops = header.map(el => {
    if (!el.offsetHeight) return null;
    const c = pin(el.cloneNode(true), el);
    for (const x of c.querySelectorAll('[id]')) x.removeAttribute('id');
    return c;
  });
  const old = pin(document.createElement('div'), body), y = body.scrollTop;
  old.className = 'body';
  old.append(...body.childNodes); // moved, not copied, so nothing in it restarts
  const high = header[1].offsetHeight ? header[1].getBoundingClientRect().top - box.top : null;
  return () => {
    // the title and the search box only fade when the new view does without them, or brings them back
    header.forEach((el, i) => {
      const here = !!el.offsetHeight;
      if (here && tops[i]) tops[i].remove();
      else if (here) el.animate({ opacity: [0, 1] }, { duration: 220, delay: 80, fill: 'backwards' });
    });
    // on phones the search box takes the place of the title: it glides there, with what is below it
    const dy = high !== null && header[1].offsetHeight ? high - (header[1].getBoundingClientRect().top - panel.getBoundingClientRect().top) : 0;
    if (Math.abs(dy) > 1) for (const el of [header[1], body]) el.animate({ translate: [`0 ${dy}px`, '0 0'] }, { duration: 360, easing: EASE });
    panel.append(g); old.scrollTop = y;
    old.animate({ transform: ['none', `translateX(${-dx}px)`] }, { duration: 100, easing: 'ease-in', fill: 'forwards' });
    g.animate({ opacity: [1, 0] }, { duration: 100, easing: 'ease-out', fill: 'forwards' }).onfinish = () => g.remove();
    body.animate({ opacity: [0, 1], transform: [`translateX(${dx}px)`, 'none'] }, { duration: 260, delay: 80, easing: EASE, fill: 'backwards' });
    // on computers the panel is as tall as its content; on phones the sheet does this
    grow?.cancel(); grow = null; panel.classList.remove('growing');
    const to = panel.offsetHeight;
    if (narrow() || Math.abs(to - box.height) < 1) return;
    panel.classList.toggle('growing', body.scrollHeight <= body.clientHeight); // no scrollbar on the way to a height that needs none
    const a = grow = panel.animate({ height: [box.height + 'px', to + 'px'] }, { duration: 280, easing: EASE });
    a.onfinish = () => { panel.classList.remove('growing'); if (grow === a) grow = null; };
  };
}
function render() {
  if ((S.view === 'net' && !around.has(S.net)) || (S.view === 'route' && !around.has(S.route.split(':')[0]))) S.view = 'home'; // it has been switched off
  const v = S.q || (seek && narrow()) ? 'search' : S.view; // phones list everything until something is typed
  // a train is kept while its view is open, or while it is followed from somewhere else
  if (S.train && !S.follow && (over(S.view) ? S.under : S.view) !== 'train') S.train = null;
  const below = over(S.view) ? S.under : S.view;
  around.pick(isBus(S.train) ? S.train : null, below === 'dock' ? S.dock : null, below === 'route' ? S.route : null);
  const key = v + ':' + ({ line: S.line, station: S.station, train: S.train, dock: S.dock, net: S.net, route: S.route }[v] || '');
  const fresh = body.dataset.vk !== key;
  if (fresh) stopSlides();
  const arrive = fresh ? leave() : null;
  if (fresh) {
    body.dataset.vk = key;
  }
  panel.classList.toggle('nometro', off.has('metro'));
  panel.classList.toggle('ishome', S.view === 'home'); // also while searching from there
  panel.classList.toggle('sopen', searching());
  const total = [...(off.has('metro') ? [] : [['trains', live.length]]), ...around.counts()].map(([k, n]) => `<span><b>${n.toLocaleString(tr.around.locale)}</b> ${tr.counts[k][n === 1 ? 0 : 1]}</span>`).join(', '), el = document.getElementById('total');
  if (el.innerHTML !== total) el.innerHTML = total;
  if (v === 'line') renderLine(fresh);
  else if (!drag || fresh) { // a redraw would undo the slider's drag styles
    const h = { search: viewSearch, station: viewStation, train: viewTrain, about: viewAbout, settings: viewSettings, alerts: viewAlerts, keys: viewKeys, push: viewPush, lines: viewLines, home: viewHome, dock: () => around.viewDock(S.dock, { back: backBtn(), way: ICON.way, bell: id => !CONFIG.push || !CONFIG.gira ? '' : `<button class="btn sq bell" data-bell="${esc(id)}" aria-pressed="${Notify.on && Notify.gira.stations.includes(id)}" aria-label="${tr.bell}" title="${tr.bell}">${ICON.ring}</button>` }), net: () => around.viewNet(S.net, backBtn()), route: () => around.viewRoute(S.route, { back: backBtn(), whole: `<button class="ibtn" data-ar-fit aria-label="${tr.showWhole}">${ICON.fit}</button>` }) }[v]();
    if (fresh) body.innerHTML = lastHtml = h;
    else if (h !== lastHtml) {
      const sl = body.querySelector('.slider'), left = sl?.scrollLeft, from = sl?.dataset.from;
      patchHtml(body, lastHtml = h);
      const now2 = body.querySelector('.slider');
      // keep the same stop under the thumb when one drops off the front of the slider
      if (sl && now2 === sl && from !== sl.dataset.from) sl.scrollLeft = Math.max(0, left - (sl.dataset.from - from) * (sl.querySelector('li')?.offsetWidth || 0));
    }
  }
  if (fresh) body.scrollTop = 0;
  layout(fresh ? searching() ? 'full' : REST[v] : null);
  arrive?.();
  renderRide();
  paintClosed();
  syncHash();
}
setInterval(() => { refresh(); render(); }, 1000);

// says so when a line follows the timetable while others are live
const ttNote = l => isLive && !on[l] ? ' · ' + tr.ttTag : '';
function viewHome() {
  const n = live.length;
  const { day, sec } = now();
  let first = '';
  if (!n && !strike(day) && !strikeNow()?.on && !shutEarly() && !(isLive && activeTrains().length)) {
    const next = M.trips[dayType(day)].find(([, t0]) => t0 > sec);
    first = next ? tr.firstTrains(hhmm(next[1])) : tr.resumes;
  }
  const notes = [first].filter(Boolean).map(x => `<p class="note">${esc(x)}</p>`).join('');
  const saved = savedIds.map(id => `<button class="row" data-station="${esc(id)}"><span class="grow">${esc(ST[id].name)}</span><span class="chip">${ST[id].lines.map(badge).join('')}</span>${chev}</button>`).join('');
  const al = alerts(), on = [...new Set(al.flatMap(n => n.lines))], known = notices(), shut = known?.length && known.every(n => n.kind === 'closed');
  // the closed sheet on phones shows the notices and ends on the lines
  return `<div class="home">${notes}
    ${off.has('metro') ? '' : `<button class="row" data-go="alerts">${al.length ? alertDot(al[0]) : known && !shut ? '<span class="dot"></span>' : '<span class="dot off"></span>'}<span class="grow${al.length ? '' : ' muted'}">${al[0]?.kind === 'strike' ? tr.strikeDay + (al.length > 1 ? ` +${al.length - 1}` : '') : al.length ? tr.nAlerts(al.length) : shut ? tr.closed : known ? tr.good : tr.noStatus}</span><span class="chip">${on.map(badge).join('')}</span>${chev}</button>
    <div class="row pick"${around.any() ? '' : ' data-peek'}><button class="grow" data-go="lines">${METRO_LOGO}${tr.lines}</button>${LINE_IDS.map(l => `<button data-line="${l}" aria-label="${esc(tr.showLine(M.lines[l].name))}">${badge(l)}${alertOf(l) ? alertDot(alertOf(l)) : ''}</button>`).join('')}<button class="go" data-go="lines" tabindex="-1" aria-hidden="true">${chev}</button></div>`}
    ${around.tiles()}
    ${off.has('metro') && !around.any() ? `<button class="row" data-ways data-peek><span class="grow">${tr.pickWays}</span>${chev}</button>` : ''}
    ${saved ? `<h3>${ICON.star}${tr.saved}</h3>${saved}` : ''}
    ${CONFIG.push && Notify.trips.length ? `<h3>${ICON.way}${tr.trips}</h3>${Notify.trips.map(t => { const n = nextOn(t); return `<button class="row" data-station="${esc(t.from)}"><span class="grow">${esc(tripName(t))}</span>${n ? `<span class="muted">${minsTxt(n.wait)}</span>` : ''}${chev}</button>`; }).join('')}` : ''}
    <div class="more"><button data-news>${tr.news.row}</button><button data-go="about">${tr.about}</button><button class="keyb" data-go="keys">${tr.keysHead}</button></div></div>`;
}
function viewLines() {
  const per = Object.fromEntries(LINE_IDS.map(l => [l, live.filter(t => t.p.line === l).length]));
  return `<div class="lines"><div class="vh" data-grip>${backBtn()}${METRO_LOGO}<h2 class="grow">${tr.lines}</h2></div>` +
    LINE_IDS.map(l => `<button class="line" data-line="${l}" style="--c:${COLOR[l]}">${badge(l)}<span class="name">${esc(M.lines[l].name)}</span><span class="n">${alertOf(l) ? alertDot(alertOf(l)) : ''}${tr.trains(per[l])}${ttNote(l)}</span>
      <span class="strip" aria-hidden="true">${strip(l)}</span><span class="ends"><span>${esc(ends[l][0])}</span><span>${esc(ends[l][1])}</span></span></button>`).join('') + '</div>';
}
// every notice, shut to two lines until it is tapped; then the lines that run as they should
// closed, a notice says what and where; open, also why, in Metro's own words, and a way to see it on the map
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
function notice(n, open) {
  const one = n.lines.length === 1, cause = n.cause ? cap(tr.causes[n.cause]) : '', where = n.between ? n.between.map(id => ST[id].name).join(' – ') : '';
  const own = n.kind === 'strike' ? '' : ' lang="pt"', sub = where || cause;
  const at = n.between ? ` data-from="${n.between[0]}" data-to="${n.between[1]}"` : '';
  return `<div class="notice${open ? ' open' : ''}"><button data-notice="${esc(n.text)}" aria-expanded="${open}">
      <span class="mark">${one ? badge(n.lines[0]) : ''}${alertDot(n)}</span>
      <span class="grow"><b>${esc(n.kind === 'strike' ? tr.strikeDay : tr.kinds[n.kind])}</b>${sub ? `<small>${esc(sub)}</small>` : `<small class="first"${own}>${esc(n.text)}</small>`}</span>${one ? '' : `<span class="chip">${n.lines.map(badge).join('')}</span>`}${chev}</button>
    <div class="fold"><div>${where && cause ? `<p class="why">${esc(cause)}</p>` : ''}<p${own}>${esc(n.text)}</p>
      ${n.open ? openList(n.open) : ''}${n.lines.length ? `<div class="acts">${n.lines.map(l => `<button class="btn" data-line="${l}"${at}>${one ? ICON.map + tr.showMap : badge(l) + esc(M.lines[l].name)}</button>`).join('')}</div>` : ''}</div></div></div>`;
}
// the stations that open on a strike, by line
const openList = ids => `<div class="opens"><h4>${tr.openThen}</h4>${LINE_IDS.map(l => `<div>${badge(l)}<p>${LO[l].filter(([id]) => ids.includes(id)).map(([id]) => `<button data-station="${esc(id)}">${esc(ST[id].name)}</button>`).join('')}</p></div>`).join('')}</div>`;
const openNotice = al => S.open ?? (al.length === 1 ? al[0].text : ''); // a single notice is open from the start
// stations closed by a strike fade while it is in force, and before that while its notice is open
function paintClosed() {
  const st = strikeNow(), fade = st && (st.on || S.view === 'alerts' && alerts().some(n => n.kind === 'strike' && n.text === openNotice(alerts())));
  for (const [s, el] of dots) el.classList.toggle('closed', !!fade && !st.open.includes(s.id));
}
function viewAlerts() {
  const al = alerts(), known = notices(), busy = new Set((known || []).flatMap(n => n.lines)), shut = (known || []).filter(n => n.kind === 'closed').flatMap(n => n.lines);
  const open = openNotice(al), more = around.notices(open);
  const calm = (ls, text, mark) => ls.length ? `<div class="calm">${mark}<span class="grow">${text}</span><span class="chip">${ls.map(badge).join('')}</span></div>` : '';
  return `<div class="alerts"><div class="vh" data-grip>${backBtn()}<div class="grow"><h2>${tr.alerts}</h2>${more ? '' : `<p>${tr.alertsFrom}</p>`}</div></div>
    ${off.has('metro') && more ? '' : `${more ? '<h3>Metro</h3>' : ''}${al.map(n => notice(n, n.text === open)).join('')}
    ${known ? calm(LINE_IDS.filter(l => !busy.has(l) && !strikeNow()?.on), tr.good, `<span class="tick">${ICON.ok}</span>`) + calm(shut, tr.closed, '<span class="dot off"></span>') : `<p class="note"><b>${tr.noStatus}.</b> ${tr.noStatusText}</p>`}`}${more}${off.has('metro') && more ? '' : leadPush()}</div>`;
}
// the trains of a line where they are between its two ends, always in the same order so each mark keeps its train
const strip = l => live.filter(t => t.p.line === l).sort((a, b) => a.key < b.key ? -1 : 1).map(t => `<i${t.p.dir < 0 ? ' class="up"' : ''} style="left:${(Math.max(0, Math.min(1, t.m / G[l].len)) * 100).toFixed(1)}%"></i>`).join('');

function viewSearch() {
  const k = norm(S.q);
  const lines = LINE_IDS.filter(l => ENGLISH[l].startsWith(k) || [TXT.pt, TXT.en].some(t => norm(t.line(M.lines[l].name)).includes(k)));
  const sts = M.stations.filter(s => norm(s.name).includes(k) || ENGLISH[s.id]?.startsWith(k)).sort((a, b) => k ? norm(a.name).indexOf(k) - norm(b.name).indexOf(k) : savedIds.includes(b.id) - savedIds.includes(a.id) || a.name.localeCompare(b.name, 'pt'));
  const rest = around.search(S.q); // buses, trams and bikes
  if (!lines.length && !sts.length) return rest || `<p class="note">${tr.noMatch}</p>`;
  return '<div class="results">' +
    lines.map(l => `<button data-line="${l}">${badge(l)}<span>${esc(tr.line(M.lines[l].name))}</span></button>`).join('') +
    sts.map(s => `<button data-station="${esc(s.id)}"><span class="grow">${esc(s.name)}</span><span class="chip">${s.lines.map(badge).join('')}</span></button>`).join('') +
    '</div>' + rest;
}

function departures(sid) {
  return [...(isLive ? liveDepartures(sid) : []).filter(d => on[d.line]), ...(ST[sid].lines.every(l => on[l]) ? [] : ttDepartures(sid)).filter(d => !on[d.line])];
}
function ttDepartures(sid, reach = 3 * 3600) {
  const { day, sec } = now();
  const out = [];
  for (const [d, off] of serviceDays(day)) {
    if (strike(d) || shutEarly()) continue;
    for (const [pi, t0] of M.trips[dayType(d)]) {
      const p = P[pi], i = p.idx[sid];
      if (i === undefined || i === p.st.length - 1) continue;
      const dep = t0 + p.times[2 * i + 1] + off;
      if (dep >= sec - 20 && dep < sec + reach) out.push({ line: p.line, head: p.head, dir: p.dir, dep, key: d + ':' + pi + ':' + t0, wait: dep - sec, startsHere: i === 0 });
    }
  }
  return out.sort((a, b) => a.dep - b.dep);
}

// today's first and last timetable train each way: { 'A1': [first, last], ... }
let edgesFor = '', edgesOf = null;
function edges(sid) {
  const { day } = now(), key = sid + day;
  if (edgesFor === key) return edgesOf;
  edgesFor = key; edgesOf = {};
  if (!strike(day)) for (const [pi, t0] of M.trips[dayType(day)]) {
    const p = P[pi], i = p.idx[sid];
    if (i === undefined || i === p.st.length - 1) continue;
    const dep = t0 + p.times[2 * i + 1], e = edgesOf[p.line + p.dir] ||= [dep, dep];
    e[0] = Math.min(e[0], dep); e[1] = Math.max(e[1], dep);
  }
  return edgesOf;
}

function liveDepartures(sid) {
  const rel = srv() / 1000, out = [], seen = new Set();
  for (const train of feed.trains) for (const [stop, arr, dir, dest] of train.s) {
    const key = 'L' + train.id;
    if (stop !== sid || arr <= rel - 20 || !nb(train.line, sid, dir) || seen.has(key + dir)) continue; // no station beyond: it ends here
    seen.add(key + dir);
    out.push({ line: train.line, head: ST[dest].name, dir, dep: arr, key, wait: arr - rel, startsHere: !nb(train.line, sid, -dir) });
  }
  return out.sort((a, b) => a.dep - b.dep);
}

// a notice inside another view: one row that opens them all
const tellAlert = n => `<button class="tell" data-go="alerts">${alertDot(n)}<span class="grow">${esc(alertTitle(n))}</span>${n.lines.map(badge).join('')}${chev}</button>`;
// at a station on a strike: whether this one opens
const strikeHere = id => { const st = strikeNow(), yes = st?.open.includes(id); return st ? `<button class="tell" data-go="alerts"><span class="dot ${yes ? 'old' : 'bad'}"></span><span class="grow">${yes ? tr.strikeOpen : tr.strikeClosed}</span>${chev}</button>` : ''; };
// "4 min" with the number standing out, or "now"
const wait = txt => { const [n, unit] = txt.split(' '); return `<span class="in"><b>${n}</b>${unit ? `<small>${unit}</small>` : ''}</span>`; };
const whenBtn = () => { const says = byClock ? tr.showLeft : tr.showTimes; return `<button class="when${byClock ? ' at' : ''}" data-when aria-label="${says}" title="${says}">${ICON.clock}</button>`; };
const shareBtn = () => `<button class="btn sq" data-share aria-label="${tr.share}">${ICON.share}</button>`;
function viewStation() {
  const s = ST[S.station], deps = departures(s.id), first = edges(s.id), saved = savedIds.includes(s.id);
  const dist = S.userPos ? Math.round(distM(S.userPos, [s.lon, s.lat])) : null;
  const src = s.lines.some(l => on[l]) ? '<span class="dot"></span>' + tr.liveTag + s.lines.filter(l => !on[l]).map(l => ` · ${esc(M.lines[l].name)}: ${tr.ttTag}`).join('') : tr.ttTag;
  let html = `<div class="vh" data-grip>${backBtn()}<span class="lns">${s.lines.map(l => `<button data-line="${l}" title="${esc(tr.line(M.lines[l].name))}" aria-label="${esc(tr.showLine(M.lines[l].name))}">${badge(l)}</button>`).join('')}</span><h2 class="grow">${esc(s.name)}</h2></div>
    <div class="under">
      ${dist != null && dist < 30000 ? `<p>${tr.fromYou(dist < 1000 ? dist + ' m' : km(dist))}${dist < 4000 ? ' · ' + tr.walk(Math.max(1, Math.round(dist * 1.3 / 80))) : ''}</p>` : ''}
      <div class="acts"><a class="btn main" href="https://www.google.com/maps/dir/?api=1&amp;travelmode=walking&amp;destination=${s.lat.toFixed(6)},${s.lon.toFixed(6)}" target="_blank" rel="noopener noreferrer">${ICON.way}${tr.directions}</a>${shareBtn()}<button class="btn sq star" data-save aria-pressed="${saved}" aria-label="${tr.save}">${ICON.star}</button>${CONFIG.push ? `<button class="btn sq" data-from-here aria-label="${tr.tripFromHere}" title="${tr.tripFromHere}">${ICON.ring}</button>` : ''}</div></div>
    ${strikeHere(s.id)}${alerts().filter(n => n.lines.some(l => s.lines.includes(l))).map(tellAlert).join('')}
    <div class="sec" data-peek><h3>${tr.arrivals}</h3><span>${src}</span>${whenBtn()}</div>`;
  let later = null;
  const st = strikeNow(), tonight = st?.on && st.open.includes(s.id); // trains still to come, but nobody knows when
  // one block for each way out of the station; each row is a train you can ride
  for (const l of s.lines) for (const dir of [-1, 1]) {
    const next = nb(l, s.id, dir); if (!next) continue;
    const list = deps.filter(d => d.line === l && d.dir === dir).slice(0, 3), end = ends[l][dir > 0 ? 1 : 0];
    const then = list.length || tonight ? null : (later ||= ttDepartures(s.id, 30 * 3600)).find(d => d.line === l && d.dir === dir);
    html += `<div class="way"><h4><i aria-hidden="true">${dir > 0 ? '↓' : '↑'}</i>${esc(tr.nextIs(ST[next].name))}</h4>` + (list.length
      ? list.map(d => `<button class="go" data-train="${esc(d.key)}" aria-label="${esc(tr.trainTo(d.head))}: ${minsTxt(d.wait)}">${badge(l)}<span class="grow">${esc(d.head)}</span>${wait(minsTxt(d.wait))}</button>`).join('')
      : `<div class="go none">${badge(l)}<span class="grow">${esc(then ? then.head : end)}<small>${then ? tr.nextTt : tr.noTrains}</small></span>${then ? `<span class="in"><b>${hhmm(then.dep)}</b></span>` : ''}</div>`) + '</div>';
  }
  const hours = s.lines.flatMap(l => [-1, 1].filter(d => first[l + d]).map(d => `<div class="go">${badge(l)}<span class="grow">${esc(ends[l][d > 0 ? 1 : 0])}</span><span class="in">${hhmm(first[l + d][0])} – ${hhmm(first[l + d][1])}</span></div>`));
  return html + around.near(s) + (hours.length ? `<div class="way hours"><h3>${tr.today}</h3>${hours.join('')}</div>` : '');
}

// everything the train view and the ride card say about where a train is
function trainInfo(t) {
  const p = t.p, n = p.st.length, name = i => ST[p.st[i]].name;
  const metres = i => Math.abs(p.ms[i] - t.m);
  const dist = i => { const r = Math.round(metres(i) / 10) * 10; return r < 1000 ? r + ' m' : km(metres(i)); };
  // the last minute counts in seconds
  const left = s => byClock ? timeIn(s) : s < 10 ? tr.now : s < 55 ? Math.round(s / 10) * 10 + ' s' : Math.max(1, Math.round(s / 60)) + ' min';
  const eta = i => t.gone ? '–' : left(p.times[2 * i] - t.rel);
  const status = t.gone ? tr.gone
    : t.rel < 0 ? tr.leaves(name(0), hhmm(t.t0 + (t.d - now().day) * 86400))
    : t.done ? tr.arrived(name(n - 1))
    : t.dwell ? tr.stopped(name(t.i))
    : t.held ? tr.waiting(name(t.i))
    : tr.moving(name(t.i), (metres(t.i) >= 5 ? dist(t.i) + ' · ' : '') + eta(t.i));
  // from the stop behind to the next one, or from the one it is standing at
  const m = M.lines[p.line].m, wait = t.dwell && !t.done && t.i < n - 1, a = wait ? p.st[t.i] : nb(p.line, p.st[t.i], -p.dir), b = p.st[wait ? t.i + 1 : t.i];
  const part = !a || t.rel < 0 ? 0 : t.done ? 1 : Math.max(0, Math.min(1, (t.m - m[a]) / (m[b] - m[a])));
  // to the end of its run: live trains only give a time for the next stops, so the rest is the usual running time
  let end = p.times[2 * (n - 1)] - t.rel;
  for (let id = p.st[n - 1], to; ST[id].name !== p.head && (to = nb(p.line, id, p.dir)); id = to) end += DW + run(p.line, id, to);
  return { n, name, metres, dist, eta, status, from: t.done ? n - 1 : t.i, a: a ? ST[a].name : '', b: ST[b].name, soon: t.done || t.gone || t.rel < 0 ? '' : eta(wait ? t.i + 1 : t.i), part, end: t.done || t.gone || t.rel < 0 ? '' : left(end) };
}

const progress = (x, t, time) => `<div class="prog" style="--c:${COLOR[t.p.line]}"><div><i style="width:${(x.part * 100).toFixed(1)}%"></i></div><p><span>${esc(x.a)}</span><span>${esc(x.b)}</span>${time && x.soon ? `<b>${x.soon}</b>` : ''}</p></div>`;
function viewTrain() {
  if (isBus(S.train)) return around.view({ all: S.all, follow: S.follow, back: backBtn(), icon: ICON.aim, when: whenBtn() });
  const t = findTrain(S.train), p = t.p, l = p.line, x = trainInfo(t), stopped = t.dwell && !t.done && !t.gone;
  const rest = [];
  for (let i = x.from; i < x.n; i++) rest.push(i);
  const slider = rest.map((i, k) => `<li${k ? '' : ' class="cur"'}><b>${esc(x.name(i))}</b><span>${x.eta(i)}</span></li>`).join('');
  // the stops we have a time for, then the others up to the end of its run
  const last = rank(l, p.st[x.n - 1]), stops = rest.map(i => [p.st[i], x.eta(i)]);
  for (let r = last + p.dir; LO[l][r] && ST[LO[l][r - p.dir][0]].name !== p.head; r += p.dir) stops.push([LO[l][r][0], '']);
  const long = stops.length > 7, few = long ? stops.slice(0, 6).filter(s => s[1]) : stops;
  const row = ([id, eta]) => `<li><button data-station="${esc(id)}"><span class="grow">${esc(ST[id].name)}</span>${eta ? wait(eta) : ''}</button></li>`;
  return `<div class="vh" data-grip>${backBtn()}<span class="lns"><button data-line="${l}" title="${esc(tr.line(M.lines[l].name))}" aria-label="${esc(tr.showLine(M.lines[l].name))}">${badge(l)}</button></span><h2 class="grow">${esc(tr.to(p.head))}</h2>${shareBtn()}</div>
    <p class="state" style="--c:${COLOR[l]}"><span class="dot${stopped ? ' ring' : ''}"></span><span>${esc(x.status)}</span></p>
    ${progress(x, t)}
    <div class="slider${stopped ? ' stopped' : ''}" data-from="${t.live ? rank(l, p.st[x.from]) * p.dir : x.from}" style="--c:${COLOR[l]}"><ol>${slider}</ol></div>
    <div class="acts" data-peek><button class="btn${S.follow ? '' : ' main'}" data-follow>${ICON.aim}${S.follow ? tr.stopFollow : tr.follow}</button><button class="btn" data-line="${l}">${ICON.line}${tr.wholeLine}</button></div>
    <div class="cap ar-cap"><h3>${tr.nextStops}</h3>${whenBtn()}</div>
    <ol class="next${long ? ' long' + (S.all ? ' open' : '') : ''}" style="--c:${COLOR[l]}">${few.map(row).join('')}</ol>
    ${!long ? '' : `<div class="ar-rest${S.all ? ' on' : ''}"><div><ol class="next on" style="--c:${COLOR[l]}">${stops.slice(few.length).map(row).join('')}</ol></div></div>
    <button class="rest" data-all aria-expanded="${S.all}"><span class="grow">${esc(S.all ? tr.fewerStops : tr.moreStops(stops.length - few.length, p.head))}</span>${chev}</button>`}
    <p class="foot">${t.live ? tr.footLive : tr.footTt}</p>`;
}
// the train being followed, in a card of its own on computers: it stays while you look at other things in the panel
const ride = document.getElementById('ride'); let rideHtml = '';
function renderRide() {
  const t = S.follow && S.train && !narrow() && findTrain(S.train);
  ride.classList.toggle('on', !!t);
  if (!t) return;
  if (t.bus) { const h = around.rideCard(); if (h !== rideHtml) patchHtml(ride, rideHtml = h); return; }
  const x = trainInfo(t), l = t.p.line, going = !t.gone && !t.done && !t.dwell && !t.held && t.rel >= 0;
  const h = `<div class="top"><button class="who" data-ride aria-label="${tr.openRide}">${badge(l)}<span><span class="to"><b>${esc(tr.to(t.p.head))}</b>${x.end ? `<small>${tr.arrivesIn(x.end)}</small>` : ''}</span><span>${going ? `${tr.next} <em>${esc(x.name(t.i))}</em> · ${x.dist(t.i)}` : esc(x.status)}</span></span></button><button class="btn" data-stop aria-label="${tr.stopFollow}">${tr.stop}</button></div>${progress(x, t, true)}`;
  if (h !== rideHtml) patchHtml(ride, rideHtml = h);
}
ride.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if ('stop' in b.dataset) stopRide();
  else if (over(S.view) && S.under === 'train') closeOver();
  else if (S.view !== 'train') openTrain(S.train, true);
});

function renderLine(fresh) {
  const l = S.line, ord = LO[l], trains = live.filter(t => t.p.line === l), n = trains.length;
  if (fresh) {
    body.innerHTML = `<div class="vh" data-grip>${backBtn()}${badge(l)}<div class="grow"><h2>${esc(tr.line(M.lines[l].name))}</h2><p>${esc(ends[l][0])} – ${esc(ends[l][1])}</p></div><button class="ibtn" data-fit aria-label="${tr.showWhole}">${ICON.fit}</button></div>
      <div class="sec" data-peek><span data-n></span><span>${tr.stops(ord.length)}</span></div>
      <div data-al></div>
      <div class="diag" style="--c:${COLOR[l]};--n:${ord.length}"><div data-cut></div><ol>${ord.map(([id]) => {
        const other = ST[id].lines.filter(x => x !== l);
        return `<li><button class="stn${other.length ? ' x' : ''}" data-station="${esc(id)}"><span class="grow">${esc(ST[id].name)}</span>${other.map(badge).join('')}</button></li>`;
      }).join('')}</ol><div data-mk></div></div>`;
  }
  const al = body.querySelector('[data-al]');
  const n1 = alertOf(l), told = n1 ? tellAlert(n1) : '', cut = body.querySelector('[data-cut]');
  if (al.dataset.of !== told) { al.dataset.of = told; al.innerHTML = told; }
  // the closed stretch, as a broken line
  const gap = n1?.kind === 'halted' && n1.between?.map(id => rank(l, id)), dash = gap ? `<i style="--from:${gap[0]};--to:${gap[1]}"></i>` : '';
  if (cut.dataset.of !== dash) { cut.dataset.of = dash; cut.innerHTML = dash; }
  const count = body.querySelector('[data-n]'), ct = tr.running(n, `<b>${n}</b>`) + ttNote(l);
  if (count.innerHTML !== ct) count.innerHTML = ct;
  const mk = body.querySelector('[data-mk]'), have = new Map([...mk.children].map(e => [e.dataset.train, e]));
  for (const t of trains) {
    let e = have.get(t.key);
    if (e) have.delete(t.key); else { e = document.createElement('button'); e.dataset.train = t.key; mk.appendChild(e); }
    let k = 0; while (k < ord.length - 2 && ord[k + 1][1] <= t.m) k++;
    const f = Math.max(0, Math.min(1, (t.m - ord[k][1]) / ((ord[k + 1][1] - ord[k][1]) || 1)));
    const cls = `mk ${l}${t.p.dir > 0 ? ' dn' : ''}`, top = +((k + f + 0.5) / ord.length * 100).toFixed(3) + '%', lab = tr.trainTo(t.p.head);
    if (e.className !== cls) e.className = cls;
    if (e.style.top !== top) e.style.top = top;
    if (e.ariaLabel !== lab) e.ariaLabel = lab;
  }
  for (const e of have.values()) e.remove();
}

const KEYS = ['N', 'F', '/', 'Esc', 'W A S D', 'Q E', 'Shift', '+ −', `? | ${/Mac|iP(hone|ad|od)/.test(navigator.platform) ? '⌘' : 'Ctrl'} K`]; // labels in TXT, same order; | stands for "or"
const FORK = 'https://github.com/Rodaviva29/Transportes';
const PEOPLE = [['José Maria Martins', 'Jose-Maria-Martins'], ['João Chung', 'Rodaviva29']]; // name and GitHub user; the picture is people/<user>.jpg
const newsBtn = () => `<button class="ibtn" data-news aria-label="${tr.news.row}" title="${tr.news.row}">${ICON.news}</button>`;
function viewAbout() {
  const day = now().day, expired = ymd(day) > M.feed.end;
  const link = (u, t) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`;
  return `<div class="about"><div class="vh" data-grip>${backBtn()}<h2 class="grow">${tr.about}</h2>${newsBtn()}</div>
    <p class="tag">${tr.tag}</p><p class="lead">${tr.lead}</p>
    ${expired ? `<p class="tell">${tr.expired}</p>` : ''}
    <h3>${tr.howHead}</h3><p>${tr.howText}</p>
    <h3>${tr.privacyHead}</h3><p>${tr.privacyText}</p>
    <h3>${tr.dataHead}</h3><p class="fine">${tr.dataText(link('https://www.openstreetmap.org/copyright', 'OpenStreetMap'), link('https://openfreemap.org', 'OpenFreeMap'), link('https://openmaptiles.org/', 'OpenMapTiles'), link('https://github.com/tilezen/joerd/blob/master/docs/attribution.md', 'Terrain Tiles'))}</p><p class="fine">${around.credits()}</p>
    <div class="links">
      <div class="row"><span class="grow">${tr.people}</span><span class="stack">${PEOPLE.map(([n, u]) => `<a href="https://github.com/${u}" target="_blank" rel="noopener" title="${esc(n)}" aria-label="${esc(tr.profile(n))}"><img src="/people/${u.toLowerCase()}.jpg" width="28" height="28" alt=""></a>`).join('')}</span></div>
      <div class="row"><span class="grow">${tr.source}</span>${[['https://github.com/Jose-Maria-Martins/metrolisboa', 'GitHub'], [FORK, 'Fork']].map(([u, t]) => `<a href="${u}" target="_blank" rel="noopener">${t}${ICON.out}</a>`).join('')}</div></div></div>`;
}
const viewKeys = () => `<div class="keys"><div class="vh" data-grip>${backBtn()}<h2 class="grow">${tr.keysHead}</h2></div>${KEYS.map((k, i) => `<div><span class="grow">${i || nearPick !== 'me' ? tr.keys[i] : tr.here}</span>${k.split(' ').map(x => x === '|' ? `<small>${tr.or}</small>` : `<kbd>${esc(x)}</kbd>`).join('')}</div>`).join('')}</div>`;

// Photos of the map itself for the map types and the scenes, in public/thumbs/. LIKE: the ones that change with the theme
const LIKE = ['standard', 'terrain', 'plain'];
const thumb = (k, dark) => `<img src="/thumbs/${k}${LIKE.includes(k) ? dark ? '-dark' : '-light' : ''}.webp" width="360" height="216" alt="" decoding="async">`;
const BARS = '<span class="bars" aria-hidden="true"><i></i><i></i><i></i></span>'; // dancing, while music plays
let setTab = 'map'; // which half of Map and settings shows: 'map' or 'ways'
function viewSettings() {
  const seg = (name, keys, labels, cur, attr = () => '') => `<div class="seg" role="group" aria-label="${name}" style="--n:${keys.length};--i:${keys.indexOf(cur)}">${keys.map((k, i) => `<button data-${attr.key}="${k}"${attr(k)} aria-pressed="${k === cur}">${labels[i]}</button>`).join('')}</div>`;
  const plain = key => Object.assign(() => '', { key }), langAttr = Object.assign(k => ` lang="${TXT[k].code}"`, { key: 'lang' });
  return `<div class="set"><div class="vh" data-grip>${backBtn()}<h2 class="grow">${tr.settings}</h2>${newsBtn()}</div>
    <div class="tabs">${seg(tr.settings, ['map', 'ways'], tr.tabs, setTab, plain('tab'))}</div>
    <div class="tab">${setTab === 'ways' ? viewWays() : `
    <h3>${tr.mapType}</h3><div class="cards" role="group" aria-label="${tr.mapType}">${MAPS.map((k, i) => `<button data-map="${k}" aria-pressed="${k === mapType}">${thumb(k, theme() === 'dark')}${tr.mapTypes[i]}</button>`).join('')}</div>
    <h3>${tr.sceneHead}</h3><div class="cards small" role="group" aria-label="${tr.sceneHead}">${Scene.ALL.map(k => `<button data-scene="${k}" aria-pressed="${k === scenePick}">${thumb(k, theme() === 'dark')}${tr.scenes[k]}</button>`).join('')}</div>
    <button class="lead-in" data-tour>${ICON.tour}<span class="grow"><b>${tr.explore}</b><small>${tr.exploreSub}</small></span></button>
    ${CONFIG.music ? `<h3>${tr.musicHead}${Music.on ? BARS : ''}</h3>${seg(tr.musicHead, ['off', ...Music.ALL], ['off', ...Music.ALL].map(k => tr.tunes[k]), Music.on || 'off', plain('tune'))}` : ''}
    <h3>${tr.onMap}</h3>${CITY.map(k => `<button class="sw" role="switch" data-show="${k}" aria-checked="${!off.has(k)}"><span class="grow">${tr.shows[k]}</span><i></i></button>`).join('')}
    <h3>${tr.nearHead}</h3>${seg(tr.nearHead, NEARS, tr.nears, nearPick, plain('near'))}
    <h3>${tr.theme}</h3>${seg(tr.theme, THEMES, tr.themes, themePick, plain('theme'))}
    <h3>${tr.language}</h3>${seg(tr.language, ['pt', 'en'], ['Português', 'English'], lang, langAttr)}
    ${Feel.can ? `<button class="sw buzz" role="switch" data-buzz aria-checked="${Feel.on}"><span class="grow">${tr.buzz}</span><i></i></button>` : ''}
    ${CONFIG.push ? `<button class="row" data-go="push"><span>${tr.pushHead}</span>${chev}</button>` : ''}
    <button class="row" data-go="about"><span>${tr.about}</span>${chev}</button>`}</div></div>`;
}
// the metro and what else runs in the city: each can be turned on, and what it shows chosen
function viewWays() {
  const all = !off.has('metro'), sw = (k, cls, label, dis = '') => `<button class="sw ${cls}" role="switch" data-show="${k}" aria-checked="${!off.has(k) && !dis}"${dis}>${label}<i></i></button>`;
  const some = [...off].some(k => !CITY.includes(k) && k !== 'metro') || around.partial();
  return `<div class="shows"><h3>${tr.onMap}</h3><button class="all" data-show=""${some ? '' : ' disabled'}>${tr.showAll}</button></div>
    ${sw('metro', 'mode', `<span class="ar-key metro" aria-hidden="true"></span><span class="grow">Metro<small>${tr.metroWhat}</small></span>`)}
    ${all ? `${SHOWS.map(k => sw(k, 'sub part', `<span class="grow">${tr.shows[k]}</span>`, (k === 'colours' && off.has('tracks')) || (k === 'names' && off.has('stations')) ? ' disabled' : '')).join('')}
    <div class="picks" role="group" aria-label="${tr.lines}">${LINE_IDS.map(l => `<button data-show="${l}" aria-pressed="${!off.has(l)}" aria-label="${esc(tr.line(M.lines[l].name))}">${badge(l)}<span>${esc(M.lines[l].name)}</span></button>`).join('')}</div>` : ''}
    ${around.switches()}`;
}

// ---------- notifications and favourite trips (notify.js) ----------
const ORDER = Object.fromEntries(LINE_IDS.map(l => [l, LO[l].map(e => e[0])]));
const tripName = t => `${ST[t.from].name} → ${ST[t.to].name}`;
const wayOf = t => Routes.find(ORDER, t.from, t.to) || [];
const nextOn = t => { const [leg] = wayOf(t); return leg && departures(t.from).find(d => d.line === leg.line && d.dir === leg.dir); };
const daysTxt = d => d === '0123456' ? tr.everyDay : d === '12345' ? tr.weekdays : d === '06' ? tr.weekend : [...d].sort((a, b) => (a || 7) - (b || 7)).map(x => tr.dayNames[x].slice(0, 3)).join(', ');
const leadPush = () => !CONFIG.push ? '' : `<button class="lead-in" data-go="push">${ICON.ring}<span class="grow"><b>${tr.pushHead}</b><small>${tr.pushSub}</small></span>${chev}</button>`;
const WEEK = [1, 2, 3, 4, 5, 6, 0];
let draft = null; // the reminder being written: { i: its place in its list or -1, days, at: '08:30', before } and from and to for a trip, bus, from and line for a bus, or dock for a Gira station
let pushTab = 'metro'; // which part of Notifications shows: 'metro', 'buses' or 'gira'
const kindOf = d => 'dock' in d ? 'check' : d.bus ? 'ride' : 'trip', TAB_OF = { trip: 'metro', ride: 'buses', check: 'gira' };
// days of the week. way: whose hours they are, or none for the reminder being written
function dayPick(days, way = '') {
  const w = way && ` data-way="${way}"`;
  return `<div class="field"><div class="hd"><span>${tr.days}</span>${[['12345', tr.weekdays], ['06', tr.weekend], ['0123456', tr.allDays]].map(([d, t]) => `<button data-days="${d}"${w} aria-pressed="${days === d}">${t}</button>`).join('')}</div>
        <div class="week" role="group" aria-label="${tr.days}">${WEEK.map((d, i) => { const has = x => x !== undefined && days.includes(x); return `<button data-day="${d}"${w} class="${has(d) && has(WEEK[i - 1]) ? 'l' : ''}${has(d) && has(WEEK[i + 1]) ? 'r' : ''}" aria-pressed="${has(d)}" aria-label="${tr.dayNames[d]}">${tr.dayNames[d].slice(0, 3)}</button>`; }).join('')}</div></div>`;
}
function pickDays(way, f) { const days = f(way ? Notify.hours[way].days : draft.days); if (!way) draft.days = days; else if (days) return Notify.hour(way, { days }); render(); }
const timePick = (of, at, label, attr) => `<div class="field"><span>${label}</span><div class="time"><input type="time" ${attr} value="${at}" aria-label="${label}" required><button data-drop="${of}" aria-haspopup="listbox" aria-expanded="${menu?.of === of}" aria-label="${tr.times}">${ICON.clock}</button></div></div>`;
// the hours to be told in, for one kind
function viewHours(way) {
  const h = Notify.hours[way], { from, to, days } = h || Notify.DAYTIME, at = m => hhmm(m * 60);
  return `<button class="sw mode" role="switch" data-hours="${way}" aria-checked="${!!h}"><span class="grow">${tr.hours}<small>${h ? `${at(from)} – ${at(to)} · ${daysTxt(days)}` : tr.anyTime}</small></span><i></i></button>
      <div class="ar-rest${h ? ' on' : ''}"><div><div class="draft hours"><div class="span">${timePick(way + ':from', at(from), tr.hoursFrom, `data-hour="${way}:from"`)}${timePick(way + ':to', at(to), tr.hoursTo, `data-hour="${way}:to"`)}</div>${dayPick(days, way)}</div></div></div>`;
}
function viewPush() {
  const st = Notify.state, ok = st !== 'install', slot = (k, x) => `<div class="slot" data-k="${k}">${x}</div>`, wants = x => ok ? `<div class="wants"${Notify.on ? '' : ' inert'}>${x}</div>` : '';
  const pick = k => k === 'line' ? `<button data-drop="line" aria-haspopup="listbox" aria-expanded="${menu?.of === 'line'}"><small>${tr.busLine}</small><span class="grow">${esc(around.busName(draft.line).replace(/^\d+ · /, ''))}</span>${around.sign(draft.line)}${ICON.drop}</button>`
    : k === 'dock' ? `<button data-drop="dock" aria-haspopup="listbox" aria-expanded="${menu?.of === 'dock'}"><small>${tr.rack}</small><span class="grow">${around.dockName(draft.dock)}</span>${ICON.drop}</button>`
    : `<button data-drop="${k}" aria-haspopup="listbox" aria-expanded="${menu?.of === k}"><small>${tr[k === 'to' ? 'dest' : k]}</small><span class="grow">${esc(ST[draft[k]].name)}</span>${ST[draft[k]].lines.map(badge).join('')}${ICON.drop}</button>`;
  const form = kind => `<div class="draft"><div class="od ${kind}">${{ trip: ['from', 'to'], ride: ['from', 'line'], check: ['dock'] }[kind].map(pick).join('')}</div>
      ${timePick('at', draft.at, kind === 'trip' ? tr.when : tr.at, 'data-d="at"')}
      ${dayPick(draft.days)}
      ${kind !== 'trip' ? '' : `<div class="field"><span>${tr.tell}</span><div class="seg" role="group" aria-label="${tr.tell}" style="--n:5;--i:${Notify.BEFORE.indexOf(draft.before)}">${Notify.BEFORE.map((b, i) => `<button data-before="${b}" aria-pressed="${b === draft.before}"${i ? ` aria-label="${tr.ahead(tr.aheads[i].replace(/m$/, 'min'))}"` : ''}>${tr.aheads[i]}</button>`).join('')}</div></div>`}
      <div class="acts"><button class="btn main" data-trip="save"${draftOk() ? '' : ' disabled'}>${tr.saveTrip}</button><button class="btn" data-trip="cancel">${tr.cancel}</button>${draft.i >= 0 ? `<button class="btn sq bin" data-trip="remove" aria-label="${kind === 'trip' ? tr.removeTrip : tr.removeOne}" title="${kind === 'trip' ? tr.removeTrip : tr.removeOne}">${ICON.bin}</button>` : ''}</div></div>`;
  // the reminders of one kind, each opening into its form, and the button that adds one
  const list = (kind, all, name, after, note, add, more = '') => {
    const open = i => draft && kindOf(draft) === kind && draft.i === i;
    return [['note:' + kind, all.length || open(-1) ? '' : `<p class="note">${note}</p>`],
      ...all.map((t, i) => [`${kind}:${i}`, open(i) ? form(kind) : `<button class="row trip" data-trip="${kind}:${i}"><span class="grow">${name(t)}<small>${daysTxt(t.days)} · ${hhmm(t.at * 60)}${t.before ? ' · ' + tr.ahead(tr.aheads[Notify.BEFORE.indexOf(t.before)]) : ''}</small></span>${after(t)}${chev}</button>`]),
      [kind + ':-1', open(-1) ? form(kind) : all.length < 10 && add ? `<button class="row add" data-trip="${kind}:-1">${ICON.plus}<span class="grow">${add}</span></button>` : '']].map(x => slot(...x)).join('');
  };
  const chip = x => `<span class="chip">${x}</span>`;
  const part = {
    metro: () => wants(`<h3>${tr.pushLines}</h3><div class="picks" role="group" aria-label="${tr.pushLines}">${LINE_IDS.map(l => `<button data-tell="${l}" aria-pressed="${Notify.lines.includes(l)}" aria-label="${esc(tr.pushLine(M.lines[l].name))}">${badge(l)}<span>${esc(M.lines[l].name)}</span></button>`).join('')}</div>
      <button class="sw mode" role="switch" data-tell-good aria-checked="${Notify.good}"><span class="grow">${tr.pushGood[0]}<small>${tr.pushGood[1]}</small></span><i></i></button>${viewHours('metro')}`)
      + `<h3>${tr.trips}</h3>${list('trip', Notify.trips, t => esc(tripName(t)), t => chip([...new Set(wayOf(t).map(l => l.line))].map(badge).join('')), tr.tripsNote, tr.addTrip)}`,
    buses: () => {
      const B = Notify.buses;
      return wants(`<h3>${tr.around.noticesHead}</h3><button class="sw mode" role="switch" data-tell-bus aria-checked="${!!B}"><span class="grow">${tr.pushBus}<small>${tr.pushBusSub}</small></span><i></i></button>
      <div class="ar-rest${B ? ' on' : ''}"><div><div class="tags">${(B?.lines || []).map(l => `<button data-bus-line="${l}" aria-label="${tr.dropLine(l)}">${around.sign(l)}${ICON.x}</button>`).join('') || `<span>${tr.allBuses}</span>`}${(B?.lines.length || 0) < Notify.FULL ? `<button data-drop="busline" aria-haspopup="listbox" aria-expanded="${menu?.of === 'busline'}">${ICON.plus}${tr.addLine}</button>` : ''}</div>${viewHours('buses')}</div></div>
      <p class="note">${tr.pushCarris}</p>`) + `<h3>${tr.ridesHead}</h3>${list('ride', Notify.rides, t => esc(ST[t.from]?.name), t => chip(around.sign(t.line)), tr.ridesNote, around.linesNear() && tr.addRide)}`;
    },
    gira: () => {
      const G = Notify.gira;
      return wants(`<h3>${tr.dockHead}</h3>${slot('note:dock', `<p class="note">${G.stations.length ? tr.dockHours : tr.dockNote}</p>`)}${G.stations.map((id, i) => slot('dock:' + i, `<div class="row watch"><button class="grow" data-open-dock="${id}">${around.dockName(id)}</button><button class="ibtn" data-unwatch="${id}" aria-label="${esc(tr.dropDock(around.dockName(id)))}">${ICON.x}</button></div>`)).join('')}
      ${slot('dock:-1', G.stations.length < Notify.FULL ? `<button class="row add" data-drop="rack" aria-haspopup="listbox" aria-expanded="${menu?.of === 'rack'}">${ICON.plus}<span class="grow">${tr.addDock}</span></button>` : '')}
      <h3>${tr.pushGira}</h3>${Notify.DOCK.map(k => `<button class="sw" role="switch" data-tell-dock="${k}" aria-checked="${G.tell.includes(k)}"><span class="grow">${tr.pushDock[k]}</span><i></i></button>`).join('')}${viewHours('gira')}`)
      + `<h3>${tr.checks}</h3>${list('check', Notify.checks, t => around.dockName(t.station), () => '', tr.checksNote, around.dockList().length && tr.addCheck)}`;
    }
  };
  return `<div class="set push"><div class="vh" data-grip>${backBtn()}<h2 class="grow">${tr.pushHead}</h2></div>
    ${ok ? `<button class="sw" role="switch" data-push aria-checked="${Notify.on}"${st === 'none' || st === 'busy' ? ' disabled' : ''}><span class="grow">${tr.pushOn}</span><i></i></button><div role="status">${tr.pushNote[st] ? `<p class="note">${tr.pushNote[st]}</p>` : ''}</div>`
      : ''}
    <div>${Install.view(tr.get)}</div>
    <div class="tabs even"><div class="seg" role="group" aria-label="${tr.pushHead}" style="--n:${PUSH_TABS.length};--i:${PUSH_TABS.indexOf(pushTab)}">${PUSH_TABS.map((k, i) => `<button data-push-tab="${k}" aria-pressed="${k === pushTab}">${tr.pushTabs[i]}</button>`).join('')}</div></div>
    <div class="tab">${part[pushTab]()}</div></div>`;
}
const PUSH_TABS = CONFIG.gira ? ['metro', 'buses', 'gira'] : ['metro', 'buses']; // EMEL's open list has no bikes to tell of
// a list to pick from, next to the button that opens it. It lives outside the panel, which would cut it. of: what it is for
let menu = null;
function closeMenu(back) {
  if (!menu) return;
  const { el, btn } = menu; menu = null;
  btn.setAttribute('aria-expanded', 'false');
  if (back) btn.focus({ preventScroll: true });
  el.inert = true; el.classList.remove('open'); setTimeout(() => el.remove(), 180);
}
function openMenu(btn, of, items, value, pick) { // items: [[value, what it says, after it], ...]
  closeMenu();
  const el = document.createElement('div'), r = (btn.closest('.od') || btn.parentElement).getBoundingClientRect(), at = btn.getBoundingClientRect();
  el.className = 'menu'; el.setAttribute('role', 'listbox');
  el.innerHTML = items.map(([v, t, after = '']) => `<button role="option" tabindex="-1" data-v="${v}" aria-selected="${v === value}"><span class="grow">${esc(t)}</span>${after}${ICON.tick}</button>`).join('');
  document.body.append(el);
  const under = innerHeight - at.bottom - 16, above = at.top - 16, up = under < 230 && above > under;
  el.style.cssText = `left:${r.left}px;width:${r.width}px;max-height:${Math.min(296, up ? above : under)}px;` + (up ? `bottom:${innerHeight - at.top + 6}px;--o:100%` : `top:${at.bottom + 6}px;--o:0%`);
  el.style.setProperty('--bar', el.offsetWidth - el.clientWidth + 'px'); // the scrollbar, so the symbols stay under the button's own
  const all = [...el.children], now = all.find(o => o.dataset.v === value) || all.find(o => o.dataset.v > value) || all[0];
  el.scrollTop = now.offsetTop - (el.clientHeight - now.offsetHeight) / 2;
  el.addEventListener('click', e => { const o = e.target.closest('button'); if (o) { closeMenu(true); pick(o.dataset.v); } });
  let typed = '', last = 0;
  el.addEventListener('keydown', e => {
    e.stopPropagation(); // not the shortcuts of the map
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const i = all.indexOf(document.activeElement), go = o => { e.preventDefault(); o?.focus(); };
    if (e.key === 'Escape' || e.key === 'Tab') { e.preventDefault(); closeMenu(true); }
    else if (e.key === 'ArrowDown') go(all[Math.min(all.length - 1, i + 1)]);
    else if (e.key === 'ArrowUp') go(all[Math.max(0, i - 1)]);
    else if (e.key === 'Home') go(all[0]);
    else if (e.key === 'End') go(all.at(-1));
    else if (e.key.length === 1 && e.key !== ' ') { // typing a name goes to it
      typed = Date.now() - last > 800 ? e.key : typed + e.key; last = Date.now();
      go(all.find(o => norm(o.textContent).startsWith(norm(typed))));
    }
  });
  menu = { el, btn, of };
  btn.setAttribute('aria-expanded', 'true');
  now.focus({ preventScroll: true }); el.offsetWidth; el.classList.add('open');
}
function drop(btn) {
  const of = btn.dataset.drop;
  if (menu?.of === of) return closeMenu(true);
  if (of === 'at') return openMenu(btn, of, Array.from({ length: 77 }, (_, i) => [hhmm(21600 + i * 900)]).map(([t]) => [t, t]), draft.at, t => { draft.at = body.querySelector('[data-d=at]').value = t; render(); }); // 06:00 to 01:00
  if (of.includes(':')) { const [way, end] = of.split(':'); return openMenu(btn, of, Array.from({ length: 48 }, (_, i) => hhmm(i * 1800)).map(t => [t, t]), hhmm(Notify.hours[way][end] * 60), t => { body.querySelector(`[data-hour="${of}"]`).value = t; Notify.hour(way, { [end]: minOf(t) }); }); }
  if (of === 'dock') return openMenu(btn, of, around.dockList().map(([id, name]) => [id, name, `<small>${id}</small>`]), draft.dock, id => { draft.dock = id; render(); });
  const lines = around.linesNear() || {}, busItem = l => [l, around.busName(l), ''];
  if (of === 'busline') return openMenu(btn, of, [...new Set(Object.values(lines).flat())].sort().filter(l => !Notify.buses.lines.includes(l)).map(busItem), '', l => Notify.busLine(l));
  if (of === 'rack') return openMenu(btn, of, around.dockList().filter(s => !Notify.gira.stations.includes(s[0])).map(([id, name]) => [id, name, `<small>${id}</small>`]), '', id => reslot(() => Notify.dock(id)));
  if (of === 'line') return openMenu(btn, of, (lines[draft.from] || []).map(busItem), draft.line, l => { draft.line = l; render(); });
  const other = of === 'from' ? 'to' : 'from';
  openMenu(btn, of, M.stations.filter(s => !draft.bus || lines[s.id]).sort((a, b) => a.name.localeCompare(b.name, 'pt')).map(s => [s.id, s.name, s.lines.map(badge).join('')]), draft[of], id => {
    if (id === draft[other]) draft[other] = draft[of]; // the same station at both ends: turn the trip around
    draft[of] = id; if (draft.bus && !lines[id].includes(draft.line)) draft.line = lines[id][0];
    render();
  });
}
document.addEventListener('pointerdown', e => { if (menu && !menu.el.contains(e.target) && !menu.btn.contains(e.target)) closeMenu(); }, true);
addEventListener('resize', () => closeMenu());
body.addEventListener('scroll', () => closeMenu(), { passive: true });
const minOf = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
const draftOk = () => ('dock' in draft ? draft.dock : draft.bus ? draft.line : draft.from !== draft.to) && draft.days && /^\d\d:\d\d$/.test(draft.at);
function newDraft(i, from = savedIds[0] || S.near || 'RA') {
  const t = Notify.trips[i];
  return t ? { ...t, i, at: hhmm(t.at * 60) } : { i: -1, from, to: from === 'BC' ? 'SA' : 'BC', days: '12345', at: '08:30', before: 15 };
}
// the same for a bus at a metro station: only those of Carris Metropolitana say live when they come
function newRide(i) {
  const t = Notify.rides[i], lines = around.linesNear() || {}, from = [S.station, savedIds[0], S.near, 'CM'].find(id => lines[id]);
  return t ? { ...t, bus: true, i, at: hhmm(t.at * 60) } : { bus: true, i: -1, from, line: lines[from][0], days: '12345', at: '08:30', before: 0 };
}
function newCheck(i) {
  const t = Notify.checks[i];
  return t ? { dock: t.station, days: t.days, i, at: hhmm(t.at * 60), before: 0 } : { dock: Notify.gira.stations[0] || around.dockList()[0]?.[0], i: -1, days: '12345', at: '08:30', before: 0 };
}
// a trip opens into its form and shuts again: each place in the list (.slot) grows or shrinks to what it holds now,
// while the old content fades into the new. gone: the one that is taken away, as in its data-k: the ones after it move up
const slides = new Set();
function stopSlides() { for (const a of [...slides]) a.cancel(); }
function reslot(change, gone = '') {
  const all = () => [...body.querySelectorAll('.slot')], look = el => [el.offsetHeight, el.firstElementChild?.className || '', el.firstElementChild?.cloneNode(true)];
  const was = new Map(all().map(el => [el.dataset.k, look(el)]));
  stopSlides(); closeMenu();
  change(); render(); layout('full');
  if (RM.matches) return;
  const now = all(), lost = was.get(gone), [kind, n] = gone.split(':');
  if (lost) for (let i = +n; was.has(`${kind}:${i}`); i++) { const next = was.get(`${kind}:${i + 1}`); if (next) was.set(`${kind}:${i}`, next); else was.delete(`${kind}:${i}`); }
  const slide = (el, from, to, old, end) => {
    const t = { duration: 360, easing: EASE }, a = el.animate({ height: [from + 'px', to + 'px'] }, t);
    el.classList.add('slides'); slides.add(a);
    el.firstElementChild?.animate({ opacity: [0, 1] }, { duration: 240, delay: 60, fill: 'backwards' });
    if (old) {
      old.classList.add('old'); old.inert = true; el.append(old);
      old.animate({ opacity: [1, 0] }, { duration: 140, fill: 'forwards' });
    }
    a.onfinish = a.oncancel = () => {
      slides.delete(a); old?.remove(); el.classList.remove('slides'); end?.();
      if (a.playState !== 'finished' || slides.size) return;
      layout();
      body.querySelector('.draft')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    };
  };
  now.forEach(el => {
    const [h, kind, old] = was.get(el.dataset.k) || [0, ''], [to, is] = look(el);
    if (kind !== is || Math.abs(to - h) > 1) slide(el, h, to, kind !== is && old);
  });
  if (lost) { const el = document.createElement('div'); el.className = 'slot'; now.find(x => x.dataset.k === gone || x.dataset.k === kind + ':-1').before(el); slide(el, lost[0], 0, lost[2], () => el.remove()); }
}
function tripDo(what) {
  if (what === 'cancel') return reslot(() => { draft = null; });
  if (what !== 'save' && what !== 'remove') { const [kind, i] = what.split(':'); return reslot(() => { draft = { trip: newDraft, ride: newRide, check: newCheck }[kind](+i); }); }
  const kind = kindOf(draft), { i, from, to, line, dock, days, before } = draft;
  if (what === 'remove') return reslot(() => { draft = null; Notify[kind](i); }, `${kind}:${i}`);
  if (!draftOk()) return;
  const at = minOf(draft.at), t = { trip: { from, to, days, before, at }, ride: { from, line, days, at }, check: { station: dock, days, at } }[kind];
  reslot(() => { draft = null; Notify[kind](i, t); });
  needPush();
}
const fadeTab = () => { if (!RM.matches) body.querySelector('.tab').animate({ opacity: [0, 1] }, { duration: 220, easing: 'ease-out' }); };
function needPush() { if (Notify.can && !Notify.on && Notify.state !== 'denied') Notify.toggle(); } // a reminder needs them
// the bell of a Gira station. Where notifications can't work, their page says why
function bell(id) {
  Notify.dock(id); render();
  if (!Notify.gira.stations.includes(id)) return;
  if (!Notify.can || Notify.state === 'denied') { pushTab = 'gira'; openOver('push'); } else needPush();
}
for (const e of ['input', 'change']) body.addEventListener(e, ({ target }) => {
  if (draft && target.dataset?.d) { draft[target.dataset.d] = target.value; render(); }
  else if (target.dataset?.hour && e === 'change' && /^\d\d:\d\d$/.test(target.value)) { const [way, end] = target.dataset.hour.split(':'); Notify.hour(way, { [end]: minOf(target.value) }); }
});

// how much taller the notices end up once they have finished opening and closing
const unfolding = () => [...body.querySelectorAll('.notice')].reduce((sum, n) => {
  const open = n.classList.contains('open'), fold = n.querySelector('.fold > div'), first = n.querySelector('.first');
  return sum + (open ? fold.scrollHeight : 0) - fold.offsetHeight + (first ? (open ? 0 : first.scrollHeight) - first.offsetHeight : 0);
}, 0);

// ---------- the sheet's stops, on phones ----------
// low is only the title, peek ends on the element marked data-peek, mid is half the screen, full is all of the content (sheet.js does the moving)
function layout(stop, more = 0) {
  if (!narrow()) return sheet.off();
  if (slides.size) return; // the same goes for reslot()
  const v = body.dataset.vk.split(':')[0], first = body.firstElementChild, mark = body.querySelector('[data-peek]') || first.querySelector('.vh') || first;
  const top = body.getBoundingClientRect().top - body.offsetTop, foot = parseFloat(getComputedStyle(body).paddingBottom);
  const end = el => el.getBoundingClientRect().bottom - top + (el.matches('.vh') ? 0 : body.scrollTop) + foot;
  for (const x of body.querySelectorAll('.ar-rest')) more += (x.classList.contains('on') ? x.firstChild.scrollHeight : 0) - x.offsetHeight; // on its way: what it will be
  const full = searching() ? panel.offsetHeight : Math.min(panel.offsetHeight, end(body.lastElementChild) + more);
  const peek = Math.min(full, innerHeight * 0.6, end(mark));
  // put away: only the title, and on home the name
  const low = searching() ? peek : Math.min(peek, S.view === 'home' ? header[0].getBoundingClientRect().bottom - panel.getBoundingClientRect().top + foot - 8 : end(first.querySelector('.vh') || mark));
  // over the bar an iPhone draws at the bottom of an installed page: swipes from there are the phone's, so there has to be enough above it
  const under = foot - parseFloat(getComputedStyle(body).getPropertyValue('--fade')), least = under > 0 ? Math.min(peek, under + 72) : 0;
  // these are short: nothing useful to stop at half way
  sheet.measure({ low: Math.max(low, least), peek, full, mid: ['home', 'settings', 'alerts', 'lines', 'about', 'keys'].includes(v) ? full : Math.max(peek, Math.min(full, innerHeight * 0.5)) }, stop);
}
// keyboard focus moving below the fold opens the sheet
body.addEventListener('focusin', e => { if (narrow() && sheet.stop !== 'full' && e.target.matches(':focus-visible') && e.target.getBoundingClientRect().bottom > innerHeight) sheet.to('full'); });
// browsers that draw their own scrollbar: how much room it takes (app.css, --sb)
if (!CSS.supports('selector(::-webkit-scrollbar)')) { const fit = () => body.style.setProperty('--sb', body.offsetWidth - body.clientWidth + 'px'); fit(); addEventListener('resize', fit); }
addEventListener('resize', () => { paintSrc(); render(); });
// the keyboard lies over the page: keep the last results above it, and the page where it is
for (const e of ['resize', 'scroll']) visualViewport?.addEventListener(e, () => {
  if (visualViewport.scale > 1.01) return; // zoomed in with two fingers
  const keys = document.body.clientHeight - visualViewport.height; // not <html>: installed on an iPhone it says less than the whole screen
  panel.style.setProperty('--keys', keys > 80 ? Math.round(keys) + 'px' : '0px');
  if (narrow() && (visualViewport.offsetTop > 0 || scrollY > 0)) scrollTo(0, 0);
});

// ---------- URL ----------
// our own "s" parameter next to MapLibre's "c", which is left alone
function syncHash() {
  const v = over(S.view) ? S.under : S.view;
  const id = { line: S.line, station: S.station, train: isBus(S.train) ? null : S.train, dock: S.dock, route: S.route }[v]; // a bus soon stops being there: no link to it
  const parts = location.hash.slice(1).split('&').filter(x => x && !x.startsWith('s='));
  if (id) parts.push(`s=${v}:${id}`);
  const hash = parts.length ? '#' + parts.join('&') : '';
  if (leaving) return;
  let d = history.state?.d || 0;
  const want = depth(), url = location.pathname + location.search + hash;
  if (want < d) { leaving = url; history.go(want - d); }
  else if (want > d) while (d < want) history.pushState({ d: ++d }, '', url);
  else if (hash !== location.hash) history.replaceState(history.state, '', url);
}
// the browser's Back button does what the back arrow does: one history entry per step away from home
let leaving = ''; // the address to keep while our own back arrow drops entries
const depth = () => level(S.view) + (searching() ? 1 : 0);
// S.list: the line was opened from the list of lines, which is then one more step
const level = v => v === 'home' ? 0 : v === 'lines' || v === 'net' || v === 'route' ? 1 : (S.inNet && (v === 'train' || v === 'dock')) || (S.inRoute && v === 'train') ? 2 : v === 'line' ? 1 + S.list : over(v) ? 1 + level(S.under) : v === 'station' ? (S.ret ? 2 + S.list : 1) : S.prev ? (S.ret ? 3 + S.list : 2) : S.pl ? 2 + S.list : 1;
addEventListener('popstate', () => {
  if (!history.state) { // a link pasted into this tab
    history.replaceState({ d: 0 }, '');
    leaving = '-'; clearQ(); goHome(); leaving = '';
    return restore();
  }
  if (leaving) history.replaceState(history.state, '', leaving);
  else { leaving = '-'; while (depth() > (history.state?.d || 0)) goBack(); }
  leaving = '';
  syncHash();
});
function runningTrain(key) {
  if (/^L\d+[ABCD]$/.test(key)) return on[key.slice(-1)] && LT.has(key) && !LT.get(key).gone;
  if (!/^\d+:\d+:\d+$/.test(key) || on[P[key.split(':')[1]]?.line]) return false;
  const [d, pi, t0] = key.split(':').map(Number), { day } = now();
  return Math.abs(d - day) <= 1 && M.trips[dayType(d)].some(([a, b]) => a === pi && b === t0) && !findTrain(key).done;
}
function restore() {
  const [kind, ...rest] = (new URLSearchParams(location.hash.slice(1)).get('s') || '').split(':'), id = rest.join(':');
  if (kind === 'line' && LINE_IDS.includes(id)) pickLine(id);
  else if (kind === 'station' && ST.hasOwnProperty(id)) openStation(id, true);
  else if (kind === 'dock' && /^\d{1,4}$/.test(id)) { render(); around.goDock(id); }
  else if (kind === 'route' && /^[a-z]+:[\w-]{1,12}$/.test(id) && around.wakeFor(id)) openRoute(id);
  else {
    if (kind === 'alerts') openOver('alerts');
    render();
    // a train link needs to know which source is in use: give the first answer a moment
    if (kind === 'train') Promise.race([first, new Promise(r => setTimeout(r, 2500))]).then(() => { if (S.view === 'home' && runningTrain(id)) openTrain(id, true); });
  }
}

// ---------- actions ----------
// the camera to a station. flyTo takes as long as the way is far, which from close by is a jump, so there it glides instead
function approach(s, most = 18) { // most: the closest it may end up
  const z = map.getZoom(), pad = pad4(), p = map.project([s.lon, s.lat]), zoom = Math.max(Math.min(z, most), Math.min(most, 15.8));
  const far = Math.hypot(p.x - (innerWidth + pad.left - pad.right) / 2, p.y - (innerHeight + pad.top - pad.bottom) / 2) / Math.max(innerWidth, innerHeight);
  const to = { center: [s.lon, s.lat], zoom, padding: pad, essential: true };
  if (far > 1.2 || zoom - z > 2) map.flyTo(mo({ ...to, speed: 1.4 }));
  else map.easeTo(mo({ ...to, duration: 900 + 500 * Math.min(1, far + (zoom - z) / 2), easing: x => x < 0.5 ? 4 * x ** 3 : 1 - (2 - 2 * x) ** 3 / 2 }));
}
// the camera to a Gira station: so close that its `wide` metres fill what the panel leaves free, and tilted, as on a ride
function approachDock(id, { lon, lat, wide, spot }) {
  const pad = pad4(), across = Math.min((innerWidth - pad.left - pad.right) * (narrow() ? 0.94 : 0.62), (innerHeight - pad.top - pad.bottom) * 1.4);
  const zoom = Math.min(21.4, Math.log2(40075016.686 * Math.cos(lat * Math.PI / 180) / 512 * across / wide)), to = { zoom, pitch: 60, padding: pad, essential: true }, known = spot(), center = known?.at || [lon, lat];
  // seen from an end the first bike hides the others, so the map turns, no more than it has to
  const turned = row => { const b = map.getBearing(), d = wrap((b - row) * 2) / 2; return Math.abs(d) < 50 ? b + (d < 0 ? -1 : 1) * (62 - Math.abs(d)) : b; };
  map.flyTo(mo({ ...to, center, bearing: known ? turned(known.row) : map.getBearing(), speed: 1.6 }));
  if (known) return;
  // it stands a few metres from its point, beside the street or the tracks, which is known once they are on the map
  const settle = tries => {
    if (S.view !== 'dock' || S.dock !== id || !tries) return;
    if (map.isMoving()) return setTimeout(settle, 100, tries - 1);
    if (Math.abs(map.getZoom() - zoom) > 0.01 || distM(map.getCenter().toArray(), center) > 0.5) return; // somebody moved the map
    const at = spot(); if (at) map.easeTo(mo({ ...to, center: at.at, bearing: turned(at.row), duration: 900 })); else setTimeout(settle, 100, tries - 1);
  };
  settle(100);
}
function openStation(id, fly) {
  S.ret = S.view === 'line' ? S.line : S.view === 'train' ? S.ret : null;
  clearQ(); S.view = 'station'; S.station = id; S.follow = false; S.train = null;
  for (const [s, el] of dots) el.classList.toggle('sel', s.id === id);
  render();
  if (fly) approach(ST[id]);
}
function openTrain(key, follow) {
  if (S.view !== 'train') { S.prev = S.view === 'station' ? S.station : null; S.pl = S.view === 'line'; S.inNet = S.view === 'net'; S.inRoute = S.view === 'route'; }
  clearQ(); S.view = 'train'; if (S.train !== key) S.all = false; S.train = key; S.follow = !!follow;
  const l = findTrain(key)?.p.line;
  if (S.line && l && S.line !== l) { S.line = l; applyLine(); } // or the train would stay dimmed, as part of another line
  if (follow) { S.settle = 1800; S.tz = (narrow() ? 18.3 : 18.9) + (isBus(key) ? 0.7 : 0); S.tp = isBus(key) ? 64 : 68; } // a bus is much shorter than a train
  render();
}
// the page of Carris, Carris Metropolitana or Gira, with what is near
function openNet(k) { goHome(true); clearQ(); S.view = 'net'; S.net = k; render(); }
// the page of a route: 'carris:750'
function openRoute(key) { around.wakeFor(key); goHome(true); clearQ(); S.view = 'route'; S.route = key; render(); }
// to a stop of a bus: the panel stays only when it shows the route the stop is on
function goToStop(at) {
  if (searching() || S.view !== 'route') { goHome(true); clearQ(); render(); }
  if (narrow()) sheet.to('peek');
  approach(at, 17);
}
// a Gira station (around.js); `at`: where it is and how wide
function openDock(id, at) {
  if (S.view !== 'dock') { S.prev = S.view === 'station' ? S.station : null; S.inNet = S.view === 'net'; }
  clearQ(); S.view = 'dock'; S.dock = id; S.follow = false; S.train = null; S.pl = false;
  render();
  if (at) approachDock(id, at);
}
// leaving a ride: the camera backs away from the train and looks straight down, with north up
function overview(key) {
  const t = key && findTrain(key); if (!t) return;
  map.easeTo(mo({ center: trainPose(t).center, zoom: t.bus ? 16.2 : 14.6, pitch: 0, bearing: 0, padding: pad4(), duration: 1500, essential: true }));
}
function stopRide() { const key = S.train; S.follow = false; render(); overview(key); } // render() may forget the train
function toggleFollow() {
  if (S.follow) return stopRide();
  else if (S.view === 'train') return openTrain(S.train, true);
  else { S.follow = true; S.settle = 1000; }
  render();
}
function openOver(v, trip = null, open = null) { if (v === 'alerts') { S.open = open; around.unfold(open); } draft = trip; if (trip) pushTab = TAB_OF[kindOf(trip)]; if (!over(S.view)) S.under = S.view; clearQ(); S.view = v; render(); }
function closeOver() { S.view = S.under; render(); }
const toggleOver = v => S.view === v ? closeOver() : openOver(v);
function goLines() { goHome(true); S.view = 'lines'; render(); }
function goHome(quiet) { S.view = 'home'; S.list = 0; S.station = null; S.train = null; S.follow = false; S.prev = null; S.pl = false; S.ret = null; if (S.line) { S.line = null; applyLine(); } for (const [, el] of dots) el.classList.remove('sel'); if (quiet !== true) render(); }
function goBack() {
  if (searching()) closeSearch();
  else if (over(S.view)) closeOver();
  else if (S.follow && !narrow()) keepRiding(leaveTrain);
  else leaveTrain();
}
// Back while a train is being followed: the panel goes back, the camera stays with the train
function keepRiding(back) {
  const key = S.train;
  back(true);
  S.train = key; S.follow = true; render();
}
function leaveTrain(riding = false) {
  const rode = S.follow && !riding && S.train, close = S.view === 'dock' && map.getZoom() > 18;
  if ((S.view === 'train' || S.view === 'dock') && S.prev) openStation(S.prev, false);
  else if ((S.view === 'train' || S.view === 'dock') && S.inNet) openNet(S.net);
  else if (S.view === 'train' && S.inRoute) openRoute(S.route);
  else if ((S.view === 'train' && S.pl) || (S.view === 'station' && S.ret)) pickLine(S.view === 'train' ? S.line : S.ret, riding, S.list);
  else if (S.view === 'line' && S.list) goLines();
  else goHome();
  if (rode && S.view !== 'line' && S.view !== 'route') overview(rode); // a line is shown whole instead
  if (close) map.easeTo(mo({ zoom: 17, padding: pad4(), duration: 1200, essential: true })); // the street again, not an empty pavement
}
// how much of each line's track is seen, and of its colour: kept per line on the map, so they can fade
const SEEN = ['number', ['feature-state', 'seen'], 1], INKED = ['number', ['feature-state', 'inked'], 1];
const tracks = Object.fromEntries(LINE_IDS.map(l => [l, { seen: 1, inked: 1 }]));
let trackRun = 0;
function fadeTracks() {
  const run = ++trackRun, from = structuredClone(tracks), ms = RM.matches || !mapEl.classList.contains('drawn') ? 0 : 320;
  const to = l => ({ seen: +(S.line === l || (!off.has('tracks') && lineOn(l))), inked: +(S.line === l || !off.has('colours')) });
  if (LINE_IDS.every(l => { const n = to(l); return n.seen === tracks[l].seen && n.inked === tracks[l].inked; })) return;
  let f = 0, last = performance.now();
  const step = () => {
    if (run !== trackRun) return;
    const T = performance.now(), e = 1 - (1 - (f = ms ? Math.min(1, f + Math.min(T - last, 34) / ms) : 1)) ** 3; // a slow frame doesn't skip the fade
    last = T;
    for (const l of LINE_IDS) {
      const n = to(l);
      for (const k in n) tracks[l][k] = f === 1 ? n[k] : from[l][k] + (n[k] - from[l][k]) * e;
      map.setFeatureState({ source: 'tracks', id: l }, { ...tracks[l] });
    }
    if (f < 1) requestAnimationFrame(step);
  };
  step();
}
function applyLine() {
  mapEl.classList.toggle('dimmed', !!S.line); around.dim(!!S.line);
  for (const [s, el] of dots) el.classList.toggle('on', !!S.line && s.lines.includes(S.line));
  if (!map.getLayer('track')) return;
  const dim = (on, off) => S.line ? ['case', ['==', ['get', 'id'], S.line], on, off] : on;
  const spans = seen => ['interpolate', ['linear'], ['zoom'], 14.2, seen, 14.3, ['case', ['has', 'span'], 0, seen]]; // the viaducts start at 14.2
  map.setPaintProperty('track', 'line-opacity', spans(['*', SEEN, INKED, dim(1, 0.3)]));
  map.setPaintProperty('track-case', 'line-opacity', spans(['*', SEEN, dim(1, 0.22)]));
  map.setPaintProperty('track-edge', 'line-opacity', spans(['*', SEEN, dim(0.9, 0.2)]));
  for (const { id } of map.getStyle().layers) if (/^(ties|rail-?1)/.test(id)) map.setFilter(id, ['all', ['!', ['has', 'span']], ...(S.line ? [['==', ['get', 'id'], S.line]] : [])]);
  fadeTracks();
}
// room left round a fit: beside the panel on wide screens
const fitPad = (top = 30, bottom = 30) => narrow() ? { top, bottom, left: 30, right: 30 } : { top: 60, bottom: 100, left: 338, right: 60 };
// zoom out well past where the whole network fits this screen: from there the trains are lights
const NET = M.stations.reduce((b, s) => b.extend([s.lon, s.lat]), new maplibregl.LngLatBounds());
function limitZoom() {
  const pad = fitPad(), own = map.getPadding(); // cameraForBounds adds the map's own padding on top
  for (const k in pad) pad[k] -= own[k];
  const cam = map.cameraForBounds(NET, { padding: pad });
  if (cam) map.setMinZoom(Math.max(8.5, cam.zoom - 1.7));
}
// a first visit starts above Baixa-Chiado, then glides down to the nearest train
function glideIn() {
  const c = [ST.BC.lon, ST.BC.lat], d = t => distM(c, trainPose(t).center);
  const t = live.reduce((a, b) => a && d(a) <= d(b) ? a : b, null);
  if (moved || S.view !== 'home' || !t) return;
  map.easeTo(mo({ center: trainPose(t).center, zoom: 16.3, pitch: 62, bearing: 10, duration: 9000, easing: x => 1 - (1 - x) ** 3 }));
}
if (!hasCam && !last) {
  map.setPadding(pad4());
  Promise.all([map.once('style.load'), Promise.race([first, new Promise(r => setTimeout(r, 2500))])]).then(glideIn);
}
map.on('resize', limitZoom);
function fitLine(l, from, to) { // or only the stretch between two stations
  fitTo(from ? LO[l].slice(rank(l, from), rank(l, to) + 1).map(([id]) => [ST[id].lon, ST[id].lat]) : M.lines[l].pts, 45);
}
function fitTo(pts, pitch = 0) {
  const b = new maplibregl.LngLatBounds(), pad = pad4();
  for (const pt of pts) b.extend(pt);
  map.setPadding({ top: 0, bottom: 0, left: 0, right: 0 }); // fitBounds adds its own on top
  map.fitBounds(b, mo({ padding: fitPad(pad.top + 20, pad.bottom + 20), pitch, duration: 900 }));
}
function pickLine(l, stay, list = 0) {
  if (!stay) clearQ();
  S.line = l; S.station = null; S.train = null; S.follow = false; S.prev = null; S.pl = false; S.ret = null; S.list = list;
  for (const [, el] of dots) el.classList.remove('sel');
  applyLine();
  S.view = 'line'; render();
  if (!stay) fitLine(l);
}
// what goes with the link of a train: "my journey" only while it is followed
function shareText() {
  const t = S.view === 'train' && !isBus(S.train) && findTrain(S.train); if (!t || t.gone) return '';
  const x = trainInfo(t), stands = t.done || t.dwell || t.rel < 0 || !x.a, at = stands ? tr.shareAt(x.name(t.done ? x.n - 1 : t.rel < 0 ? 0 : t.i)) : tr.shareAt(x.a, x.b);
  return (S.follow ? tr.shareRide : tr.shareTrain)(M.lines[t.p.line].name, t.p.head, at);
}
// the phone's own share sheet, or the link on the clipboard
async function share(b) {
  addr._updateHashUnthrottled(); // on a ride it still says where the map was before
  const url = location.href, text = shareText();
  if (navigator.share && matchMedia('(pointer:coarse)').matches) return navigator.share({ title: document.title, ...(text && { text }), url }).catch(() => {});
  try { await navigator.clipboard.writeText(url); } catch { return; }
  b.classList.add('done'); b.dataset.said = tr.copied; b.setAttribute('aria-label', tr.copied);
  setTimeout(() => { b.classList.remove('done'); b.setAttribute('aria-label', tr.share); }, 1600);
}
function distM(a, b) { return Math.hypot((a[0] - b[0]) * KX, (a[1] - b[1]) * KY); }

body.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.line) { pickLine(b.dataset.line, false, S.view === 'lines' ? 1 : 0); if (b.dataset.from) fitLine(b.dataset.line, b.dataset.from, b.dataset.to); }
  else if (b.dataset.go === 'lines') goLines();
  else if (b.dataset.net) openNet(b.dataset.net);
  else if ('news' in b.dataset) news.open();
  else if ('ways' in b.dataset) { setTab = 'ways'; openOver('settings'); }
  else if (b.dataset.go) {
    openOver(b.dataset.go, null, b.dataset.open);
    const n = b.dataset.open && body.querySelector('.notice.open'); // the one that was asked for, right under the title
    if (n) body.scrollTop += n.getBoundingClientRect().top - body.querySelector('.vh').getBoundingClientRect().bottom - 8;
  }
  else if (b.dataset.notice) { S.open = b.getAttribute('aria-expanded') === 'true' ? '' : b.dataset.notice; render(); layout('full', unfolding()); }
  else if (b.dataset.station) openStation(b.dataset.station, true);
  else if (b.dataset.train) openTrain(b.dataset.train, true);
  else if ('follow' in b.dataset) toggleFollow();
  else if ('when' in b.dataset) { byClock = !byClock; keep('times', byClock ? 'at' : 'left'); render(); }
  else if ('all' in b.dataset) { S.all = !S.all; render(); layout('full'); }
  else if ('share' in b.dataset) share(b);
  else if ('fit' in b.dataset) { if (narrow()) sheet.to('peek'); fitLine(S.line); }
  else if ('save' in b.dataset) toggleSaved(S.station);
  else if ('back' in b.dataset) goBack();
  else if ('push' in b.dataset) Notify.toggle();
  else if (b.dataset.install) Install.act(b.dataset.install);
  else if (b.dataset.tell) Notify.line(b.dataset.tell);
  else if ('tellBus' in b.dataset) { Notify.tellBuses(); render(); }
  else if (b.dataset.busLine) Notify.busLine(b.dataset.busLine);
  else if (b.dataset.tellDock) Notify.tellDock(b.dataset.tellDock);
  else if ('tellGood' in b.dataset) Notify.tellGood();
  else if (b.dataset.hours) { closeMenu(); Notify.hour(b.dataset.hours); }
  else if (b.dataset.pushTab) { if (pushTab !== b.dataset.pushTab) { stopSlides(); closeMenu(); draft = null; pushTab = b.dataset.pushTab; render(); body.scrollTop = 0; layout(); fadeTab(); } }
  else if (b.dataset.unwatch) { const id = b.dataset.unwatch; reslot(() => Notify.dock(id), 'dock:' + Notify.gira.stations.indexOf(id)); }
  else if (b.dataset.openDock) around.goDock(b.dataset.openDock);
  else if (b.dataset.bell) bell(b.dataset.bell);
  else if (b.dataset.trip) tripDo(b.dataset.trip);
  else if ('fromHere' in b.dataset) openOver('push', newDraft(-1, S.station));
  else if (b.dataset.drop) drop(b);
  else if (b.dataset.days) pickDays(b.dataset.way, () => b.dataset.days);
  else if (b.dataset.day) pickDays(b.dataset.way, days => [...'0123456'].filter(d => days.includes(d) !== (d === b.dataset.day)).join(''));
  else if (b.dataset.before) { draft.before = +b.dataset.before; render(); }
  else if ('show' in b.dataset) setOff(b.dataset.show);
  else if (b.dataset.lang) setLang(b.dataset.lang);
  else if (b.dataset.scene) setScene(b.dataset.scene);
  else if (b.dataset.tab) { if (setTab !== b.dataset.tab) { setTab = b.dataset.tab; render(); body.scrollTop = 0; fadeTab(); } }
  else if ('tour' in b.dataset) tour.start();
  else if ('buzz' in b.dataset) { Feel.on = !Feel.on; render(); }
  else if (b.dataset.tune) pickTune(b.dataset.tune);
  else if (b.dataset.near) { nearPick = b.dataset.near; keep('near', nearPick); if (nearPick === 'station') me.hide(); applyStatic(); render(); }
  else if (b.dataset.theme) { themePick = b.dataset.theme; keep('theme', themePick); if (Scene.dark(scene) && themePick !== 'dark') { scenePick = scene = 'plain'; keep('scene', 'plain'); } soften(() => { dress(); render(); }); }
  else if (b.dataset.map) { mapType = b.dataset.map; keep('map', mapType); soften(() => { dress(); render(); }); }
});
// dragging or rotating the map stops following (handled above): show it at once
map.on('dragstart', () => { render(); if (narrow() && (sheet.stop === 'mid' || sheet.stop === 'full')) sheet.to('peek'); }); // and give the map the room
map.on('rotatestart', e => { if (e.originalEvent) render(); });
// mouse drag-to-scroll for the stops slider (touch and trackpad scroll natively)
body.addEventListener('pointerdown', e => {
  const sl = e.pointerType === 'mouse' && !e.button && e.target.closest('.slider'); if (!sl) return;
  drag = { sl, x: e.clientX, l: sl.scrollLeft }; sl.style.scrollSnapType = 'none'; sl.style.cursor = 'grabbing'; sl.setPointerCapture(e.pointerId);
});
body.addEventListener('pointermove', e => { if (drag) drag.sl.scrollLeft = drag.l - (e.clientX - drag.x); });
const endDrag = () => { if (drag) { drag.sl.style.scrollSnapType = ''; drag.sl.style.cursor = ''; drag = null; } };
body.addEventListener('pointerup', endDrag); body.addEventListener('pointercancel', endDrag);
q.addEventListener('input', () => { S.q = q.value.trim(); if (S.q) seek = true; render(); });
body.addEventListener('scroll', () => panel.classList.toggle('scrolled', body.scrollTop > 4), { passive: true });
q.addEventListener('focus', () => { if (narrow() && !seek) openSearch(); });
// a phone moves the page to show a focused box above its keyboard, but ours goes up with the sheet: while it gets the focus
// it is somewhere above the screen, so there is nothing to make room for
{
  const box = q.closest('.search'); let from = 0, stand = null, wait = 0;
  const land = () => { clearTimeout(wait); stand?.remove(); stand = null; q.style.transform = ''; };
  box.addEventListener('touchstart', e => { from = e.touches[0].clientY; }, { passive: true });
  box.addEventListener('touchend', e => {
    if (!narrow() || seek || Math.abs(e.changedTouches[0].clientY - from) > 8) return;
    e.preventDefault();
    // until the sheet is up, a copy of the box stands in for it
    land();
    stand = q.cloneNode(); stand.removeAttribute('id'); stand.className = 'stand'; stand.inert = true;
    box.prepend(stand);
    q.style.transform = 'translateY(-2000px)'; q.focus({ preventScroll: true }); if (!seek) openSearch();
    wait = setTimeout(land, 520);
  });
  for (const e of ['blur', 'input']) q.addEventListener(e, land);
}
q.addEventListener('keydown', e => {
  if (e.key === 'Enter' && S.q) { body.querySelector('.results button,.found .go')?.click(); q.blur(); }
  if (e.key === 'Escape') { e.stopPropagation(); q.blur(); closeSearch(); }
});
// moving the map with the keyboard: it glides while a key is down, faster with Shift
const MOVES = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0], KeyQ: [0, 0, -1], KeyE: [0, 0, 1] };
const glide = { held: new Map(), v: [0, 0, 0], fast: false, on: false, last: 0 };
function glideOn(T) {
  const g = glide, dt = Math.min(0.1, Math.max(0, (T - g.last) / 1000)), want = [0, 0, 0];
  g.last = T;
  for (const [code, k] of g.held) if (T > k.up) g.held.delete(code); else MOVES[code].forEach((n, i) => { want[i] += n; });
  const len = Math.hypot(want[0], want[1]) || 1, by = g.fast ? 2.5 : 1, px = Math.min(innerWidth, innerHeight) * 0.8;
  [want[0] / len * px, want[1] / len * px, want[2] * 70].forEach((n, i) => { g.v[i] += (n * by - g.v[i]) * (1 - Math.exp(-dt / (n ? 0.12 : 0.2))); });
  const [x, y, turn] = g.v;
  if (!g.held.size && Math.hypot(x, y) < 4 && Math.abs(turn) < 1) { g.v = [0, 0, 0]; g.on = false; return; }
  if (Math.hypot(x, y) >= 1) map.panBy([x * dt, y * dt], { animate: false });
  if (Math.abs(turn) >= 0.5) hold(80), map.jumpTo({ bearing: map.getBearing() + turn * dt });
  requestAnimationFrame(glideOn);
}
function keyMove(code) {
  const g = glide;
  if (g.held.get(code)?.up === Infinity) return; // the key repeating
  if (S.follow && (MOVES[code][0] || MOVES[code][1])) { S.follow = false; render(); } // turning keeps the ride
  g.held.set(code, { at: performance.now(), up: Infinity });
  if (!g.on) { g.on = true; g.last = performance.now(); map.stop(); requestAnimationFrame(glideOn); }
}
addEventListener('keyup', e => {
  const k = glide.held.get(e.code);
  glide.fast = e.shiftKey;
  if (k) k.up = Math.max(performance.now(), k.at + 150); // a tap still moves a little
  if (e.key === 'Meta') glide.held.clear(); // a Mac says nothing when a letter is let go under Command
});
addEventListener('blur', () => { glide.held.clear(); glide.fast = false; });
addEventListener('keydown', e => {
  glide.fast = e.shiftKey;
  if ((e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'k') {
    e.preventDefault(); // browsers would go to their own search
    if (tour.on || e.repeat) return;
    if (searching() || document.activeElement === q) { q.blur(); closeSearch(); }
    return toggleOver('keys');
  }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const tag = document.activeElement?.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
  if (tour.on) { if (e.key === 'Escape') tour.stop(); return; }
  const k = e.key;
  if (k === '/') { e.preventDefault(); openSearch(); }
  else if (k === 'Escape') {
    if (!toast.hidden) toast.hidden = true;
    else if (over(S.view)) closeOver();
    else if (S.follow) stopRide();
    else if (S.view !== 'home') goBack();
  }
  else if (k === 'n' || k === 'N') document.getElementById('near').click();
  else if (k === 'f' || k === 'F') { if (S.train) toggleFollow(); }
  else if (MOVES[e.code]) { e.preventDefault(); keyMove(e.code); }
  else if (k === '+' || k === '=') { hold(350); map.zoomIn(); }
  else if (k === '-' || k === '_') { hold(350); map.zoomOut(); }
  else if (k === '?') toggleOver('keys');
});

// a short message over the map, with what to do next
function say(msg) {
  toast.innerHTML = `<p>${esc(tr[msg])}</p>${msg === 'noGeo' || msg === 'geoFar' ? '' : `<button class="btn" data-do="retry">${tr.retry}</button>`}<button class="btn" data-do="search">${tr.searchStations}</button><button class="shut" data-do="close" aria-label="${tr.close}">${ICON.x}</button>`;
  toast.hidden = false;
}
toast.addEventListener('click', e => {
  const what = e.target.closest('[data-do]')?.dataset.do; if (!what) return;
  toast.hidden = true;
  if (what === 'retry') document.getElementById('near').click();
  if (what === 'search') openSearch();
});
const nearBtn = document.getElementById('near'), nearestTo = u => M.stations.reduce((a, s) => distM(u, [s.lon, s.lat]) < distM(u, [a.lon, a.lat]) ? s : a);
// the camera to where you are, close enough to see the street, or as far as it takes to see all of the circle when the browser isn't sure
function goHere({ at, acc }) {
  if (!map.getMaxBounds().contains(at)) return say('geoFar');
  moved = true;
  if (S.follow) { S.follow = false; render(); }
  if (narrow() && sheet.visible > innerHeight * 0.6) sheet.to('peek');
  const pad = pad4(), free = Math.min(innerWidth - pad.left - pad.right, innerHeight - pad.top - pad.bottom) * 0.42;
  approach({ lon: at[0], lat: at[1] }, Math.max(HERE, Math.min(18, Math.log2(free * MPP / Math.max(acc, 1))))); // never so far that the dot fades
}
nearBtn.addEventListener('click', () => {
  toast.hidden = true;
  if (!navigator.geolocation) return say('noGeo');
  const pick = nearPick, fail = e => { nearBtn.classList.remove('busy'); if (pick === nearPick) say(e.code === 1 ? 'geoFail' : 'geoMiss'); };
  nearBtn.classList.add('busy');
  if (pick === 'me') return me.find().then(spot => { nearBtn.classList.remove('busy'); if (pick !== nearPick) return; S.userPos = spot.at; S.near = nearestTo(spot.at).id; goHere(spot); }, fail);
  navigator.geolocation.getCurrentPosition(pos => {
    nearBtn.classList.remove('busy');
    const u = [pos.coords.longitude, pos.coords.latitude];
    S.userPos = u;
    S.near = nearestTo(u).id;
    openStation(S.near, true);
  }, fail, { enableHighAccuracy: true, timeout: 10000 });
});
document.getElementById('sclose').addEventListener('click', closeSearch);
compass.addEventListener('click', () => map.easeTo(mo({ bearing: 0, duration: 600 })));
for (const id of ['setBtn', 'gear']) document.getElementById(id).addEventListener('click', () => toggleOver('settings'));
alertBtn.addEventListener('click', () => toggleOver('alerts'));
for (const el of [statusEl, document.getElementById('credit'), document.getElementById('name')]) el.addEventListener('click', () => toggleOver('about'));

// Lisbon time
function tick() {
  document.getElementById('clock').textContent = hhmm(now().sec - 30);
  document.getElementById('date').textContent = new Intl.DateTimeFormat(tr.dateLocale, { timeZone: 'Europe/Lisbon', weekday: 'short', day: 'numeric', month: 'short' }).format().replace(/\./g, '');
}
tick(); setInterval(tick, 5000);

// switch in place: view, train, camera and follow stay; whatever was cached is redrawn
function setLang(l) {
  if (l === lang) return;
  lang = l; tr = TXT[l];
  try { localStorage.setItem('lang', l); } catch {}
  applyStatic(); mapLang(); tick(); paintMusic(); hype?.paint(); me.paint(tr.here);
  for (const B of badges.values()) B.el.remove();
  badges.clear(); lastLab = 0;
  lastHtml = '';
  if (body.dataset.vk.startsWith('line:')) { const y = body.scrollTop; renderLine(true); body.scrollTop = y; } // built once, so build it again
  render();
  map.triggerRepaint();
}

// ---------- music and Explore ----------
let tune = null; // the one picked by hand; until then each scene brings its own
const OWN = { plain: 'calm', dusk: 'guitar', night: 'calm', snow: 'jolly', rain: 'calm' };
const tuneEl = document.getElementById('tune'), tourEl = document.getElementById('tour'), hypeEl = document.getElementById('hype');
tuneEl.hidden = !CONFIG.music; hypeEl.hidden = !CONFIG.hype;
document.documentElement.classList.toggle('with-music', CONFIG.music); document.documentElement.classList.toggle('with-hype', CONFIG.hype);
function paintMusic() {
  const [btn, menu] = tuneEl.children, k = Music.on, [sound, full, exit] = tourEl.querySelector('.tools').children;
  btn.innerHTML = k ? BARS : ICON.note; btn.title = tr.playing(tr.tunes[k || 'off']); btn.setAttribute('aria-label', btn.title);
  menu.setAttribute('aria-label', tr.musicHead);
  patchHtml(menu, ['off', ...Music.ALL].map(t => `<button data-tune="${t}" aria-pressed="${t === (k || 'off')}">${t === 'off' ? ICON.mute : ICON[t]}<span class="grow"><b>${tr.tunes[t]}</b>${tr.tuneSub[t] ? `<small>${tr.tuneSub[t]}</small>` : ''}</span>${t === k ? BARS : t === (k || 'off') ? ICON.tick : ''}</button>`).join(''));
  sound.innerHTML = k ? ICON.sound : ICON.mute; sound.setAttribute('aria-label', k ? tr.soundOff : tr.soundOn); sound.setAttribute('aria-pressed', !!k);
  sound.hidden = !CONFIG.music;
  full.innerHTML = ICON.fit; full.setAttribute('aria-label', tr.full); full.hidden = !document.fullscreenEnabled; exit.textContent = tr.exit;
  tuneEl.classList.toggle('on', !!k);
}
const toggleMusic = () => Music.on ? Music.stop() : Music.play(tune || OWN[scene]);
Music.onchange(() => { paintMusic(); if (S.view === 'settings') render(); });
const pickTune = k => { if (k === 'off') Music.stop(); else Music.play(tune = k); };
const openTunes = open => { tuneEl.classList.toggle('open', open); tuneEl.firstElementChild.setAttribute('aria-expanded', open); };
openTunes(false);
tuneEl.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.tune) pickTune(b.dataset.tune); else openTunes(!tuneEl.classList.contains('open')); // stays open, to try them out
});
document.addEventListener('pointerdown', e => { if (!tuneEl.contains(e.target)) openTunes(false); }, true);
tuneEl.addEventListener('focusout', e => { if (e.relatedTarget && !tuneEl.contains(e.relatedTarget)) openTunes(false); });
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape' || !tuneEl.classList.contains('open')) return;
  e.stopPropagation(); openTunes(false); tuneEl.firstElementChild.focus();
}, true);
document.addEventListener('visibilitychange', () => Music.hush(document.hidden));

let wasPlaying = false, names = [];
const tour = Tour.create({
  map, el: tourEl, trains: () => shown, pose: trainPose, stations: M.stations, calm: () => RM.matches,
  ofTrain: t => badge(t.p.line) + `<span>${esc(tr.to(t.p.head))}</span>`,
  ofStation: s => s.lines.map(badge).join('') + `<span>${esc(s.name)}</span>`,
  ofCity: () => `<span>${esc(tr.city)}${shown.length ? ' · ' + esc(tr.running(shown.length)) : ''}</span>`,
  start() {
    if (over(S.view)) closeOver();
    S.follow = false; render(); if (narrow()) sheet.to('peek');
    document.body.classList.add('touring'); solid(); around.hush(true);
    for (const e of [panel, document.getElementById('bar'), tuneEl, hypeEl, mapEl]) e.inert = true;
    // the city without its names, as from a window
    names = map.getStyle().layers.filter(l => l.type === 'symbol' && l.layout?.visibility !== 'none').map(l => l.id);
    for (const id of names) map.setLayoutProperty(id, 'visibility', 'none');
    wasPlaying = !!Music.on;
    if (CONFIG.music && !wasPlaying && kept('sound', ['on', 'off']) === 'on') toggleMusic();
    paintMusic(); tourEl.querySelector('.exit').focus({ preventScroll: true });
  },
  end() {
    document.body.classList.remove('touring'); solid(); around.hush(false);
    for (const e of [panel, document.getElementById('bar'), tuneEl, hypeEl, mapEl]) e.inert = false;
    for (const id of names) map.setLayoutProperty(id, 'visibility', 'visible');
    if (!wasPlaying) Music.stop();
    render();
  }
});
tourEl.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.classList.contains('exit')) tour.stop();
  else if (b.classList.contains('full')) document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {});
  else { toggleMusic(); keep('sound', Music.on ? 'on' : 'off'); }
});
// Carris, Carris Metropolitana and Gira (around.js)
const around = Around.create({ giraLive: CONFIG.gira,
  map, el: mapEl, body, panel, render, esc, now, ymd, hhmm, narrow, t: () => tr.around, icons: { chev, out: ICON.out }, metres: distM,
  mins: s => wait(minsTxt(s)), minutes: minsTxt, calm: () => RM.matches, texts: () => tr, stations: M.stations, badge, lit, ground, lift: spans.lift, rails: { lines: LINE_IDS.map(l => G[l].xs), half: bedHalf },
  openRide: (key, follow = false) => openTrain(key, follow), openDock, openNet, openRoute, goTo: goToStop, fit: pts => fitTo(pts),
  // the layer of what is open was switched off
  drop() { if (S.follow && isBus(S.train)) overview(S.train); if (S.view === 'dock' || S.under === 'dock' || isBus(S.train)) S.prev = null; if (!isBus(S.train) && S.train) return; S.train = null; S.follow = false; if (over(S.view)) { if (S.under === 'train' || S.under === 'dock') S.under = 'home'; } else if (S.view === 'train' || S.view === 'dock') S.view = 'home'; }
});
paintMusic();
connect();
if (CONFIG.push) Install.start(() => { if (S.view === 'push') render(); });
if (CONFIG.push) Notify.start(() => { if (S.view === 'push' || S.view === 'home' || S.view === 'dock') render(); }, ({ trips, rides, checks }) => ({ lang, checks: checks.map(t => ({ ...t, name: around.dockList().find(s => s[0] === t.station)?.[1] })), rides: rides.filter(t => ST[t.from]).map(t => ({ ...t, name: ST[t.from].name })), trips: trips.filter(t => ST[t.from] && ST[t.to]).map(t => ({ ...t, name: tripName(t) })) }), hash => { location.hash = hash; });
if (!history.state) history.replaceState({ d: 0 }, '');
restore();
boot('first view');
// ---------- what's new (news.js) ----------
// its buttons show the thing itself: what is nearest to the middle of the map, or the switches when it is off
const ways = () => { setTab = 'ways'; openOver('settings'); };
const news = News.create({
  t: () => tr.news, lang: () => lang, esc, icons: ICON, calm: () => RM.matches, dark: () => theme() === 'dark', has: k => k !== 'push' || CONFIG.push,
  act: {
    bus: () => around.show('bus') || ways(), gira: () => around.show('gira') || ways(), map: () => tour.start(), push: () => openOver('push'),
    metro() {
      if (off.has('metro')) return ways();
      const c = map.getCenter(), d = t => distM([c.lng, c.lat], trainPose(t).center), t = live.filter(t => !t.gone && lineOn(t.p.line)).reduce((a, b) => a && d(a) <= d(b) ? a : b, null);
      if (t) openTrain(t.key, true); else goLines();
    }
  }
});
const hype = CONFIG.hype && Hype.create({ el: hypeEl, t: () => tr.hype, lang: () => lang, esc, icons: ICON, calm: () => RM.matches });
// it opens by itself once for each version, and only for who has been here before: to anyone else all of it is new.
// Not over a link to something, nor once they have started to do something
if (News.seen() !== News.V) {
  if (!last) News.mark();
  else if (!/[#&]s=/.test(location.hash)) Promise.race([new Promise(r => map.once('load', r)), new Promise(r => setTimeout(r, 4000))]).then(() => setTimeout(() => { if (!moved && S.view === 'home' && !searching() && !tour.on && !document.hidden) news.open(); }, 700));
}
// public holidays run on the weekend timetable: the ones in data.js, and the ones our server finds
fetch('/api/holidays', { signal: AbortSignal.timeout?.(8000) }).then(r => r.ok ? r.json() : null).then(d => { M.holidays = [...new Set([...M.holidays, ...(d?.holidays ?? [])])]; }).catch(() => {});
})();
