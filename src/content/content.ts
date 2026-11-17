/**
 * Single source of truth for catalogue content.
 *
 * Everything here was taken from inaura.co.in (homepage, /about-us/, /all-produuts/,
 * /contact-us/) on 18 Nov 2026, cross-checked against the printed product labels.
 * Items that need client confirmation are listed in /docs/VERIFY.md.
 *
 *  - `name` / `descriptor`: wording from the live /all-produuts/ page.
 *  - `format`: read off the physical label ("30 TABLETS" / "30 CAPSULES"). The live site
 *    says "Tablet · 60 count" on every card, which contradicts the labels → flagged.
 *  - `image`: null where the live site has no real photo of that product (placeholder,
 *    or a photo of a different product). We never fabricate packaging.
 */

export type CategoryId = 'daily' | 'bone' | 'brain' | 'metabolism' | 'heart' | 'immunity' | 'gut';

export interface Category { id: CategoryId; label: string; short: string }

export const categories: Category[] = [
  { id: 'daily', label: 'Daily Wellness & Multivitamins', short: 'Daily wellness' },
  { id: 'bone', label: 'Bone, Joint & Muscle Health', short: 'Bone & joint' },
  { id: 'brain', label: 'Brain, Stress & Sleep', short: 'Brain & sleep' },
  { id: 'metabolism', label: 'Metabolism, Blood Sugar & Weight', short: 'Metabolism' },
  { id: 'heart', label: 'Heart, Liver, Vision & Omega', short: 'Heart & liver' },
  { id: 'immunity', label: 'Immunity, Antioxidants & General Health', short: 'Immunity' },
  { id: 'gut', label: 'Gut Health', short: 'Gut health' },
];

export interface Product {
  slug: string;
  name: string;
  descriptor: string;
  cats: CategoryId[];
  format: string | null;
  /** Base name of the transparent cut-out in /images/products/{image}-{w}.webp */
  image: string | null;
  /** Label colour sampled from the product photograph, used for tinting. */
  tone: string;
}

export const products: Product[] = [
  // Daily wellness / multivitamins
  { slug: 'mens-multivitamin', name: 'Men’s Multivitamin', descriptor: 'Energy & immunity support', cats: ['daily'], format: '30 tablets', image: 'mens-multivitamin', tone: '#2C342C' },
  { slug: 'womens-multivitamin', name: 'Women’s Multivitamin', descriptor: 'Skin, bone & vitality', cats: ['daily'], format: '30 tablets', image: 'womens-multivitamin', tone: '#C9A39C' },
  { slug: 'giloy', name: 'Giloy', descriptor: 'Herbal immunity support', cats: ['daily', 'immunity'], format: '30 tablets', image: 'giloy', tone: '#63663A' },
  { slug: '50-plus-multivitamin', name: '50+ Multivitamin', descriptor: 'Healthy ageing support', cats: ['daily'], format: '30 tablets', image: '50-plus-multivitamin', tone: '#192D4E' },
  { slug: 'biotin', name: 'Biotin 10 mg', descriptor: 'Hair, skin & nails', cats: ['daily'], format: '30 tablets', image: 'biotin', tone: '#A1829F' },
  // Bone / joint / muscle
  { slug: 'calcium-d3-mg-zn', name: 'Calcium + Vitamin D3 + Magnesium + Zinc', descriptor: 'Bone density support', cats: ['bone'], format: '30 tablets', image: 'calcium-d3-mg-zn', tone: '#5486AB' },
  { slug: 'magnesium-glycinate', name: 'Magnesium Glycinate', descriptor: 'Sleep & muscle recovery', cats: ['bone'], format: null, image: null, tone: '#8E9A8A' },
  { slug: 'glucosamine-turmeric', name: 'Glucosamine + MSM + Chondroitin + Collagen + Turmeric', descriptor: 'Joint mobility support', cats: ['bone'], format: null, image: null, tone: '#B9912F' },
  { slug: 'collagen', name: 'Collagen Capsule', descriptor: 'Skin & joint strength', cats: ['bone'], format: '30 capsules', image: 'collagen', tone: '#59314F' },
  { slug: 'uc-ii', name: 'UC-II Joint Capsule', descriptor: 'Long-term joint comfort', cats: ['bone'], format: null, image: null, tone: '#7C8794' },
  { slug: 'glucosamine', name: 'Glucosamine + MSM + Chondroitin + Collagen', descriptor: 'Cartilage & flexibility care', cats: ['bone'], format: null, image: null, tone: '#A8AD96' },
  // Brain / stress / sleep
  { slug: 'ashwagandha', name: 'Ashwagandha Stress Support', descriptor: 'Stress & mood balance', cats: ['brain'], format: '30 tablets', image: 'ashwagandha', tone: '#CEB69B' },
  { slug: 'ginkgo', name: 'Ginkgo Biloba Brain Booster', descriptor: 'Memory & focus support', cats: ['brain'], format: '30 tablets', image: 'ginkgo', tone: '#404943' },
  { slug: 'alpha-lipoic-acid', name: 'Alpha Lipoic Acid', descriptor: 'Nerve & cell protection', cats: ['brain'], format: '30 capsules', image: 'alpha-lipoic-acid', tone: '#353146' },
  { slug: 'vitamin-b12', name: 'Vitamin B12 Methylcobalamin', descriptor: 'Energy & brain health', cats: ['brain'], format: '30 tablets', image: 'vitamin-b12', tone: '#893942' },
  // Metabolism / blood sugar / weight
  { slug: 'gymnema', name: 'Gymnema Sylvestre', descriptor: 'Blood sugar balance', cats: ['metabolism'], format: '30 capsules', image: 'gymnema', tone: '#859862' },
  { slug: 'cinnamon-berberine', name: 'Cinnamon + Berberine', descriptor: 'Metabolism & glucose support', cats: ['metabolism'], format: '30 capsules', image: 'cinnamon-berberine', tone: '#834828' },
  { slug: 'chromium-picolinate', name: 'Chromium Picolinate + Biotin', descriptor: 'Metabolic wellness support', cats: ['metabolism'], format: '30 capsules', image: 'chromium-picolinate', tone: '#0D2951' },
  { slug: 'fat-burner', name: 'Fat Burner', descriptor: 'Energy & fat metabolism', cats: ['metabolism'], format: '30 tablets', image: 'fat-burner', tone: '#163840' },
  // Heart / liver / vision / omega
  { slug: 'fish-oil', name: 'Fish Oil', descriptor: 'Heart & brain wellness', cats: ['heart'], format: null, image: null, tone: '#AA8D62' },
  { slug: 'coq10', name: 'CoQ10', descriptor: 'Cardiovascular energy support', cats: ['heart'], format: null, image: null, tone: '#9A6B4F' },
  { slug: 'lutein', name: 'Lutein Vision Support', descriptor: 'Eye & vision health', cats: ['heart'], format: '30 tablets', image: 'lutein', tone: '#1F5E66' },
  { slug: 'd3-k2', name: 'Vitamin D3 + K2', descriptor: 'Bone & heart support', cats: ['heart'], format: '30 tablets', image: 'd3-k2', tone: '#D8C094' },
  { slug: 'milk-thistle', name: 'Milk Thistle', descriptor: 'Liver detox support', cats: ['heart'], format: '30 capsules', image: 'milk-thistle', tone: '#4E4667' },
  // Immunity / antioxidants / general health
  { slug: 'zinc-grape-seed', name: 'Zinc + Grape Seed Extract', descriptor: 'Daily immune defence', cats: ['immunity'], format: '30 tablets', image: 'zinc-grape-seed', tone: '#176770' },
  { slug: 'multimineral', name: 'Multimineral', descriptor: 'Complete nutritional balance', cats: ['immunity'], format: '30 tablets', image: 'multimineral', tone: '#513365' },
  { slug: 'vitamin-c-zinc', name: 'Vitamin C + Zinc', descriptor: 'Antioxidant & immunity support', cats: ['immunity'], format: '30 tablets', image: 'vitamin-c-zinc', tone: '#84A893' },
  { slug: 'iron-folic-acid', name: 'Iron + Folic Acid', descriptor: 'Energy & haemoglobin support', cats: ['immunity'], format: '30 tablets', image: 'iron-folic-acid', tone: '#51100F' },
  { slug: 'turmeric-curcumin', name: 'Turmeric Curcumin', descriptor: 'Inflammation & immunity care', cats: ['immunity'], format: '30 capsules', image: 'turmeric-curcumin', tone: '#B9912F' },
  // Gut health
  { slug: 'probiotic', name: 'Probiotic 50 Billion CFU', descriptor: 'Digestion & gut balance', cats: ['gut'], format: '30 capsules', image: 'probiotic', tone: '#586440' },
];

/**
 * Ingredient stories. Botanical facts only — no health or efficacy claims.
 * `powder` is the art-directed colour of the WebGL macro powder scene.
 */
export interface Ingredient {
  name: string; latin: string; part: string; text: string;
  usedIn: string; jar: string; powder: [number, number, number];
}

const hex = (h: string): [number, number, number] => {
  const n = parseInt(h.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

export const ingredients: Ingredient[] = [
  { name: 'Ashwagandha', latin: 'Withania somnifera', part: 'Root', jar: 'ashwagandha', powder: hex('#B49A78'),
    text: 'A root long valued in Ayurvedic tradition, typically supplied as a fine root powder or a standardised extract.', usedIn: 'Ashwagandha Stress Support' },
  { name: 'Turmeric', latin: 'Curcuma longa', part: 'Rhizome', jar: 'turmeric-curcumin', powder: hex('#C08F1E'),
    text: 'The golden rhizome takes its colour from curcuminoids, the compounds turmeric extracts are commonly standardised to.', usedIn: 'Turmeric Curcumin' },
  { name: 'Cinnamon & Berberine', latin: 'Cinnamomum · Berberis', part: 'Bark · Alkaloid', jar: 'cinnamon-berberine', powder: hex('#7E4426'),
    text: 'Cinnamon is the dried inner bark of Cinnamomum trees. Berberine is an alkaloid found in plants such as barberry.', usedIn: 'Cinnamon + Berberine' },
  { name: 'Giloy', latin: 'Tinospora cordifolia', part: 'Stem', jar: 'giloy', powder: hex('#66703F'),
    text: 'A climbing shrub native to the Indian subcontinent, whose stem is a staple of traditional Ayurvedic preparations.', usedIn: 'Giloy' },
  { name: 'Ginkgo', latin: 'Ginkgo biloba', part: 'Leaf', jar: 'ginkgo', powder: hex('#7D8344'),
    text: 'The leaf of one of the oldest living tree species, most often supplied as a dried, standardised leaf extract.', usedIn: 'Ginkgo Biloba Brain Booster' },
  { name: 'Milk Thistle', latin: 'Silybum marianum', part: 'Seed', jar: 'milk-thistle', powder: hex('#5C5266'),
    text: 'A flowering thistle whose seeds contain silymarin, the flavonolignan complex its extracts are measured by.', usedIn: 'Milk Thistle' },
];

/** The process exactly as published on the live homepage. */
export const processSteps = [
  { title: 'Brief', text: 'You share your concept, target SKU count and market.', material: 'Plaster & light', mode: 'light' },
  { title: 'Quote', text: 'We respond with a formula match, MOQ, lead time and pricing.', material: 'Glass', mode: 'glass' },
  { title: 'Sample', text: 'Pre-production samples are shipped for your sign-off, with a full COA.', material: 'Powder', mode: 'powder' },
  { title: 'Manufacture', text: 'The production run is batch-stamped and lab-tested.', material: 'Stainless steel', mode: 'steel' },
  { title: 'Dispatch', text: 'Packed, labelled and shipped, ready for your shelves.', material: 'Finished goods', mode: 'dispatch' },
] as const;

export const contact = {
  phoneDisplay: '+91 98141 05639',
  phoneHref: 'tel:+919814105639',
  email: 'guptamanav99@yahoo.com',
};
