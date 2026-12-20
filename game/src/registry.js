// registry.js — base registries for Tailwind Ledger (ledger.js adds
// the 144/24/48/96/40/60 escalation):
// 8 biomes, 12 aircraft, 6 sortie types, 36 missions in 6 chapters,
// 9 weather systems and 14 instruments. Screens and the title read their
// counts from this file, so what the game advertises is what it contains.

export const BIOMES = [
  { id:'valley',  name:'Emerald Valley',  sky:['#7ec8f7','#dff3ff'], sun:'#fff3b0', fog:'#cfe9f7',
    low:'#3f9e4d', mid:'#67b84f', high:'#9aa06b', peak:'#e8e4d8', water:'#2e7fc2', field:['#57a83e','#7cc24e','#c9b458','#4c9440'],
    amp:92, rough:0.55, waterLevel:3, tree:'#1e6b34', treeRate:0.30, night:0 },
  { id:'canyon',  name:'Ember Canyon',    sky:['#ffb26b','#ffe3c2'], sun:'#fff0c0', fog:'#f2cf9f',
    low:'#b45a2e', mid:'#c97a3a', high:'#a34a28', peak:'#e0a468', water:'#3a7ca5', field:['#c97a3a','#b45a2e','#d99a55','#9c4a26'],
    amp:150, rough:0.9, waterLevel:2, tree:'#5d7a2e', treeRate:0.05, night:0 },
  { id:'snow',    name:'Snowpeak Range',  sky:['#a8d4f0','#eef7ff'], sun:'#ffffff', fog:'#e6f0f8',
    low:'#7d94a8', mid:'#aebfd0', high:'#e8f0f6', peak:'#ffffff', water:'#5b93b8', field:['#cfe0ec','#b8ccdc','#e8f2f8','#9db4c8'],
    amp:210, rough:1.0, waterLevel:4, tree:'#2e4a3e', treeRate:0.16, night:0 },
  { id:'islands', name:'Coral Islands',   sky:['#5fc7e8','#d8f6ff'], sun:'#fff6c8', fog:'#c8ecf4',
    low:'#e6d29a', mid:'#5fae5a', high:'#3e8a4e', peak:'#8a9a7a', water:'#1593b8', field:['#6ab85e','#e6d29a','#4c9a52','#8fd0c8'],
    amp:70, rough:0.6, waterLevel:26, tree:'#1e7a44', treeRate:0.34, night:0 },
  { id:'volcano', name:'Ashfall Volcano', sky:['#5a4a5e','#c98a6b'], sun:'#ffb27a', fog:'#8a6a5e',
    low:'#3a3236', mid:'#5a4238', high:'#7a4a34', peak:'#2a2428', water:'#e85a1e', field:['#4a3a36','#5f463a','#6e4a34','#332a2e'],
    amp:190, rough:1.05, waterLevel:3, tree:'#22201e', treeRate:0.04, night:0.35 },
  { id:'forest',  name:'Mistwood Lakes',  sky:['#8fc7b8','#e2f4ea'], sun:'#fff8d8', fog:'#cfe6da',
    low:'#2e6b3e', mid:'#3f8a4a', high:'#5f7a52', peak:'#a8b09a', water:'#2e7a8a', field:['#35794a','#2a6338','#4c9a58','#6aa84e'],
    amp:85, rough:0.7, waterLevel:16, tree:'#174a28', treeRate:0.55, night:0 },
  { id:'city',    name:'Neon Night City', sky:['#0c1430','#2a3a6e'], sun:'#e8ecff', fog:'#1c2a52',
    low:'#1c2438', mid:'#26304c', high:'#323e5e', peak:'#46547a', water:'#14365e', field:['#222c46','#1a2238','#2c3856','#18203a'],
    amp:34, rough:0.35, waterLevel:2, tree:'#0e2a1e', treeRate:0.03, night:1 },
  { id:'storm',   name:'Storm Highlands', sky:['#3c4c62','#7a8ca2'], sun:'#d8e2ec', fog:'#5c6e84',
    low:'#3e5a44', mid:'#52704e', high:'#6e7a62', peak:'#98a2a8', water:'#2e4c66', field:['#46624c','#3a5442','#58744e','#2e4638'],
    amp:165, rough:0.95, waterLevel:10, tree:'#1c3626', treeRate:0.22, night:0.45 },
];

export const AIRCRAFT = [
  { id:'sparrow', name:'Sparrow STOL',   role:'Trainer',      top:118, agility:1.15, climb:1.0,  fuel:100, stall:38, body:'#e8452c', wing:'#f4f6f8', trim:'#22304a', prop:2 },
  { id:'kestrel', name:'Kestrel Racer',  role:'Ring racer',   top:172, agility:1.45, climb:1.25, fuel:78,  stall:52, body:'#f2b21c', wing:'#22304a', trim:'#e8452c', prop:3 },
  { id:'albatross',name:'Albatross Mail',role:'Cargo hauler', top:132, agility:0.85, climb:0.9,  fuel:150, stall:42, body:'#2e7fc2', wing:'#eaf2f8', trim:'#f2b21c', prop:3 },
  { id:'moth',    name:'Moth Nightowl',  role:'Night courier',top:124, agility:1.05, climb:1.05, fuel:118, stall:40, body:'#3a3f6e', wing:'#c8cdea', trim:'#ffd84d', prop:2 },
  { id:'viper',   name:'Viper Canyon',   role:'Canyon dart',  top:188, agility:1.6,  climb:1.4,  fuel:70,  stall:58, body:'#1fae6b', wing:'#10281c', trim:'#eafaf2', prop:3 },
  { id:'pelican', name:'Pelican Seaplane',role:'Island hopper',top:126, agility:0.9,  climb:0.95, fuel:140, stall:40, body:'#f4f6f8', wing:'#1593b8', trim:'#e85a7a', prop:2 },
  { id:'falcon',  name:'Falcon Rescue',  role:'Rescue',       top:158, agility:1.3,  climb:1.3,  fuel:110, stall:46, body:'#f4f6f8', wing:'#e8452c', trim:'#22304a', prop:3 },
  { id:'bison',   name:'Bison Freighter',role:'Heavy lift',   top:138, agility:0.72, climb:0.8,  fuel:190, stall:48, body:'#7a5a34', wing:'#e8dcc4', trim:'#3a2c1c', prop:4 },
  { id:'swift',   name:'Swift Glider',   role:'Silent glider',top:104, agility:1.25, climb:0.65, fuel:46,  stall:30, body:'#eaf6ff', wing:'#7ec8f7', trim:'#2e5a8a', prop:2 },
  { id:'ember',   name:'Ember Surveyor', role:'Volcano scout',top:146, agility:1.1,  climb:1.2,  fuel:122, stall:44, body:'#c94a1e', wing:'#2a2428', trim:'#ffd84d', prop:3 },
  { id:'heron',   name:'Heron Medivac',  role:'Medivac',      top:150, agility:1.18, climb:1.22, fuel:128, stall:44, body:'#ffffff', wing:'#1fae6b', trim:'#e8452c', prop:3 },
  { id:'comet',   name:'Comet Prototype',role:'Prototype',    top:214, agility:1.75, climb:1.65, fuel:88,  stall:64, body:'#6e3af2', wing:'#ffd84d', trim:'#14082e', prop:4 },
];

export const SORTIES = [
  { id:'rings',   name:'Ring Run',    verb:'Thread every glowing ring in order', icon:'◎' },
  { id:'cargo',   name:'Cargo Drop',  verb:'Drop crates onto the target pads',    icon:'▣' },
  { id:'canyon',  name:'Canyon Dash', verb:'Race the gates before the clock dies',icon:'≋' },
  { id:'landing', name:'Strip Landing',verb:'Put her down gently on the strip',   icon:'▬' },
  { id:'rescue',  name:'Rescue Sweep',verb:'Find the flares and circle them low', icon:'✚' },
  { id:'photo',   name:'Photo Survey',verb:'Frame each landmark in the reticle',  icon:'▦' },
];

export const WEATHERS = [
  { id:'clear',  name:'Clear dawn',   wind:2,  gust:0.2, rain:0,   fog:0.10, light:1.0 },
  { id:'breeze', name:'Sea breeze',   wind:7,  gust:0.5, rain:0,   fog:0.14, light:1.0 },
  { id:'gale',   name:'Crosswind gale',wind:16, gust:1.0, rain:0.1, fog:0.22, light:0.9 },
  { id:'rain',   name:'Rain squall',  wind:11, gust:0.8, rain:0.7, fog:0.38, light:0.75 },
  { id:'storm',  name:'Thunderstorm', wind:22, gust:1.6, rain:1,   fog:0.5,  light:0.6 },
  { id:'snow',   name:'Snowfall',     wind:9,  gust:0.6, rain:0.55,fog:0.45, light:0.85 },
  { id:'dusk',   name:'Golden dusk',  wind:4,  gust:0.3, rain:0,   fog:0.16, light:0.82 },
  { id:'night',  name:'Starry night', wind:3,  gust:0.25,rain:0,   fog:0.12, light:0.55 },
  { id:'ash',    name:'Ashfall',      wind:13, gust:0.9, rain:0.45,fog:0.55, light:0.62 },
];

export const INSTRUMENTS = ['Airspeed','Altimeter','Artificial horizon','Heading gyro','Vertical speed',
  'Fuel','Oil pressure','Turn coordinator','Compass ribbon','Minimap','Objective marker',
  'Wind sock readout','Stall horn','Gear & flap lights'];

export const CHAPTERS = ['First Wings','Mail Routes','High Country','Wild Weather','Night Freight','The Long Haul'];

// 36 missions: 6 chapters x 6 sorties, each pinned to a biome, weather,
// aircraft and a target count. Written out as data, validated at boot.
const M = (name, sortie, biome, weather, plane, targets, par, brief) =>
  ({ name, sortie, biome, weather, plane, targets, par, brief });
export const MISSIONS = [
  M('Valley Warm-Up','rings','valley','clear','sparrow',6,120,'Six gentle rings over the river bends.'),
  M('First Post','cargo','valley','breeze','albatross',3,150,'Drop the morning mail on three farm pads.'),
  M('River Slalom','canyon','valley','clear','kestrel',8,105,'Gates along the river, clock is king.'),
  M('Home Strip','landing','valley','clear','sparrow',1,140,'One clean landing on the home strip.'),
  M('Lost Hiker','rescue','forest','breeze','falcon',2,170,'Two flares in the Mistwood. Circle low.'),
  M('Postcard Run','photo','islands','clear','pelican',4,160,'Frame four coral landmarks.'),
  M('Canyon Post','cargo','canyon','breeze','albatross',4,165,'Crates into the gorge settlements.'),
  M('Ember Gates','rings','canyon','dusk','viper',9,110,'Nine rings through the ember gorge.'),
  M('Gorge Sprint','canyon','canyon','gale','kestrel',10,95,'Ten gates, crosswind, no mercy.'),
  M('Island Hops','landing','islands','breeze','pelican',2,190,'Two island strips, one seaplane.'),
  M('Reef Rescue','rescue','islands','rain','falcon',3,200,'Three flares on the reef in rain.'),
  M('Lake Survey','photo','forest','clear','swift',5,175,'Five lake landmarks, silent wings.'),
  M('Snowline Rings','rings','snow','snow','kestrel',9,130,'Rings along the snowline in falling snow.'),
  M('Peak Freight','cargo','snow','gale','bison',4,210,'Heavy crates to the high refuges.'),
  M('Glacier Dash','canyon','snow','clear','viper',11,100,'Eleven gates down the glacier tongue.'),
  M('Refuge Strip','landing','snow','snow','heron',1,180,'A short icy strip. Gentle hands.'),
  M('Avalanche Watch','rescue','snow','breeze','falcon',3,205,'Find three buried-party flares.'),
  M('Summit Frames','photo','snow','dusk','ember',5,185,'Five summits in golden light.'),
  M('Storm Rings','rings','storm','storm','viper',10,125,'Ten rings inside the thunderstorm.'),
  M('Squall Drops','cargo','storm','rain','bison',5,220,'Five pads, sideways rain.'),
  M('Highland Race','canyon','storm','gale','comet',12,90,'Twelve gates on the storm ridge.'),
  M('Wet Strip','landing','forest','rain','heron',1,175,'Rain-slick strip between the pines.'),
  M('Flood Rescue','rescue','valley','rain','heron',4,215,'Four rooftop flares in the flood.'),
  M('Ash Survey','photo','volcano','ash','ember',5,195,'Frame the crater through ashfall.'),
  M('Neon Rings','rings','city','night','moth',10,120,'Ten rings over the neon grid.'),
  M('Midnight Mail','cargo','city','night','moth',5,205,'Five rooftop pads after midnight.'),
  M('City Canyon','canyon','city','night','comet',12,95,'Twelve gates between the towers.'),
  M('Rooftop Strip','landing','city','night','moth',1,170,'One lit rooftop strip. No second try.'),
  M('Harbour Rescue','rescue','city','rain','falcon',4,220,'Four harbour flares in night rain.'),
  M('Volcano Night','photo','volcano','ash','ember',6,210,'Six lava landmarks by night.'),
  M('The Grand Tour','rings','islands','dusk','comet',14,150,'Fourteen rings, every island, dusk.'),
  M('Continental Post','cargo','valley','gale','bison',6,260,'Six towns, one heavy freighter.'),
  M('Ultimate Gorge','canyon','canyon','storm','comet',14,110,'Fourteen storm gates in the gorge.'),
  M('Three Strips','landing','storm','gale','heron',3,280,'Three strips, highland gale.'),
  M('Every Flare','rescue','storm','storm','falcon',5,300,'Five flares, full thunderstorm.'),
  M('Wingline Legend','photo','city','night','comet',7,240,'Seven night landmarks. Become legend.'),
].map((m, i) => ({ ...m, id: i, chapter: CHAPTERS[Math.floor(i / 6)], seed: 1000 + i * 137 }));

export const COUNTS = {
  missions: MISSIONS.length, biomes: BIOMES.length, aircraft: AIRCRAFT.length,
  sorties: SORTIES.length, weathers: WEATHERS.length, instruments: INSTRUMENTS.length,
  chapters: CHAPTERS.length,
  targets: MISSIONS.reduce((a, m) => a + m.targets, 0),
};

export const biomeById = id => BIOMES.find(b => b.id === id);
export const planeById = id => AIRCRAFT.find(a => a.id === id);
export const sortieById = id => SORTIES.find(s => s.id === id);
export const weatherById = id => WEATHERS.find(w => w.id === id);
