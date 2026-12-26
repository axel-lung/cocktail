// Catalogue partagé entre le navigateur (Vite) et le serveur (validation).
// Les ingrédients et cocktails « maison » des utilisateurs vivent en base ;
// ceux-ci sont les recettes de base. Quand un gestionnaire en modifie une, sa
// version est enregistrée en base sous le même identifiant et remplace celle-ci.

// id: [nom, catégorie, couleur]
export const ING = {
  rhum: ['Rhum blanc', 'Alcools', '#FFF3B0'],
  vodka: ['Vodka', 'Alcools', '#DCEFFF'],
  gin: ['Gin', 'Alcools', '#D6F5E6'],
  tequila: ['Tequila', 'Alcools', '#F3FAD0'],
  whisky: ['Whisky', 'Alcools', '#FFE3B8'],
  cachaca: ['Cachaça', 'Alcools', '#EAF7D0'],
  triple: ['Triple sec', 'Alcools', '#FFE3CC'],
  amer: ['Apéritif amer', 'Alcools', '#FFC9A8'],
  vermouth: ['Vermouth rouge', 'Alcools', '#FFC9C2'],
  cassis: ['Crème de cassis', 'Alcools', '#E9C6E6'],
  liqcafe: ['Liqueur de café', 'Alcools', '#E8D6C6'],
  bitters: ['Bitter aromatique', 'Alcools', '#FFD2B0'],
  prosecco: ['Prosecco', 'Alcools', '#FFF7CC'],
  orange: ['Jus d’orange', 'Jus & sodas', '#FFD8A8'],
  ananas: ['Jus d’ananas', 'Jus & sodas', '#FFF1C2'],
  cranberry: ['Jus de cranberry', 'Jus & sodas', '#FFC2D4'],
  gazeuse: ['Eau gazeuse', 'Jus & sodas', '#DCEFFF'],
  tonic: ['Tonic', 'Jus & sodas', '#E4F4FF'],
  ginger: ['Ginger beer', 'Jus & sodas', '#F6E3B0'],
  cola: ['Cola', 'Jus & sodas', '#E6CDB5'],
  coco: ['Lait de coco', 'Jus & sodas', '#F4F0E8'],
  cafe: ['Café expresso', 'Jus & sodas', '#E3CDB8'],
  cvert: ['Citron vert', 'Frais', '#D9F7C4'],
  citron: ['Citron jaune', 'Frais', '#FFF3B0'],
  menthe: ['Menthe', 'Frais', '#BFF0D4'],
  fraise: ['Fraises', 'Frais', '#FFC2CF'],
  basilic: ['Basilic', 'Frais', '#CDEFC9'],
  concombre: ['Concombre', 'Frais', '#D6F5E6'],
  creme: ['Crème liquide', 'Frais', '#F4F0E8'],
  sucre: ['Sucre de canne', 'Sucré', '#F6E7D2'],
  sirop: ['Sirop de sucre', 'Sucré', '#EFE6FF'],
  grenadine: ['Grenadine', 'Sucré', '#FFC2D4'],
};

export const GROUPS = ['Alcools', 'Jus & sodas', 'Frais', 'Sucré'];

export const GICON = {
  'Alcools': 'M10 2h4v4l2 3v12a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V9l2-3zM8 13h8',
  'Jus & sodas': 'M6 4h12l-1.5 16a1 1 0 0 1-1 1h-7a1 1 0 0 1-1-1zM6.5 9h11',
  'Frais': 'M5 19C5 10 11 5 20 4c0 9-5 15-14 15zM5 19l8-8',
  'Sucré': 'M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8',
};

export const PACKS = [
  ['Bar de base', '#FFF3B0', ['rhum', 'vodka', 'cvert', 'citron', 'sucre', 'gazeuse']],
  ['Soirée tropicale', '#FFE3CC', ['rhum', 'ananas', 'coco', 'orange', 'grenadine']],
  ['Apéro pétillant', '#DCEFFF', ['prosecco', 'amer', 'gazeuse', 'gin', 'tonic']],
  ['Les classiques', '#FFE0D6', ['gin', 'whisky', 'vermouth', 'amer', 'bitters', 'sucre', 'citron']],
  ['Sans alcool', '#E9E2FF', ['cvert', 'menthe', 'fraise', 'basilic', 'sirop', 'gazeuse', 'ginger']],
];

// Verres : contour, liquide, position de la garniture, hauteur des bulles.
export const G = {
  high: { o: 'M28 18H72L68 108Q67 114 61 114H39Q33 114 32 108Z', l: 'M30 40H70L67.5 106Q67 111 61 111H39Q33 111 32.5 106Z', gx: 68, gy: 20, by: 98 },
  coupe: { o: 'M14 26H86Q84 62 50 66Q16 62 14 26ZM48 66H52V104H48ZM32 112Q50 102 68 112Z', l: 'M18 34H82Q78 58 50 61Q22 58 18 34Z', gx: 82, gy: 28, by: 56 },
  rocks: { o: 'M22 46H78L74 108Q73 114 67 114H33Q27 114 26 108Z', l: 'M24 62H76L73 106Q72 111 67 111H33Q28 111 27 106Z', gx: 74, gy: 48, by: 100 },
};

const K = (id, name, alc, cat, glass, drink, bg, garnish, time, level, desc, ing, steps) =>
  ({ id, name, alc, cat, glass, drink, bg, garnish, time, level, desc, ing, steps });

export const COCKTAILS = [
  K('mojito', 'Mojito', true, 'Frais', 'high', '#BFF0D4', '#D6F5E6', '#7BD88F', '5 min', 'Facile', 'Menthe fraîche, citron vert et bulles : le grand classique cubain.',
    [['rhum', 5, 'cl'], ['cvert', 0.5, ''], ['menthe', 10, 'feuilles'], ['sucre', 2, 'c. à café'], ['gazeuse', 10, 'cl']],
    ['Dans un grand verre, écrase doucement la menthe avec le sucre et le citron vert en quartiers.', 'Remplis de glace pilée et verse le rhum.', 'Complète avec l’eau gazeuse et mélange de bas en haut.', 'Décore d’une branche de menthe.']),
  K('virgin', 'Virgin Mojito', false, 'Frais', 'high', '#D9F7C4', '#E8F9D2', '#7BD88F', '4 min', 'Facile', 'Toute la fraîcheur du mojito, sans une goutte d’alcool.',
    [['cvert', 0.5, ''], ['menthe', 10, 'feuilles'], ['sucre', 2, 'c. à café'], ['gazeuse', 15, 'cl']],
    ['Écrase la menthe avec le sucre et le citron vert.', 'Ajoute la glace pilée.', 'Complète avec l’eau gazeuse et mélange.']),
  K('pina', 'Piña Colada', true, 'Tropical', 'high', '#FFF1C2', '#FFF4CC', '#FFC24B', '5 min', 'Facile', 'Ananas et coco, onctueux comme des vacances.',
    [['rhum', 4, 'cl'], ['ananas', 12, 'cl'], ['coco', 4, 'cl']],
    ['Verse tous les ingrédients dans un shaker rempli de glaçons.', 'Secoue énergiquement 15 secondes.', 'Filtre dans un grand verre sur glace pilée.', 'Décore d’un morceau d’ananas.']),
  K('cosmo', 'Cosmopolitan', true, 'Fruité', 'coupe', '#FF9EBB', '#FFDCE7', '#7BD88F', '5 min', 'Moyen', 'Rose, acidulé et chic, servi bien frais en coupe.',
    [['vodka', 4, 'cl'], ['triple', 1.5, 'cl'], ['cranberry', 3, 'cl'], ['cvert', 1.5, 'cl de jus']],
    ['Rafraîchis une coupe avec des glaçons.', 'Secoue vodka, triple sec, cranberry et citron vert avec de la glace.', 'Vide la coupe et filtre le cocktail dedans.', 'Ajoute un zeste d’orange.']),
  K('marga', 'Margarita', true, 'Frais', 'coupe', '#E9F7A8', '#F3FAD0', '#7BD88F', '5 min', 'Moyen', 'Tequila, citron vert et une pointe de sel sur le bord.',
    [['tequila', 5, 'cl'], ['triple', 2, 'cl'], ['cvert', 2.5, 'cl de jus']],
    ['Givre le bord du verre avec du sel.', 'Secoue tequila, triple sec et citron vert avec des glaçons.', 'Filtre dans le verre givré.', 'Décore d’une rondelle de citron vert.']),
  K('spritz', 'Spritz', true, 'Pétillant', 'rocks', '#FFB27A', '#FFE3CC', '#FF9A3C', '3 min', 'Facile', 'Orange amère et bulles italiennes, l’apéro parfait.',
    [['prosecco', 9, 'cl'], ['amer', 6, 'cl'], ['gazeuse', 3, 'cl']],
    ['Remplis un grand verre de glaçons.', 'Verse le prosecco puis l’apéritif amer.', 'Ajoute un trait d’eau gazeuse.', 'Termine par une demi-rondelle d’orange.']),
  K('gintonic', 'Gin Tonic', true, 'Pétillant', 'high', '#DDF3FF', '#DCEFFF', '#9BE3A5', '2 min', 'Facile', 'Sec, pétillant et rafraîchi au concombre.',
    [['gin', 5, 'cl'], ['tonic', 15, 'cl'], ['concombre', 3, 'rondelles']],
    ['Remplis un verre de glaçons.', 'Verse le gin puis le tonic doucement.', 'Ajoute les rondelles de concombre.']),
  K('mule', 'Moscow Mule', true, 'Pétillant', 'rocks', '#F6E3B0', '#FFF0CF', '#7BD88F', '3 min', 'Facile', 'Vodka et gingembre piquant, servi bien glacé.',
    [['vodka', 5, 'cl'], ['ginger', 12, 'cl'], ['cvert', 0.5, '']],
    ['Presse le demi citron vert dans un verre rempli de glaçons.', 'Ajoute la vodka puis la ginger beer.', 'Mélange une fois et décore d’un quartier de citron vert.']),
  K('sunrise', 'Tequila Sunrise', true, 'Fruité', 'high', '#FFB347', '#FFE6C7', '#FF4F7B', '3 min', 'Facile', 'Un lever de soleil en dégradé, orange et grenadine.',
    [['tequila', 4.5, 'cl'], ['orange', 9, 'cl'], ['grenadine', 1.5, 'cl']],
    ['Verse la tequila et le jus d’orange sur glace.', 'Fais couler la grenadine doucement le long du verre.', 'Laisse-la tomber au fond, ne mélange pas.']),
  K('fraise', 'Fraise Basilic Smash', false, 'Fruité', 'rocks', '#FF8FA8', '#FFE0E8', '#6CCB7A', '5 min', 'Facile', 'Fraises écrasées, basilic et citron : frais et sans alcool.',
    [['fraise', 4, ''], ['basilic', 4, 'feuilles'], ['citron', 2, 'cl de jus'], ['sirop', 1.5, 'cl'], ['gazeuse', 8, 'cl']],
    ['Écrase les fraises et le basilic au fond du verre.', 'Ajoute le citron, le sirop et des glaçons.', 'Complète avec l’eau gazeuse et mélange.']),
  K('sunvirgin', 'Sunrise Virgin', false, 'Tropical', 'high', '#FFC46B', '#FFEFD2', '#FF4F7B', '2 min', 'Facile', 'Orange, ananas et grenadine, tout doux tout fruité.',
    [['orange', 10, 'cl'], ['ananas', 6, 'cl'], ['grenadine', 2, 'cl']],
    ['Verse les jus sur glace.', 'Ajoute la grenadine en filet.', 'Sers avec une paille.']),
  K('gingermule', 'Ginger Fizz', false, 'Pétillant', 'rocks', '#F3E6B8', '#EDE4FF', '#7BD88F', '3 min', 'Facile', 'Gingembre, citron vert et menthe : ça pique, ça pétille.',
    [['ginger', 15, 'cl'], ['cvert', 0.5, ''], ['menthe', 6, 'feuilles']],
    ['Presse le citron vert sur glace.', 'Ajoute la menthe légèrement froissée.', 'Complète avec la ginger beer.']),

  K('daiquiri', 'Daïquiri', true, 'Frais', 'coupe', '#EAF5C8', '#F3FAD0', '#7BD88F', '3 min', 'Facile', 'Rhum, citron vert et sucre : trois ingrédients, un équilibre parfait.',
    [['rhum', 6, 'cl'], ['cvert', 3, 'cl de jus'], ['sirop', 1.5, 'cl']],
    ['Verse le rhum, le jus de citron vert et le sirop dans un shaker rempli de glaçons.', 'Secoue fort une dizaine de secondes.', 'Filtre dans une coupe bien froide.']),
  K('caipi', 'Caïpirinha', true, 'Frais', 'rocks', '#E2F6C0', '#E8F9D2', '#7BD88F', '4 min', 'Facile', 'Le cocktail brésilien : cachaça et citron vert pilé avec du sucre.',
    [['cachaca', 5, 'cl'], ['cvert', 1, ''], ['sucre', 2, 'c. à café']],
    ['Coupe le citron vert en petits quartiers et mets-les dans le verre avec le sucre.', 'Pile pour en extraire le jus.', 'Remplis de glace pilée et verse la cachaça.', 'Mélange bien.']),
  K('basilsmash', 'Gin Basil Smash', true, 'Frais', 'rocks', '#B8E6A0', '#E4F6D8', '#6CCB7A', '4 min', 'Moyen', 'Basilic pilé, gin et citron : vert, frais et parfumé.',
    [['gin', 6, 'cl'], ['basilic', 8, 'feuilles'], ['citron', 2.5, 'cl de jus'], ['sirop', 2, 'cl']],
    ['Pile le basilic avec le jus de citron dans le shaker.', 'Ajoute le gin, le sirop et des glaçons.', 'Secoue fort et filtre dans un verre sur glace.']),
  K('daiqfraise', 'Daïquiri fraise', true, 'Fruité', 'coupe', '#FF8FA8', '#FFE0E8', '#FF4F7B', '5 min', 'Facile', 'Le daïquiri mixé avec des fraises fraîches.',
    [['rhum', 5, 'cl'], ['fraise', 5, ''], ['cvert', 2, 'cl de jus'], ['sirop', 1.5, 'cl']],
    ['Mets tous les ingrédients dans un blender avec une poignée de glaçons.', 'Mixe jusqu’à obtenir une texture lisse.', 'Verse dans une coupe et décore d’une fraise.']),
  K('capecod', 'Cape Codder', true, 'Fruité', 'high', '#FFA3B8', '#FFE0E8', '#7BD88F', '2 min', 'Facile', 'Vodka et cranberry, relevés d’un trait de citron vert.',
    [['vodka', 4, 'cl'], ['cranberry', 12, 'cl'], ['cvert', 0.5, '']],
    ['Remplis un grand verre de glaçons.', 'Verse la vodka puis le jus de cranberry.', 'Presse le demi citron vert et mélange.']),
  K('vodkaorange', 'Vodka Orange', true, 'Fruité', 'high', '#FFC46B', '#FFEFD2', '#FF9A3C', '2 min', 'Facile', 'Le plus simple des long drinks, frais et vitaminé.',
    [['vodka', 4, 'cl'], ['orange', 12, 'cl']],
    ['Remplis un grand verre de glaçons.', 'Verse la vodka puis le jus d’orange.', 'Mélange et sers avec une rondelle d’orange.']),
  K('cubalibre', 'Cuba Libre', true, 'Pétillant', 'high', '#C99566', '#F6E7D2', '#7BD88F', '2 min', 'Facile', 'Rhum, cola et un trait de citron vert, tout simplement.',
    [['rhum', 5, 'cl'], ['cola', 12, 'cl'], ['cvert', 0.5, '']],
    ['Presse le demi citron vert dans un grand verre rempli de glaçons.', 'Verse le rhum puis complète avec le cola.', 'Mélange doucement.']),
  K('collins', 'Tom Collins', true, 'Pétillant', 'high', '#F4F1B5', '#FFF7CC', '#FFE14D', '3 min', 'Facile', 'Une limonade pour grands : gin, citron et bulles.',
    [['gin', 5, 'cl'], ['citron', 2.5, 'cl de jus'], ['sirop', 1.5, 'cl'], ['gazeuse', 8, 'cl']],
    ['Remplis un grand verre de glaçons.', 'Verse le gin, le jus de citron et le sirop.', 'Complète avec l’eau gazeuse et mélange.', 'Ajoute une rondelle de citron.']),
  K('french75', 'French 75', true, 'Pétillant', 'coupe', '#FAF1B8', '#FFF9DC', '#FFE14D', '4 min', 'Moyen', 'Gin et citron secoués, puis allongés de bulles.',
    [['gin', 3, 'cl'], ['citron', 1.5, 'cl de jus'], ['sirop', 1.5, 'cl'], ['prosecco', 6, 'cl']],
    ['Secoue le gin, le citron et le sirop avec des glaçons.', 'Filtre dans une coupe.', 'Complète doucement avec le prosecco.']),
  K('mimosa', 'Mimosa', true, 'Pétillant', 'coupe', '#FFD27A', '#FFF0D2', '#FF9A3C', '2 min', 'Facile', 'Prosecco et jus d’orange à parts égales, idéal au brunch.',
    [['prosecco', 7.5, 'cl'], ['orange', 7.5, 'cl']],
    ['Verse le jus d’orange bien frais dans le verre.', 'Complète doucement avec le prosecco.']),
  K('kirroyal', 'Kir Royal', true, 'Pétillant', 'coupe', '#D98BC0', '#F7E1F0', '#8B4E9E', '2 min', 'Facile', 'Un trait de crème de cassis sous les bulles.',
    [['cassis', 1.5, 'cl'], ['prosecco', 12, 'cl']],
    ['Verse la crème de cassis au fond du verre.', 'Complète doucement avec le prosecco bien frais.']),
  K('americano', 'Americano', true, 'Pétillant', 'rocks', '#FF9A80', '#FFE6DC', '#FF9A3C', '2 min', 'Facile', 'Le cousin léger du Negroni, allongé à l’eau gazeuse.',
    [['amer', 3, 'cl'], ['vermouth', 3, 'cl'], ['gazeuse', 6, 'cl']],
    ['Remplis un verre de glaçons.', 'Verse l’apéritif amer et le vermouth.', 'Complète avec l’eau gazeuse et ajoute une demi-rondelle d’orange.']),
  K('planteur', 'Planteur', true, 'Tropical', 'high', '#FFC46B', '#FFEFD2', '#FFC24B', '3 min', 'Facile', 'Rhum et jus de fruits exotiques, la douceur des Antilles.',
    [['rhum', 4, 'cl'], ['orange', 6, 'cl'], ['ananas', 6, 'cl'], ['grenadine', 1, 'cl']],
    ['Remplis un grand verre de glaçons.', 'Verse le rhum et les jus de fruits.', 'Ajoute la grenadine et mélange.']),
  K('negroni', 'Negroni', true, 'Corsé', 'rocks', '#FF7A6B', '#FFE0D6', '#FF9A3C', '3 min', 'Facile', 'Gin, vermouth et amer à parts égales : l’apéritif italien par excellence.',
    [['gin', 3, 'cl'], ['vermouth', 3, 'cl'], ['amer', 3, 'cl']],
    ['Remplis un verre de glaçons.', 'Verse le gin, le vermouth et l’apéritif amer.', 'Mélange une vingtaine de secondes.', 'Ajoute un zeste d’orange.']),
  K('oldfashioned', 'Old Fashioned', true, 'Corsé', 'rocks', '#E7A85A', '#FFEBD1', '#FF9A3C', '4 min', 'Moyen', 'Whisky, sucre et bitter : l’un des plus anciens cocktails.',
    [['whisky', 6, 'cl'], ['sucre', 1, 'c. à café'], ['bitters', 2, 'trait(s)']],
    ['Dans le verre, fais fondre le sucre avec le bitter et un trait d’eau.', 'Ajoute un gros glaçon et le whisky.', 'Mélange doucement une trentaine de secondes.', 'Parfume avec un zeste d’orange.']),
  K('whiskysour', 'Whisky Sour', true, 'Corsé', 'rocks', '#F1C96B', '#FFF3D6', '#FF4F7B', '4 min', 'Moyen', 'Whisky, citron et sucre, secoués jusqu’à la mousse.',
    [['whisky', 5, 'cl'], ['citron', 2.5, 'cl de jus'], ['sirop', 1.5, 'cl']],
    ['Verse tout dans un shaker avec des glaçons.', 'Secoue énergiquement.', 'Filtre dans un verre sur glace et décore d’une cerise ou d’un zeste.']),
  K('tipunch', 'Ti’ Punch', true, 'Corsé', 'rocks', '#F4F0C2', '#F3FAD0', '#7BD88F', '2 min', 'Facile', 'Le classique antillais : rhum, citron vert et sucre de canne.',
    [['rhum', 5, 'cl'], ['cvert', 1, 'quartier(s)'], ['sucre', 1, 'c. à café']],
    ['Presse un quartier de citron vert dans le verre avec le sucre.', 'Ajoute le rhum et mélange jusqu’à dissoudre le sucre.', 'Ajoute un glaçon si tu le souhaites.']),
  K('espresso', 'Espresso Martini', true, 'Gourmand', 'coupe', '#C9A27E', '#F3E6D8', '#8A5A3B', '5 min', 'Moyen', 'Vodka, café et liqueur de café, secoués jusqu’à la mousse.',
    [['vodka', 4, 'cl'], ['liqcafe', 2, 'cl'], ['cafe', 3, 'cl'], ['sirop', 1, 'cl']],
    ['Prépare un expresso et laisse-le refroidir un peu.', 'Secoue tous les ingrédients avec beaucoup de glaçons.', 'Filtre dans une coupe et décore de trois grains de café.']),
  K('whiterussian', 'White Russian', true, 'Gourmand', 'rocks', '#F2E6D6', '#F6EEE4', '#8A5A3B', '3 min', 'Facile', 'Vodka, liqueur de café et crème, tout en douceur.',
    [['vodka', 5, 'cl'], ['liqcafe', 2, 'cl'], ['creme', 3, 'cl']],
    ['Remplis un verre de glaçons.', 'Verse la vodka et la liqueur de café.', 'Ajoute la crème en la faisant couler sur le dos d’une cuillère.']),
  K('virgincolada', 'Virgin Colada', false, 'Tropical', 'high', '#FFF6D8', '#FFF4CC', '#FFC24B', '5 min', 'Facile', 'Ananas et coco mixés, sans alcool et tout aussi doux.',
    [['ananas', 15, 'cl'], ['coco', 5, 'cl']],
    ['Mets le jus d’ananas, le lait de coco et des glaçons dans un blender.', 'Mixe jusqu’à ce que ce soit onctueux.', 'Verse dans un grand verre et décore d’ananas.']),
  K('limonade', 'Limonade menthe', false, 'Frais', 'high', '#F4F1B5', '#FFF7CC', '#7BD88F', '4 min', 'Facile', 'Citron pressé, menthe et bulles : la limonade maison.',
    [['citron', 4, 'cl de jus'], ['sirop', 3, 'cl'], ['menthe', 6, 'feuilles'], ['gazeuse', 12, 'cl']],
    ['Froisse la menthe au fond du verre.', 'Ajoute le jus de citron, le sirop et des glaçons.', 'Complète avec l’eau gazeuse et mélange.']),
  K('crantonic', 'Cranberry Tonic', false, 'Pétillant', 'high', '#FFB3C6', '#FFE0E8', '#7BD88F', '2 min', 'Facile', 'Cranberry acidulée et tonic amer, un apéro sans alcool.',
    [['cranberry', 8, 'cl'], ['tonic', 10, 'cl'], ['cvert', 0.5, '']],
    ['Remplis un verre de glaçons.', 'Verse le jus de cranberry puis le tonic.', 'Presse le demi citron vert et mélange.']),
  K('cooler', 'Concombre Cooler', false, 'Frais', 'rocks', '#CDEFC9', '#D6F5E6', '#9BE3A5', '4 min', 'Facile', 'Concombre, citron vert et basilic allongés au tonic.',
    [['concombre', 4, 'rondelles'], ['basilic', 4, 'feuilles'], ['cvert', 2, 'cl de jus'], ['sirop', 1, 'cl'], ['tonic', 12, 'cl']],
    ['Écrase le concombre et le basilic au fond du verre.', 'Ajoute le citron vert, le sirop et des glaçons.', 'Complète avec le tonic.']),
];

// Recette de base portant cet identifiant (undefined pour une recette maison).
export const builtin = (id) => COCKTAILS.find((c) => c.id === id);

export const CATS = [
  ['Frais', '#D6F5E6'], ['Fruité', '#FFE0E8'], ['Pétillant', '#DCEFFF'],
  ['Tropical', '#FFF4CC'], ['Corsé', '#FFE3CC'], ['Gourmand', '#EDE4FF'],
];

export const TRENDING = ['mojito', 'spritz', 'espresso', 'cosmo', 'fraise', 'pina', 'sunvirgin', 'negroni', 'gintonic'];

// Couleurs proposées pour les recettes maison : [boisson, fond, nom]
export const SW = [
  ['#FF8FA8', '#FFE0E8', 'Rose'], ['#FFC46B', '#FFEFD2', 'Orange'], ['#BFF0D4', '#D6F5E6', 'Menthe'],
  ['#A9D8FF', '#DCEFFF', 'Ciel'], ['#C9B6FF', '#EDE4FF', 'Lavande'], ['#F3EB8A', '#FFF7CC', 'Citron'],
];
export const GL = [['high', 'Long drink'], ['coupe', 'Coupe'], ['rocks', 'Tumbler']];
export const TIMES = ['2 min', '3 min', '4 min', '5 min', '10 min'];
export const LEVELS = ['Facile', 'Moyen', 'Expert'];
// '' : quantité sans unité (« ½ citron vert »).
export const UNITS = ['cl', 'cl de jus', 'ml', 'feuilles', 'c. à café', 'trait(s)', 'pièce(s)', 'quartier(s)', 'rondelles', '', 'à ton goût'];
export const UNIT_DEF = { 'Alcools': 'cl', 'Jus & sodas': 'cl', 'Frais': 'pièce(s)', 'Sucré': 'cl' };
// Couleurs proposées pour les ingrédients maison
export const NIC = ['#FFC2CF', '#FFD8A8', '#FFF3B0', '#D9F7C4', '#BFF0D4', '#DCEFFF', '#E9E2FF', '#F6E7D2'];
export const ACCENTS = [['#FF4F8B', 'Framboise'], ['#2EE6B0', 'Menthe'], ['#FFB020', 'Mangue'], ['#8B7BFF', 'Violette']];
export const DEFAULT_ACCENT = ACCENTS[0][0];
export const GENERIC_STEPS = ['Remplis ton verre de glaçons.', 'Ajoute tes ingrédients et mélange doucement.', 'Goûte, ajuste, savoure.'];

// Limites partagées (le serveur les applique, le formulaire aussi)
export const LIMITS = {
  name: 60, recipeName: 80, desc: 300, step: 400, steps: 20, ing: 30,
  qty: 10, customIng: 200, recipes: 300, list: 500, photo: 1024 * 1024, video: 60 * 1024 * 1024,
};
