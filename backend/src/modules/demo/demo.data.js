// Sample catalogue for the public demo. Pictures are generated SVG files uploaded to
// Appwrite, so the demo needs no image assets and no licences. The colours below are
// file content, not UI styling, hence the design-ok markers for the token checker.

const SOIL = "#8a5a3c"; // design-ok: pot colour inside a generated image file
const TRUNK = "#7a4f33"; // design-ok: same

const FLOWER = (petal, center) =>
  [0, 60, 120, 180, 240, 300]
    .map((a) => `<ellipse cx="200" cy="140" rx="34" ry="62" fill="${petal}" transform="rotate(${a} 200 200)"/>`)
    .join("") + `<circle cx="200" cy="200" r="34" fill="${center}"/>`;

const PLANT = (leaf) =>
  `<path d="M200 250 C140 210 120 140 150 90 C190 130 205 190 200 250Z" fill="${leaf}"/>
   <path d="M200 250 C260 210 280 140 250 90 C210 130 195 190 200 250Z" fill="${leaf}" opacity=".85"/>
   <path d="M200 250 C185 190 190 120 200 70 C210 120 215 190 200 250Z" fill="${leaf}" opacity=".7"/>
   <path d="M140 250 H260 L245 330 H155Z" fill="${SOIL}"/>`;

const TREE = (crown) =>
  `<path d="M200 60 L285 190 H115Z" fill="${crown}"/>
   <path d="M200 120 L300 270 H100Z" fill="${crown}" opacity=".85"/>
   <rect x="185" y="270" width="30" height="50" rx="4" fill="${TRUNK}"/>`;

const SVG_OPEN = '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400">'; // design-ok: image file, not markup

const picture = (from, to, art) =>
  `${SVG_OPEN}<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient></defs>` +
  `<rect width="400" height="400" fill="url(#g)"/>${art}</svg>`;

export const DEMO_CATEGORIES = ["Gullar", "Xona oʻsimliklari", "Daraxtlar"];

export const DEMO_PRODUCTS = [
  {
    title: "Qizil atirgul",
    description: "Uzun poyali Gollandiya atirguli. Guldasta va sovgʻa uchun.",
    category: "Gullar",
    price: 45000,
    size: "60 sm",
    stock: 120,
    discountPercent: 10,
    svg: picture("#ffe4e6", "#fecdd3", FLOWER("#e11d48", "#9f1239")), // design-ok
  },
  {
    title: "Oq lola",
    description: "Bahorgi lola, 10 donalik bogʻlamda.",
    category: "Gullar",
    price: 30000,
    size: "40 sm",
    stock: 80,
    svg: picture("#f1f5f9", "#e2e8f0", FLOWER("#ffffff", "#facc15")), // design-ok
  },
  {
    title: "Pushti piyon",
    description: "Yirik, xushboʻy piyon. Faqat mavsumda.",
    category: "Gullar",
    price: 55000,
    size: "50 sm",
    stock: 0,
    isActive: false,
    svg: picture("#fdf2f8", "#fbcfe8", FLOWER("#ec4899", "#fde047")), // design-ok
  },
  {
    title: "Monstera",
    description: "Katta, oʻyiq bargli xona oʻsimligi. Yarim soya yoqadi.",
    category: "Xona oʻsimliklari",
    price: 180000,
    size: "80 sm",
    stock: 14,
    svg: picture("#ecfdf5", "#a7f3d0", PLANT("#047857")), // design-ok
  },
  {
    title: "Sansevieriya",
    description: "Kam suv talab qiladigan, havoni tozalovchi oʻsimlik.",
    category: "Xona oʻsimliklari",
    price: 95000,
    size: "50 sm",
    stock: 25,
    svg: picture("#f7fee7", "#d9f99d", PLANT("#4d7c0f")), // design-ok
  },
  {
    title: "Archa",
    description: "Yangi yil uchun tirik archa, tuvakda.",
    category: "Daraxtlar",
    price: 350000,
    size: "1.5 m",
    stock: 6,
    svg: picture("#eff6ff", "#bfdbfe", TREE("#166534")), // design-ok
  },
  {
    title: "Olma koʻchati",
    description: "Ikki yillik payvandlangan koʻchat, «Semerenko» navi.",
    category: "Daraxtlar",
    price: 60000,
    size: "1.2 m",
    stock: 40,
    discountPercent: 15,
    svg: picture("#fefce8", "#fde68a", TREE("#15803d")), // design-ok
  },
];
