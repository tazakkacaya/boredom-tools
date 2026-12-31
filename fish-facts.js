// Every animal in the aquarium. All of them live in fresh water.
// price and day are for the game: day is how many bubbles one grown, happy animal makes in a day. group: how many of a kind together make them happy (1 means it wants to be the only one).
// room: litres one adult needs, a game value built from adult size and body shape. Shrimp count for little, tall heavy fish for a lot.
// level: when the shop sells it. minTank: litres of the smallest tank it may live in (60 when left out). life: years it can reach, in real time.
// loves: plants and decor it really uses, where it shows a special gesture. zone: where it likes to swim.
// Lifespans: petco.com, aquariumscience.org, webmd.com, seriouslyfish.com and others, December 2026. Sources often differ, so treat them as a guide.
// others: how it behaves toward the rest. Nudging: Riley et al. 2019, doi.org/10.1098/rsos.190587. Fin nipping: webmd.com and petco.com on tetras. Angelfish, betta: aquifarm.com, a-z-animals.com.
// The facts were checked in December 2026 against the page named above each family or animal.
export const FAMILIES = { guppy: 'Guppies', molly: 'Mollies and platies', tetra: 'Tetras', rasbora: 'Rasboras', danio: 'Danios', cory: 'Corydoras', loach: 'Loaches', pleco: 'Plecos', shrimp: 'Shrimp', gourami: 'Bettas and gouramis', cichlid: 'Cichlids', goldfish: 'Goldfish' };
export const FISH = {
  // en.wikipedia.org/wiki/Guppy
  guppy: { name: 'Fancy guppy', family: 'guppy', price: 8, day: 22, group: 3, room: 3, loves: ['salvinia', 'cabomba'], life: [2, 3], level: 1, species: 'Poecilia reticulata', from: 'Venezuela, Guyana, Brazil, Trinidad and Tobago', size: 'Males 1.5 to 4 cm, females 3 to 7 cm', nature: 'Peaceful and busy. Guppies shoal, so they should not live alone.', others: "Its long tail looks like a rival to a betta, which may flare at it.", fact: 'A female can store sperm for up to eight months, so a male can become a father after he has died.' },
  cobra: { name: 'Cobra guppy', family: 'guppy', price: 45, day: 34, group: 3, room: 3, loves: ['salvinia', 'cabomba'], life: [2, 3], level: 9, species: 'Poecilia reticulata, a variety', from: 'Bred by people. Wild guppies come from northern South America', size: 'Males 1.5 to 4 cm, females 3 to 7 cm', nature: 'Peaceful, and happiest in a small group.', others: "Its long tail looks like a rival to a betta, which may flare at it.", fact: 'The pattern that looks like snakeskin comes from choosing which guppies to breed.' },
  // en.wikipedia.org/wiki/Guppy. The name of the variety is from the trade.
  koi: { name: 'Koi guppy', family: 'guppy', price: 70, day: 39, group: 3, room: 3, loves: ['salvinia', 'cabomba'], life: [2, 3], level: 11, species: 'Poecilia reticulata, a variety', from: 'Bred by people. Wild guppies come from northern South America', size: 'Males 1.5 to 4 cm, females 3 to 7 cm', nature: 'Peaceful, though males sometimes nip each other.', others: 'Its long tail looks like a rival to a betta, which may flare at it.', fact: 'It is named after koi carp, for its red head and tail on a pale body.' },
  // en.wikipedia.org/wiki/Poecilia_wingei, seriouslyfish.com/species/poecilia-wingei
  endler: { name: 'Endler', family: 'guppy', price: 10, day: 20, group: 3, room: 2, loves: ['duck', 'moss'], life: [2, 3], level: 3, species: 'Poecilia wingei', from: 'Paria Peninsula, Venezuela', size: 'Males about 2.5 cm, females larger', nature: 'Peaceful and always moving. Males are colorful, females plain silver to gold.', others: "Follows other guppies around and shows off to them.", fact: 'It is endangered in the wild. One threat is mixing with guppies that people released.' },
  // en.wikipedia.org/wiki/Neon_tetra
  neon: { name: 'Neon tetra', family: 'tetra', price: 8, day: 22, group: 6, room: 3, loves: ['fern', 'crypt'], life: [5, 8], level: 1, species: 'Paracheirodon innesi', from: 'Amazon basin in Colombia, Peru and Brazil', size: 'About 4 cm', nature: 'Needs a group of at least six, and is more active with eight or more.', others: "A grown angelfish could eat one, so it keeps its distance.", fact: 'Its blue and red fade to grey or black while it rests at night, and come back in the morning.' },
  // en.wikipedia.org/wiki/Cardinal_tetra
  cardinal: { name: 'Cardinal tetra', family: 'tetra', price: 70, day: 39, group: 6, room: 3, loves: ['crypt', 'wood'], life: [4, 5], level: 11, species: 'Paracheirodon axelrodi', from: 'Upper Orinoco and Negro rivers', size: 'About 3 cm', nature: 'Travels in company. Wild fish swim upstream in large numbers to spawn.', others: "A grown angelfish could eat one, so it keeps its distance.", fact: 'The blue stripe is made by tiny crystals under the skin, so it shifts as you look from another side. It has more red than a neon tetra.' },
  // en.wikipedia.org/wiki/Ember_tetra
  ember: { name: 'Ember tetra', family: 'tetra', price: 15, day: 22, group: 6, room: 2, loves: ['moss', 'frogbit'], life: [2, 5], level: 5, species: 'Hyphessobrycon amandae', from: 'Araguaia River basin, Brazil', size: '2 to 3 cm', nature: 'Schools with its own kind and with other small tetras. Much larger fish stress it.', others: "A grown angelfish could eat one, so it keeps its distance.", fact: 'It is named after Amanda Bleher, the mother of the fish explorer Heiko Bleher.' },
  // en.wikipedia.org/wiki/Rummy-nose_tetra
  rummy: { name: 'Rummy-nose tetra', family: 'tetra', price: 120, day: 50, group: 6, room: 4, loves: ['spider', 'wood'], life: [5, 8], level: 13, species: 'Petitella rhodostoma', from: 'Lower Amazon in Para state, Brazil', size: 'Up to 5 cm', nature: 'Swims in a very tight school. Keep at least six.', others: "Its school is one of the tightest, and closes up when a large fish passes.", fact: 'Its red nose turns pale when the water is bad, so it warns its keeper. The red returns in clean water.' },
  // en.wikipedia.org/wiki/Black_tetra
  // practicalfishkeeping.co.uk emperor tetras, seriouslyfish.com/species/nematobrycon-palmeri, fishkeeper.co.uk emperor-tetra; lifespan aqua-fish.net
  emperor: { name: 'Emperor tetra', family: 'tetra', price: 190, day: 56, group: 6, room: 4, loves: ['val', 'fern'], life: [4, 6], level: 15, species: 'Nematobrycon palmeri', from: 'Atrato and San Juan rivers in western Colombia', size: 'Up to 5 cm', nature: 'Calm and elegant, and best in a shoal among plants.', others: 'A quiet neighbor for other small fish.', fact: 'The male has a three-pronged tail and blue eyes. The eyes of the female are green.' },
  // en.wikipedia.org/wiki/Bronze_corydoras
  bronze: { name: 'Bronze cory', family: 'cory', price: 35, day: 41, group: 5, room: 6, loves: ['crypt', 'log'], life: [5, 10], level: 6, species: 'Osteogaster aenea, long known as Corydoras aeneus', from: 'South America east of the Andes, from Colombia and Trinidad to the Rio de la Plata', size: '6.5 to 7 cm', nature: 'Very sociable. Wild groups have 20 to 30 fish. Keep five or more.', others: "Corydoras nudge each other to stay together, and rest and search for food side by side.", fact: 'It swims up to gulp air and takes in the oxygen through its gut.' },
  // en.wikipedia.org/wiki/Panda_corydoras
  panda: { name: 'Panda cory', family: 'cory', price: 170, day: 59, group: 8, room: 5, loves: ['manzanita', 'wood'], life: [5, 10], level: 14, species: 'Hoplisoma panda, long known as Corydoras panda', from: 'Peru and Ecuador, mostly around Huanuco', size: 'About 5.5 cm', nature: 'Loves company. Keep at least eight together.', others: "Corydoras nudge each other to stay together, and rest and search for food side by side.", fact: 'The black patches around its eyes gave it the name of the giant panda.' },
  // en.wikipedia.org/wiki/Corydoras_pygmaeus
  pygmy: { name: 'Pygmy cory', family: 'cory', price: 25, day: 25, group: 4, room: 2, loves: ['spider', 'moss'], life: [3, 5], level: 7, species: 'Corydoras pygmaeus, also placed in Gastrodermus', from: 'Madeira River basin in Brazil, and rivers in Peru and Ecuador', size: '1.9 to 2.5 cm', nature: 'Peaceful and schooling. It also swims in open water, not only on the bottom. Ten or more is ideal.', others: "Swims with its own kind in open water, unlike the other corydoras.", fact: 'For decades many were sold under the name of another tiny cory, Corydoras hastatus.' },
  // en.wikipedia.org/wiki/Corydoras_sterbai
  sterbai: { name: 'Sterbai cory', family: 'cory', price: 290, day: 73, group: 5, room: 6, loves: ['arch', 'sword'], life: [5, 10], level: 16, species: 'Hoplisoma sterbai, long known as Corydoras sterbai', from: 'Guapore River, on the border of Brazil and Bolivia', size: '5 to 6.6 cm', nature: 'A shoaling catfish, best in groups of five or more.', others: "Corydoras nudge each other to stay together, and rest and search for food side by side.", fact: 'When badly stressed it can release a toxin, so it is not shipped together with other fish.' },
  // en.wikipedia.org/wiki/Peppered_corydoras
  // seriouslyfish.com/species/corydoras-julii, planetcatfish.com/hoplisoma_julii, fishkeeper.co.uk julii-cory
  julii: { name: 'Julii cory', family: 'cory', price: 320, day: 71, group: 6, room: 5, loves: ['wood', 'crypt'], life: [5, 8], level: 17, species: 'Hoplisoma julii, long known as Corydoras julii', from: 'Coastal rivers south of the Amazon delta in northeastern Brazil', size: 'About 5.5 cm', nature: 'A peaceful shoaling catfish that searches the sand.', others: 'Rests side by side with other corydoras.', fact: 'Most fish sold under this name are really the three-line cory from the upper Amazon.' },
  // en.wikipedia.org/wiki/Neocaridina_davidi
  cherry: { name: 'Cherry shrimp', family: 'shrimp', price: 5, day: 12, group: 5, room: 1, loves: ['moss', 'leaf'], life: [1, 2], level: 1, species: 'Neocaridina davidi', from: 'Taiwan, eastern China, Korea and Vietnam', size: '3 to 4 cm', nature: 'Timid and never aggressive. It spends most of its time looking for food.', others: "Hides when a betta, angelfish or discus comes close, and comes out again to graze.", fact: 'It eats its own old shell after it molts.' },
  blue: { name: 'Blue dream shrimp', family: 'shrimp', price: 95, day: 28, group: 5, room: 1, loves: ['moss', 'leaf'], life: [1, 2], level: 15, species: 'Neocaridina davidi, a variety', from: 'Bred by people from the same species as the cherry shrimp', size: '3 to 4 cm', nature: 'Timid and peaceful. It picks at algae and leftovers all day.', others: "Hides when a betta, angelfish or discus comes close, and comes out again to graze.", fact: 'Some blue shrimp have special cells that reflect blue light.' },
  // en.wikipedia.org/wiki/Caridina_multidentata, size from shrimpscience.com and garnelio.de
  amano: { name: 'Amano shrimp', family: 'shrimp', price: 50, day: 24, group: 5, room: 1, loves: ['stone', 'moss'], life: [3, 5], level: 12, species: 'Caridina multidentata', from: 'Japan and Taiwan, in fast streams', size: '4 to 5 cm', nature: 'A hard worker that grazes on algae.', others: "Hides when a betta, angelfish or discus comes close, and comes out again to graze.", fact: 'Its young drift out to sea to grow, then return to fresh water. The aquarist Takashi Amano made it popular in the 1980s.' },
  // en.wikipedia.org/wiki/Caridina_cantonensis, fishkeeper.co.uk (Crystal Red Shrimp)
  crystal: { name: 'Crystal red shrimp', family: 'shrimp', price: 220, day: 36, group: 5, room: 1, loves: ['val', 'cabomba'], life: [1, 2], level: 19, species: 'Caridina cantonensis, a variety', from: 'Bred in Japan. The wild bee shrimp comes from southern China and Hong Kong', size: 'About 3 cm', nature: 'Very social, best in a large colony.', others: "Hides when a betta, angelfish or discus comes close, and comes out again to graze.", fact: 'All of them go back to a few red shrimp that Hisayasu Suzuki found among his black bee shrimp in 1996.' },
  // en.wikipedia.org/wiki/Caridina_dennerli
  matano: { name: 'Sulawesi cardinal shrimp', family: 'shrimp', price: 340, day: 40, group: 5, room: 1, loves: ['lava', 'stone'], life: [1, 2], level: 21, species: 'Caridina dennerli', from: 'Lake Matano, Sulawesi, Indonesia, and nowhere else', size: 'Up to 2.5 cm', nature: 'Lives among rocks, and is sensitive to changes in the water.', others: "Hides when a betta, angelfish or discus comes close, and comes out again to graze.", fact: 'Nobody has recorded a wild one since 2013. It may survive only in aquariums.' },
  // practicalfishkeeping.co.uk fans-of-flow-keeping-bamboo-shrimp, theshrimpfarm.com bamboo shrimp; lifespan differs by source, 1 to 5 years
  bamboo: { name: 'Bamboo shrimp', family: 'shrimp', price: 320, day: 59, group: 2, room: 2, level: 18, life: [1, 5], loves: ['wood', 'span'], species: 'Atyopsis moluccensis', from: 'Southeast Asia, in fast streams', size: 'Usually up to 8 cm', nature: 'Sits in the current and holds its hands open.', others: 'Peaceful with everyone, and feels safer with others of its kind.', fact: 'Its front legs end in fans, not claws. It catches tiny bits of food that drift by.' },
  // en.wikipedia.org/wiki/Atya_gabonensis; lifespan fishkeepingworld.com and gensou.sg, 5 to 10 years
  vampire: { name: 'Vampire shrimp', family: 'shrimp', price: 1950, day: 143, group: 1, room: 4, minTank: 120, level: 24, life: [5, 10], loves: ['wood', 'arch'], species: 'Atya gabonensis', from: 'West Africa', size: 'Up to 15 cm', nature: 'Large, slow and gentle. It filters its food with feathery hands.', others: 'Harmless in spite of its name.', fact: 'It can change color several times in one year.' },
  // en.wikipedia.org/wiki/Siamese_fighting_fish
  betta: { name: 'Betta', family: 'gourami', price: 110, day: 97, group: 1, room: 12, zone: 'top', loves: ['lily', 'anubias'], life: [2, 5], level: 8, species: 'Betta splendens', from: 'Thailand, Cambodia and nearby countries', size: '6 to 8 cm', nature: 'Loves its own space. Males fight, so keep only one.', others: "Two males fight often: they flare, circle and chase, but never get hurt here. It also flares at guppies with long tails and at its own reflection. It ignores most other fish.", fact: 'The male builds a nest of bubbles even with no female around. When she lays, he catches the sinking eggs in his mouth, blows them into the nest and sends her away.' },
  // fishbase.se/summary/4717, en.wikipedia.org/wiki/Pterophyllum
  angel: { name: 'Freshwater angelfish', family: 'cichlid', price: 220, day: 144, group: 2, room: 30, minTank: 240, loves: ['sword', 'roots'], life: [8, 12], level: 10, species: 'Pterophyllum scalare', from: 'Amazon basin in Peru, Colombia and Brazil', size: 'Up to 15 cm', nature: 'Swims in groups when young, then forms faithful pairs.', others: "Swims with its partner. Small tetras and shrimp keep away from it.", fact: 'It lays its eggs on a leaf or a sunken log, and cares for the young.' },
  // en.wikipedia.org/wiki/Discus_(fish)
  discus: { name: 'Discus', family: 'cichlid', price: 11370, day: 445, group: 2, room: 35, minTank: 240, loves: ['wood', 'sword'], life: [10, 15], level: 28, species: 'Symphysodon', from: 'Amazon basin, Brazil', size: '12 to 15 cm', nature: 'Highly social. Wild groups can have many dozens of fish.', others: "Calm and slow, and stays close to other discus. Small tetras are at ease around it.", fact: 'Both parents feed their young with a mucus from their own skin.' },
  // ---- Rasboras ----
  // en.wikipedia.org/wiki/Harlequin_rasbora, SF trigonostigma-heteromorpha, life PETCO
  // UNVERIFIED look: eye color
  harlequin: { name: 'Harlequin rasbora', family: 'rasbora', price: 25, day: 29, group: 8, room: 3, species: 'Trigonostigma heteromorpha', from: 'Malay Peninsula, Singapore and Sumatra', size: 'About 4.5 cm', nature: 'Very peaceful. Keep at least eight, and the males show their best colors to each other.', others: 'Gets along with any small calm fish, from tetras to corydoras.', fact: 'It lays its eggs on the underside of a leaf, so a pair often turns upside down to do it.',
    life: [5, 8], minTank: 60, level: 6, zone: 'middle',
    loves: ['crypt', 'anubias'] }, // Cryptocoryne is its preferred plant for eggs; Anubias also suits its dim, broad-leaved tank
  // en.wikipedia.org/wiki/Boraras_brigittae, SF boraras-brigittae
  // life: Wikipedia says up to 8, ASCI gives 5 for small rasboras. UNVERIFIED look: dark spot at the anal fin, red marks on fins, eye
  chili: { name: 'Chili rasbora', family: 'rasbora', price: 20, day: 19, group: 8, room: 1, species: 'Boraras brigittae', from: 'Peat swamps of southwest Borneo, Indonesia', size: 'About 2 cm', nature: 'Peaceful but timid. Keep eight or more.', others: 'So small that it feels safest with tiny fish and shrimp.', fact: 'Its group name, Boraras, is the word Rasbora with the letters mixed up.',
    life: [5, 8], minTank: 60, level: 8, zone: 'middle',
    loves: ['frogbit', 'fern'] }, // floating plants dim the light as in its dark swamp; Java fern is on the recommended list
  // SF rasbora-trilineata, en.wikipedia.org/wiki/Rasbora_trilineata, look fishlaboratory.com/?p=3114, life PETCO
  // UNVERIFIED look: eye
  scissor: { name: 'Scissortail rasbora', family: 'rasbora', price: 570, day: 106, group: 6, room: 10, species: 'Rasbora trilineata', from: 'Rivers of Thailand, Laos, Cambodia, Malaysia, Sumatra and Borneo', size: 'Up to 15 cm, often less', nature: 'Active and peaceful, near the surface. Keep six or more. It is a good jumper.', others: 'Friendly with other lively fish. Its speed can surprise very small ones.', // "surprise" is a soft reading of SF: consider adult size when choosing tank mates
    fact: 'Its tail keeps twitching while it rests, like scissors opening and closing.',
    life: [5, 8], minTank: 240, level: 18, zone: 'top',
    loves: ['fern', 'stone'] }, // SF: a river layout with rocks, and hardy plants such as Java fern, with open water to swim in
  // ---- Mollies and platy ----
  // en.wikipedia.org/wiki/Sailfin_molly, SF poecilia-latipinna, life PETCO (3) and seatechaquariums.com/average-lifespan-of-common-aquarium-fish (3 to 5)
  molly: { name: 'Sailfin molly', family: 'molly', price: 45, day: 50, group: 3, room: 8, species: 'Poecilia latipinna', from: 'Coasts of the southern United States and Mexico', size: 'Often 5 to 8 cm, the largest up to 15 cm', nature: 'Lives in groups. Males show off, so keep more females than males.', others: 'Grown males can be pushy with smaller fish. It prefers harder water than most tetras do.', fact: 'It can live in water much saltier than the sea.', // 87 ppt per Wikipedia; sea water is about 35
    life: [3, 5], minTank: 120, level: 7, zone: 'top',
    loves: ['salvinia', 'cabomba'] }, // wild groups gather under floating plants; SF asks for dense planting (Cabomba is the game's stand-in for that)
  // en.wikipedia.org/wiki/Black_molly, SF poecilia-sphenops, life as above
  // UNVERIFIED look: eye
  blackmolly: { name: 'Black molly', family: 'molly', price: 65, day: 49, group: 3, room: 6, species: 'Poecilia, a hybrid of several mollies', from: 'Bred by people. Wild mollies come from Mexico and Central America', size: 'About 5 to 8 cm', nature: 'Usually peaceful, and happiest with more females than males.', others: 'Calm with other fish, though it may squabble with other mollies.', fact: 'It is a mix of several wild mollies, and people still argue over who bred it first.',
    life: [3, 5], minTank: 120, level: 9, zone: 'middle',
    loves: ['cabomba', 'moss'] }, // dense planting gives females a rest from males (SF). Choice of these two plants is the game's
  // en.wikipedia.org/wiki/Southern_platyfish, SF xiphophorus-maculatus, life PETCO
  // UNVERIFIED look: eye
  platy: { name: 'Platy', family: 'molly', price: 11, day: 26, group: 3, room: 4, species: 'Xiphophorus maculatus, often mixed with swordtail', from: 'Mexico to northern Belize, in slow canals, ditches and springs', size: 'Up to 6 cm', nature: 'Very peaceful. Even the males put up with each other.', others: 'Fits in with almost every calm fish.', fact: 'Its young are born swimming, and hide among plants from hungry adults.',
    life: [3, 5], minTank: 60, level: 2, zone: 'middle',
    loves: ['cabomba', 'grass'] }, // dense planting suits it and hides the young. The exact plants are the game's choice
  // ---- Danios ----
  // en.wikipedia.org/wiki/Zebrafish, SF danio-rerio, life Wikipedia (2 to 3, over 5 at best) and PETCO (5)
  zebra: { name: 'Zebra danio', family: 'danio', price: 15, day: 26, group: 6, room: 3, species: 'Danio rerio', from: 'India, Pakistan, Bangladesh, Nepal and Bhutan', size: '4 to 5 cm', nature: 'Social, hardy and always on the move. Keep six or more.', others: 'Friendly to all. It likes slightly cooler water than many tropical fish.', fact: 'It has flown in space, and it can repair its own heart.',
    life: [3, 5], minTank: 60, level: 4, zone: 'top',
    loves: ['moss', 'pebble'] }, // Java moss is used for its eggs (SF). Pebbles: unverified, wild fish like sandy or silty bottoms
  // en.wikipedia.org/wiki/Celestial_pearl_danio, SF danio-margaritatus, look and life webmd.com/pets/what-to-know-celestial-pearl-danios
  galaxy: { name: 'Galaxy rasbora', family: 'danio', price: 140, day: 37, group: 6, room: 1.5, species: 'Danio margaritatus, also called celestial pearl danio', from: 'Hill ponds near Hopong in Myanmar, and northern Thailand', size: '2 to 2.5 cm', nature: 'Quiet and peaceful. Males spar with each other, so give them many plants.', others: 'Feels shy around large or lively fish.', fact: 'Nobody outside its home knew it before 2006. In spite of its trade name it is a danio.', // Wikipedia: discovered in 2006; locals dry it as food, hence "outside its home"
    life: [3, 5], minTank: 60, level: 16, zone: 'middle',
    loves: ['moss', 'salvinia'] }, // Java moss works well for its eggs; floating plants are useful
  // en.wikipedia.org/wiki/Giant_danio, SF devario-aequipinnatus, life PETCO and Wikipedia
  // Size differs: SF 7.5 cm without the tail, Wikipedia 10 to 15 cm
  giant: { name: 'Giant danio', family: 'danio', price: 410, day: 90, group: 8, room: 8, species: 'Devario aequipinnatus', from: 'Fast hill streams of India, Bangladesh and Nepal', size: 'About 10 cm', nature: 'Swims all day and loves company. Keep eight or more. It can jump.', others: 'Not mean, but its constant rushing can tire slow or timid fish.', fact: 'Warmer water and a pretend rain shower can get it to breed.', // both pages: raised temperature and simulated rainfall
    life: [5, 7], minTank: 240, level: 17, zone: 'top',
    loves: ['stone', 'anubias'] }, // a stream layout with worn rocks; Anubias tied to them copes with the flow
  // ---- Gouramis ----
  // en.wikipedia.org/wiki/Dwarf_gourami, SF trichogaster-lalius, life Wikipedia (GEN 4 to 5, PETCO 4)
  // UNVERIFIED look: eye, oval flat body
  dwarfg: { name: 'Dwarf gourami', family: 'gourami', price: 230, day: 94, group: 2, room: 9, species: 'Trichogaster lalius', from: 'Pakistan, India and Bangladesh', size: 'Up to 8.8 cm', nature: 'Gentle and a little territorial. Best as a pair.', others: 'Calm with small fish. It is better apart from bettas and other gouramis, and showy guppies can annoy it.', fact: 'It can squirt water from its mouth to knock down insects above the surface.',
    life: [4, 6], minTank: 60, level: 13, zone: 'top',
    loves: ['frogbit', 'moss'] }, // floating plants calm it and hold its bubble nest; bits of moss are nest material
  // en.wikipedia.org/wiki/Honey_gourami, SF trichogaster-chuna, life PETCO
  honey: { name: 'Honey gourami', family: 'gourami', price: 70, day: 47, group: 4, room: 5, species: 'Trichogaster chuna', from: 'India and Bangladesh, in thickly planted rivers and lakes', size: 'Up to 5.5 cm', nature: 'Peaceful and a bit shy. A group of four or more shows the most behavior.', others: 'Slow at meals, so it prefers calm neighbors such as small tetras and corydoras.', fact: 'The male builds a nest of bubbles and guards it alone.',
    life: [4, 8], minTank: 60, level: 10, zone: 'top',
    loves: ['salvinia', 'leaf'] }, // floating plants and tall stems that reach the surface
  // en.wikipedia.org/wiki/Pearl_gourami, SF trichopodus-leerii, life SF (8 or more), GEN (6 to 8), seatech (5 to 8)
  // group 2 is a game choice: SF gives no number and says males are territorial
  // en.wikipedia.org/wiki/Kissing_gourami, animaldiversity.org (Helostoma temminkii), fishtankadvisor.com for the tank size
  kisser: { name: 'Kissing gourami', family: 'gourami', price: 5960, day: 300, group: 3, room: 35, minTank: 240, loves: ['boulder', 'lettuce'], life: [5, 7], level: 25, species: 'Helostoma temminckii', from: 'Mainland Southeast Asia, Sumatra, Java and Borneo', size: 'Up to 30 cm in nature, usually 15 to 20 cm in tanks', nature: 'Calm most of the day, and busy grazing algae with its lips.', others: 'Two of them press their open mouths together. It is a contest of strength and not affection.', fact: 'Its lips carry tiny horny teeth, so it can scrape algae from stones and leaves. The pink form was bred by people, and wild ones are green.' },
  pearl: { name: 'Pearl gourami', family: 'gourami', price: 1330, day: 183, group: 2, room: 15, species: 'Trichopodus leerii', from: 'Lowland swamps of Thailand, Malaysia, Sumatra and Borneo', size: 'About 12 cm', nature: 'One of the most peaceful gouramis. Two males may argue over space.', others: 'A gentle neighbor. Rough or rushing fish make it hide.', fact: 'Its species name honors Van Leer, the army doctor who collected it in Palembang, Sumatra.',
    life: [5, 8], minTank: 120, level: 20, zone: 'top',
    loves: ['lettuce', 'frogbit'] }, // the male builds his bubble nest among floating plants
  // ---- Loaches ----
  // en.wikipedia.org/wiki/Kuhli_loach, SF pangio-semicincta
  // life: top is Wikipedia (up to about 14; PFK owners report 17). The lower figure is UNVERIFIED, a game estimate
  kuhli: { name: 'Kuhli loach', family: 'loach', price: 100, day: 47, group: 5, room: 4, species: 'Pangio semicincta, usually sold as Pangio kuhlii', from: 'Peninsular Malaysia, Sumatra and Borneo', size: 'Up to 10 cm', nature: 'Shy and active at night. Keep five or more, and they will squeeze into one hiding spot together.', others: 'Harmless to its neighbors, and busy on the bottom while they sleep.', fact: 'It gets livelier when the air pressure changes, such as before a storm.',
    life: [10, 14], minTank: 60, level: 12, zone: 'bottom',
    loves: ['wood', 'crypt'] }, // hides under roots and branches; Cryptocoryne is on the recommended list
  // en.wikipedia.org/wiki/Clown_loach, SF chromobotia-macracanthus, life PETCO (15+), SF (over 20), PFK (24)
  // Real tank for a group: SF 648 litres, above the largest game tank
  clown: { name: 'Clown loach', family: 'loach', price: 4420, day: 277, group: 5, room: 30, species: 'Chromobotia macracanthus', from: 'Rivers of Sumatra and Borneo, Indonesia', size: 'Usually 15 to 20 cm in an aquarium, up to 40 cm', nature: 'Playful and social. Keep at least five. Alone it turns shy or grumpy.', others: 'May nip slow fish with long fins, such as bettas and fancy guppies, and it is too lively for tiny ones.', fact: 'It makes clicking sounds, and sometimes lies on its side as if it were dead. That is usually no sign of illness.', // Wikipedia: swims on its side, "playing dead"; not usually illness
    life: [15, 25], minTank: 450, level: 25, zone: 'bottom',
    loves: ['wood', 'log'] }, // driftwood and plenty of cover. A hollow log is the game's version of that cover
  // en.wikipedia.org/wiki/Botia_almorhae, SF botia-almorhae, loaches.com/species-index/botia-almorhae, look and life aquariumsource.com/yoyo-loach
  yoyo: { name: 'Yoyo loach', family: 'loach', price: 1960, day: 168, group: 5, room: 14, species: 'Botia almorhae', from: 'Ganges rivers of northern India, possibly Nepal', size: 'Up to 15 cm', nature: 'Curious and social. Keep five or more, with many places to hide.', others: 'May nip long trailing fins, so bettas and guppies are not its best neighbors.', fact: 'The marks on a young one seem to spell the word yoyo. They join into a net pattern with age.',
    life: [5, 8], minTank: 240, level: 23, zone: 'bottom',
    loves: ['stone', 'wood'] }, // smooth stones and driftwood with plenty of cover
  // ---- Plecos ----
  // en.wikipedia.org/wiki/Ancistrus, chewy.com/education/fish/general/bristlenose-pleco-care-guide
  // life: Chewy 5 to 10, Wikipedia up to 12, PETCO 5
  bristle: { name: 'Bristlenose pleco', family: 'pleco', price: 530, day: 158, group: 1, room: 14, species: 'Ancistrus', from: 'South America and Panama', size: '10 to 15 cm', nature: 'Hides by day and grazes on algae at night. Males want a cave of their own.', others: 'Easy with almost everyone, except another male in the same cave.', fact: 'The father does all the care. He cleans the cave, fans the eggs and guards the young.',
    life: [5, 12], minTank: 120, level: 15, zone: 'bottom',
    loves: ['log', 'wood'] }, // it breeds in hollows; driftwood gives shelter and a surface to graze
  // practicalfishkeeping.co.uk/features/the-common-plec-a-big-problem, en.wikipedia.org/wiki/Pterygoplichthys_pardalis, aquariumsource.com/common-pleco, thetropicaltank.co.uk/Fishindx/compleco.htm
  // life: PETCO 7 to 15, Aquariumsource 10 to 15 (GEN 15 to 20, PFK owners up to 28)
  pleco: { name: 'Common pleco', family: 'pleco', price: 16640, day: 761, group: 1, room: 80, species: 'Pterygoplichthys pardalis', from: 'Amazon basin in Brazil and Peru', size: 'About 40 cm, sometimes 50 cm', nature: 'Slow and mostly active at night. It is sold tiny and grows huge, so it needs the largest tank.', others: 'Its armor lets it live next to big cichlids. It only argues with other large catfish over a hiding place.', fact: 'It can breathe air, and stays alive out of water for a long time.',
    life: [10, 15], minTank: 450, level: 27, zone: 'bottom',
    loves: ['wood', 'log'] }, // bogwood as refuge, and a surface with algae to graze
  // en.wikipedia.org/wiki/Hypancistrus_zebra, SF hypancistrus-zebra, life and look aquariumsource.com/zebra-pleco (PFK owners: 15)
  // UNVERIFIED look: slanted head stripes, eye color
  l46: { name: 'Zebra pleco', family: 'pleco', price: 8090, day: 270, group: 1, room: 8, species: 'Hypancistrus zebra, known by the number L46', from: 'One bend of the Xingu River, Brazil, and nowhere else', size: '6 to 8 cm', nature: 'Active at night and fond of its own cave. It likes warm water with a current.', others: 'Wants the bottom to itself. Tetras swimming above are fine, other plecos are not.', fact: 'It is critically endangered. A dam has taken much of the water from its home, and Brazil has banned its export since 2004.',
    life: [10, 15], minTank: 60, level: 29, zone: 'bottom',
    loves: ['flat', 'stone'] }, // it lives and breeds in cracks and caves between smooth rocks
  // ---- Goldfish: they like cooler water than everything else here ----
  // en.wikipedia.org/wiki/Goldfish, en.wikipedia.org/wiki/Common_goldfish, life PETCO (Common_goldfish: 10 to 15)
  goldfish: { name: 'Common goldfish', family: 'goldfish', price: 630, day: 223, group: 2, room: 45, species: 'Carassius auratus', from: 'Bred by people from wild carp of southern China', size: '10 to 20 cm, sometimes over 30 cm', nature: 'Friendly and always hungry. It learns to know its keeper and begs for food.', others: 'Prefers cooler water than tropical fish, so it suits other goldfish best. Slow fancy goldfish lose the race for food against it.', fact: 'It remembers things for at least three months, and can see ultraviolet light.',
    life: [10, 25], minTank: 240, level: 14, zone: 'middle',
    loves: ['anubias', 'crypt'] }, // two of the few plants that survive its appetite
  // en.wikipedia.org/wiki/Fantail_(goldfish)
  // OATA = ornamentalfish.org/what-we-do/advice-information/care-sheets/caresheets-coldwater-fish/how-to-look-after-fancy-goldfish : size, tank, tank mates
  // life: OATA 6 to 8, chewy.com/education/fish/goldfish/how-long-do-goldfish-live 10 to 15
  fantail: { name: 'Fantail goldfish', family: 'goldfish', price: 2310, day: 316, group: 2, room: 45, species: 'Carassius auratus, a variety', from: 'Bred by people in China and Japan', size: 'Seldom over 20 cm', nature: 'Sociable, and slower than a common goldfish.', // OATA: common goldfish are faster
    others: 'Best with other fancy goldfish. Common goldfish are faster at meals, and tropical fish want warmer water.', fact: 'Many other fancy goldfish were bred starting from fish like this one.',
    life: [6, 15], minTank: 240, level: 20, zone: 'middle',
    loves: ['anubias', 'crypt'] }, // tough plants that goldfish leave standing (Wikipedia, Goldfish)
  // en.wikipedia.org/wiki/Oranda, fishkeeper.co.uk/fish/freshwater/coldwater-aquarium-fish/oranda, OATA and Chewy as above
  oranda: { name: 'Oranda', family: 'goldfish', price: 8840, day: 473, group: 2, room: 50, species: 'Carassius auratus, a variety', from: 'Bred by people in China', size: '20 to 30 cm', nature: 'Sociable and unhurried. Its cap can grow over its eyes, so keep sharp stones away.', others: 'Happiest with other slow fancy goldfish. Fast fish eat its share, and it likes cooler water than tropical fish.', fact: 'Its raspberry-like cap is called a wen, and takes one to two years to grow.',
    life: [6, 15], minTank: 240, level: 26, zone: 'middle',
    loves: ['anubias', 'crypt'] }, // soft-edged plants that goldfish leave standing; it should not be near rough decor
  // ---- Cichlids ----
  // en.wikipedia.org/wiki/Mikrogeophagus_ramirezi, SF mikrogeophagus-ramirezi, look aquariumsource.com/german-blue-ram
  // life: ASCI 2 to 3, PETCO 4, Aquariumsource 3 to 4. UNVERIFIED look: red eye
  ram: { name: 'German blue ram', family: 'cichlid', price: 1670, day: 168, group: 2, room: 10, species: 'Mikrogeophagus ramirezi', from: 'Orinoco plains of Venezuela and Colombia', size: '4 to 7 cm', nature: 'Lives in faithful pairs. It loves very warm, very clean water.', others: 'A gentle cichlid. Calm tetras above it are good company, larger cichlids are not.', fact: 'Both parents guard the eggs, and fan fresh water over them.',
    life: [2, 4], minTank: 60, level: 22, zone: 'bottom',
    loves: ['flat', 'fern'] }, // it lays eggs on flat stones; Java fern is on the recommended cover list
  // en.wikipedia.org/wiki/Pelvicachromis_pulcher, SF pelvicachromis-pulcher, look aquariumsource.com/kribensis-cichlid
  // life: PETCO 5, Aquariumsource "no more than 5". The lower figure is UNVERIFIED, a game estimate
  krib: { name: 'Kribensis', family: 'cichlid', price: 1710, day: 200, group: 2, room: 16, species: 'Pelvicachromis pulcher', from: 'Southern Nigeria and Cameroon', size: 'Females about 8 cm, males up to 12.5 cm', nature: 'Lives as a pair, and digs its own cave under plants.', others: 'Fine with small fish that stay higher up. It asks bottom fish to keep away from its cave.', fact: 'Parents sometimes adopt the young of another pair.',
    life: [3, 5], minTank: 120, level: 21, zone: 'bottom',
    loves: ['arch', 'crypt'] }, // it lays eggs on the roof of a cave, often under thick plants. The plant is the game's choice
  // en.wikipedia.org/wiki/Labidochromis_caeruleus, SF labidochromis-caeruleus, look and life aquariumsource.com/yellow-lab-cichlid (GEN mbuna 7 to 10)
  yellowlab: { name: 'Electric yellow lab', family: 'cichlid', price: 4470, day: 239, group: 4, room: 20, species: 'Labidochromis caeruleus', from: 'Lake Malawi, East Africa', size: 'About 10 cm', nature: 'Calm for a cichlid of its lake. Keep one male with three or more females.', others: 'Likes hard water and neighbors from its own lake. It may nip fins, so small tetras and danios are happier elsewhere.', fact: 'The mother carries her eggs and young in her mouth for about three weeks.',
    life: [6, 10], minTank: 240, level: 26, zone: 'middle',
    loves: ['seiryu', 'val'] }, // lives among rocks, and in beds of Vallisneria in the wild (SF)
  // en.wikipedia.org/wiki/Convict_cichlid, SF amatitlania-nigrofasciata, look and life aquariumsource.com/convict-cichlid (PETCO 10+)
  convict: { name: 'Convict cichlid', family: 'cichlid', price: 4070, day: 298, group: 2, room: 25, species: 'Amatitlania nigrofasciata', from: 'Central America, from Guatemala to Panama', size: 'About 12 cm', nature: 'A devoted pair and tough parents. It loves to dig.', others: 'Chases everyone from its nest, so it is happiest with only its partner or with sturdy cichlids. It may dig up plants.', fact: 'It got its name from its black bars, which look like an old prison uniform.',
    life: [8, 10], minTank: 120, level: 24, zone: 'bottom',
    loves: ['arch', 'pot'] }, // it breeds in caves and cracks and digs under large stones
  // en.wikipedia.org/wiki/Oscar_(fish), SF astronotus-ocellatus, look floridamuseum.ufl.edu/discover-fish/species-profiles/oscar, life Florida Museum and SF
  // Tank: SF asks about 150 x 60 cm for one adult and more for a pair. The game's 450 litres is the closest
  oscar: { name: 'Oscar', family: 'cichlid', price: 26440, day: 755, group: 2, room: 80, species: 'Astronotus ocellatus', from: 'Amazon basin', size: 'About 33 cm', nature: 'Big and slow, and it spends much of its time resting near logs. It likes to live as a pair, and digs.', others: 'In nature it eats small fish, so tiny ones keep well away from it. Large cichlids and big plecos suit it.', fact: 'The ringed spot by its tail looks like an eye, which may confuse a hungry piranha.',
    life: [10, 20], minTank: 450, level: 30, zone: 'middle',
    loves: ['log', 'wood'] }, // wild oscars rest by logs and branches; SF advises large driftwood and no delicate planting
};
