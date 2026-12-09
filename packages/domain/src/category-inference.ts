import type { MovementType } from './types.js';

type CategoryRule = { category: string; keywords: string[] };

function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/**
 * Palabras que los bancos añaden alrededor del comercio y que no ayudan a
 * categorizar. Se eliminan antes de comparar el concepto.
 */
const CONCEPT_NOISE = new Set([
  'com',
  'comision',
  'concepto',
  'es',
  'gmbh',
  'inc',
  'ltd',
  'luxembourg',
  'madrid',
  'mandato',
  'barcelona',
  'recibo',
  'ref',
  'sarl',
  'sl',
  'sa',
  'sociedad',
  'tarj',
  'tarjeta',
  'www',
]);

/** Prefijos de operación que el banco antepone al nombre del comercio. */
const CONCEPT_PREFIXES: RegExp[] = [
  /^devolucion\s+(de\s+)?(compra\s+)?(internet\s+)?(en\s+)?/,
  /^compra\s+(internet\s+)?(en\s+)?/,
  /^pago\s+(movil\s+)?(en\s+)?/,
  /^recibo\s+/,
  /^transferencia\s+(inmediata\s+)?(a\s+favor\s+de|de|recibida)\s+/,
  /^bizum\s+(a\s+favor\s+de|de|recibido)\s+/,
  /^domiciliacion\s+(de\s+)?/,
  /^adeudo\s+(de\s+)?/,
  /^cargo\s+(de\s+)?/,
  /^abono\s+(de\s+)?/,
  /^retrocesion\s+(de\s+)?/,
];

/**
 * Reduce el concepto del banco al comercio: quita el prefijo de la operación
 * («Compra», «Pago móvil en», «Recibo»…), los datos de tarjeta y el ruido.
 * Así «Compra Www.amazon*tg2112315, Luxembourg, Tarjeta…» queda en «amazon».
 */
export function cleanBankConcept(concept: string): string {
  let text = concept
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

  for (let pass = 0; pass < 3; pass += 1) {
    const next = CONCEPT_PREFIXES.reduce(
      (current, prefix) => (prefix.test(current) ? current.replace(prefix, '') : current),
      text,
    );
    if (next === text) break;
    text = next;
  }

  return text
    .split(/\s+/)
    .filter((token) => token.length > 0 && !CONCEPT_NOISE.has(token) && !/^\d+$/.test(token))
    .join(' ');
}

/**
 * Conceptos que por sí solos identifican un ingreso. Se comprueban sobre el
 * concepto original, antes de limpiarlo, porque el prefijo («Transferencia de»,
 * «Bizum de») es justamente la señal.
 */
const STRONG_INCOME_KEYWORDS = [
  'nomina',
  'salario',
  'sueldo',
  'pension',
  'prestacion',
  'subsidio',
  'abono nomina',
  'transferencia recibida',
  'transferencia de',
  'bizum recibido',
  'bizum de',
  'ingreso',
  'intereses',
  'dividendo',
  'alquiler cobrado',
  'devolucion hacienda',
  'retrocesion',
  'aeat',
];

/** Conceptos que permiten deducir un ingreso cuando el importe no trae signo. */
const INCOME_KEYWORDS = [...STRONG_INCOME_KEYWORDS, 'devolucion', 'reembolso', 'abono'];

/**
 * Catálogo local de conceptos habituales en extractos españoles. Las reglas se
 * evalúan en orden: primero las más específicas para que «Amazon Prime» gane a
 * «Amazon», «Uber Eats» a «Uber», «Repsol Luz» a «Repsol» o «Carrefour» a
 * «Compras».
 */
const CATEGORY_RULES: CategoryRule[] = [
  {
    category: 'Suscripciones',
    keywords: [
      'netflix',
      'spotify',
      'hbo',
      'hbo max',
      'max hbo',
      'disney',
      'disney plus',
      'prime video',
      'amazon prime',
      'youtube',
      'youtube premium',
      'youtube music',
      'apple music',
      'apple tv',
      'apple one',
      'google one',
      'google drive',
      'icloud',
      'dropbox',
      'adobe',
      'microsoft 365',
      'office 365',
      'chatgpt',
      'openai',
      'anthropic',
      'claude',
      'perplexity',
      'midjourney',
      'nordvpn',
      'surfshark',
      'expressvpn',
      'proton',
      '1password',
      'lastpass',
      'bitwarden',
      'suscripcion',
      'membresia',
      'patreon',
      'substack',
      'medium',
      'notion',
      'canva',
      'figma',
      'twitch',
      'audible',
      'kindle unlimited',
      'filmin',
      'movistar plus',
      'mitele',
      'atresplayer',
      'dazn',
      'crunchyroll',
      'skyshowtime',
      'paramount',
      'duolingo',
      'babbel',
      'strava',
      'myfitnesspal',
      'headspace',
      'calm',
    ],
  },
  {
    category: 'Salud',
    keywords: [
      'farmacia',
      'parafarmacia',
      'botica',
      'promofarma',
      'medico',
      'doctor',
      'dentista',
      'dental',
      'ortodoncia',
      'hospital',
      'clinica',
      'sanitas',
      'adeslas',
      'dkv',
      'asisa',
      'mapfre salud',
      'seguro medico',
      'fisioterapia',
      'psicologo',
      'psiquiatra',
      'optica',
      'audiologo',
      'podologo',
      'logopeda',
      'rehabilitacion',
      'analisis clinicos',
      'laboratorio',
      'veterinario',
      'urgencias',
      'treatwell',
    ],
  },
  {
    category: 'Alimentación',
    keywords: [
      'mercadona',
      'carrefour',
      'lidl',
      'aldi',
      'dia',
      'supermercado',
      'hipercor',
      'eroski',
      'alcampo',
      'consum',
      'caprabo',
      'bonpreu',
      'condis',
      'ahorramas',
      'supersol',
      'gadis',
      'hiperdino',
      'coviran',
      'spar',
      'masymas',
      'froiz',
      'unide',
      'simply',
      'la sirena',
      'grocery',
      'ultramarinos',
      'panaderia',
      'carniceria',
      'pescaderia',
      'fruteria',
      'verduleria',
      'charcuteria',
      'plaza de abastos',
      'glovo',
      'uber eats',
      'just eat',
      'deliveroo',
      'hellofresh',
      'hello fresh',
      'factor75',
      'comida',
      'cena',
      'comida a domicilio',
    ],
  },
  {
    category: 'Vivienda',
    keywords: [
      'alquiler',
      'arrendamiento',
      'hipoteca',
      'comunidad de propietarios',
      'comunidad',
      'derrama',
      'iberdrola',
      'endesa',
      'naturgy',
      'holaluz',
      'repsol luz',
      'totalenergies',
      'nexus',
      'redxis',
      'nedgia',
      'nortegas',
      'repsol butano',
      'butano',
      'luz',
      'agua',
      'aqualia',
      'emasesa',
      'canal isabel',
      'hidralia',
      'acciona',
      'suez',
      'veolia',
      'gas natural',
      'basura',
      'tasa basura',
      'ibi',
      'seguro hogar',
      'administrador de fincas',
      'movistar',
      'vodafone',
      'orange',
      'yoigo',
      'jazztel',
      'digi',
      'pepephone',
      'masmovil',
      'lowi',
      'finetwork',
      'simyo',
      'telefonica',
      'telecable',
      'euskaltel',
      'o2',
    ],
  },
  {
    category: 'Transporte',
    keywords: [
      'gasolina',
      'gasolinera',
      'combustible',
      'diesel',
      'repsol',
      'cepsa',
      'shell',
      'bp',
      'galp',
      'ballenoil',
      'petroprix',
      'renfe',
      'cercanias',
      'ave',
      'ouigo',
      'iryo',
      'avlo',
      'metro',
      'emt',
      'tmb',
      'tfg',
      'autobus',
      'bus',
      'alsa',
      'avanza',
      'flixbus',
      'blablacar',
      'uber',
      'cabify',
      'bolt',
      'taxi',
      'free now',
      'parking',
      'aparcamiento',
      'garaje',
      'saba',
      'empark',
      'peaje',
      'via t',
      'itv',
      'taller',
      'norauto',
      'feu vert',
      'midas',
      'rodi',
      'concesionario',
      'multa',
      'dgt',
      'car2go',
      'sharenow',
      'zity',
      'wible',
      'cooltra',
      'bicing',
      'linea directa',
      'mutua madrilena',
      'vueling',
      'iberia',
      'ryanair',
      'easyjet',
      'air europa',
      'air nostrum',
      'lufthansa',
      'klm',
      'air france',
      'coche',
      'moto',
      'bicicleta',
    ],
  },
  {
    category: 'Ocio',
    keywords: [
      'cinesa',
      'yelmo',
      'kinepolis',
      'ocine',
      'mk2',
      'verdi',
      'cinemark',
      'cinesur',
      'filmoteca',
      'cines',
      'cine',
      'cinema',
      'butaca',
      'restaurante',
      'bar',
      'cafeteria',
      'cafe',
      'cerveceria',
      'taberna',
      'pub',
      'discoteca',
      'bolera',
      'karaoke',
      'mcdonald',
      'burger king',
      'kfc',
      'telepizza',
      'dominos',
      'domino',
      'pizza hut',
      'pizzahut',
      'starbucks',
      'costa coffee',
      'rodilla',
      'montaditos',
      'goiko',
      'vips',
      'foster',
      'taco bell',
      'subway',
      'five guys',
      'popeyes',
      'pret a manger',
      'wagamama',
      'sushi',
      'pizzeria',
      'hamburgueseria',
      'asador',
      'marisqueria',
      'meson',
      'taperia',
      'tapas',
      'teatro',
      'museo',
      'concierto',
      'festival',
      'auditorio',
      'estadio',
      'palacio de deportes',
      'wizink',
      'movistar arena',
      'ticketmaster',
      'eventim',
      'ticketbis',
      'atrapalo',
      'entradas',
      'steam',
      'playstation',
      'xbox',
      'nintendo',
      'epic games',
      'riot',
      'blizzard',
      'ubisoft',
      'game pass',
      'psn',
      'eshop',
      'google play',
      'play store',
      'app store',
      'videojuego',
      'gimnasio',
      'gym',
      'basic fit',
      'anytime fitness',
      'mcfitness',
      'altafit',
      'vivagym',
      'padel',
      'tenis',
      'golf',
      'futbol',
      'crossfit',
      'yoga',
      'pilates',
      'natacion',
      'esqui',
      'snowboard',
      'club deportivo',
      'booking',
      'airbnb',
      'expedia',
      'trivago',
      'hotel',
      'hostal',
      'parador',
      'viaje',
      'viajes',
      'vuelo',
      'crucero',
      'resort',
      'camping',
      'apartamento turistico',
      'zoo',
      'acuario',
      'parque de atracciones',
      'portaventura',
      'disneyland',
      'warner',
    ],
  },
  {
    category: 'Compras',
    keywords: [
      'amazon',
      'ebay',
      'aliexpress',
      'temu',
      'wish',
      'shein',
      'alibaba',
      'mercado libre',
      'wallapop',
      'vinted',
      'milanuncios',
      'zara',
      'mango',
      'h m',
      'primark',
      'bershka',
      'pull bear',
      'stradivarius',
      'massimo dutti',
      'uniqlo',
      'oysho',
      'intimissimi',
      'calzedonia',
      'women secret',
      'springfield',
      'sfera',
      'cortefiel',
      'pedro del hierro',
      'guess',
      'levis',
      'nike',
      'adidas',
      'puma',
      'reebok',
      'decathlon',
      'sprinter',
      'jd sports',
      'foot locker',
      'snipes',
      'el corte ingles',
      'corte ingles',
      'mediamarkt',
      'fnac',
      'pccomponentes',
      'worten',
      'apple store',
      'samsung',
      'xiaomi',
      'phone house',
      'ikea',
      'leroy merlin',
      'bricomart',
      'bauhaus',
      'aki',
      'bricodepot',
      'conforama',
      'maison du monde',
      'ferreteria',
      'toys r us',
      'juguettos',
      'imaginarium',
      'jugueteria',
      'casa del libro',
      'libreria',
      'papeleria',
      'abacus',
      'carlin',
      'tiendanimal',
      'kiwoko',
      'mascotas',
      'paypal',
      'tienda',
      'bazar',
      'mercadillo',
      'rastro',
    ],
  },
  {
    category: 'Plazos',
    keywords: [
      'prestamo',
      'financiacion',
      'fraccionado',
      'aplazado',
      'cuota prestamo',
      'klarna',
      'sequra',
      'aplazame',
      'clearpay',
      'scalapay',
      'cofidis',
      'cetelem',
      'oney',
      'creditea',
      'wizink',
    ],
  },
  {
    category: 'Ingresos',
    keywords: INCOME_KEYWORDS,
  },
];

/** Heurística para decidir el tipo de un importe positivo sin columna de tipo. */
export function looksLikeIncomeConcept(concept: string): boolean {
  const normalized = normalizeText(concept);
  if (!normalized) return false;
  const haystack = ` ${normalized} `;
  return INCOME_KEYWORDS.some((keyword) => keywordMatches(haystack, keyword));
}

/**
 * Compara una palabra clave con el texto normalizado. Las palabras de una sola
 * pieza admiten el plural habitual del extracto («Mcdonalds» frente a
 * «McDonald»); las de varias palabras se comparan como frase.
 */
function keywordMatches(haystack: string, keyword: string): boolean {
  const target = normalizeText(keyword);
  if (!target) return false;
  if (target.includes(' ')) return haystack.includes(` ${target} `);

  return haystack.split(' ').some((token) => {
    if (!token.startsWith(target)) return false;
    const rest = token.slice(target.length);
    if (rest === '') return true;
    // Los plurales del extracto («Mcdonalds») y las variantes de marca
    // («Comidanavidad» → «Comida») se aceptan sin abrir la puerta a
    // subcadenas cortas como «bar» dentro de «Barcelona».
    if (rest === 's' || rest === 'es') return target.length >= 4;
    return target.length >= 5;
  });
}

/**
 * Deduce una categoría del catálogo a partir del concepto del movimiento. Es
 * una heurística local: si no reconoce nada devuelve `null` para que el flujo
 * decida el respaldo. No inventa categorías ausentes del catálogo.
 *
 * El concepto se limpia primero (prefijo de la operación, tarjeta y ruido) para
 * comparar solo el comercio. Un ingreso conserva la categoría del comercio
 * cuando la devolución lo permite («Devolución… Cinesa» → Ocio) y, si no,
 * cae en «Ingresos».
 */
export function inferCategoryFromConcept(
  concept: string,
  categories: string[],
  type?: MovementType | null,
): string | null {
  const normalized = normalizeText(concept);
  if (!normalized) return null;

  const byName = new Map(categories.map((category) => [normalizeText(category), category]));
  const incomeCategory = byName.get('ingresos') ?? null;
  const haystack = ` ${normalized} `;

  if (
    type === 'income' &&
    STRONG_INCOME_KEYWORDS.some((keyword) => keywordMatches(haystack, keyword))
  ) {
    return incomeCategory;
  }

  const cleaned = cleanBankConcept(concept);
  const merchantHaystack = ` ${cleaned || normalized} `;

  const direct = categories.find((category) => {
    const name = normalizeText(category);
    if (type === 'expense' && name === 'ingresos') return false;
    return name.length >= 3 && name !== 'otros' && keywordMatches(merchantHaystack, name);
  });
  if (direct) return direct;

  for (const rule of CATEGORY_RULES) {
    if (rule.category === 'Ingresos' && type === 'expense') continue;
    const category = byName.get(normalizeText(rule.category));
    if (!category) continue;
    if (rule.keywords.some((keyword) => keywordMatches(merchantHaystack, keyword))) {
      return category;
    }
  }

  return type === 'income' ? incomeCategory : null;
}
