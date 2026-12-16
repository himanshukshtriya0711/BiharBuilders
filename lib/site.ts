export const site = {
  name: "Bihar Builders",
  /**
   * Fill these in before launch. Anything left empty is shown on the page as
   * "To be added", and the enquiry form falls back to copying the brief.
   * whatsapp: digits only with country code, for example 91XXXXXXXXXX.
   */
  contact: { phone: "", whatsapp: "", email: "", address: "" },
};

export type Service = "Architecture" | "Construction" | "Interior design";

export const services: { name: string; line: string; types: string[] }[] = [
  {
    name: "Architecture",
    line: "Concepts, building layouts, floor plans, spatial planning and 3D views.",
    types: ["Residential", "Shopping malls", "Hotels", "Hospitals", "Schools"],
  },
  {
    name: "Construction",
    line: "Foundations, structure, walls, slabs, facades and finishing.",
    types: ["Residential", "Shopping malls", "Hotels", "Hospitals", "Schools", "Industrial"],
  },
  {
    name: "Interior design",
    line: "Space planning, lighting, furniture, materials and flooring.",
    types: ["Residential", "Retail", "Hotels", "Hospitals", "Schools", "Gyms"],
  },
];

const A: Service = "Architecture";
const C: Service = "Construction";
const I: Service = "Interior design";

export const sectors: { name: string; img: string; alt: string; does: Service[]; pos?: string }[] = [
  { name: "Residential", img: "/images/sector-residential.jpg", alt: "White two-storey house with a timber soffit beside a pool", does: [A, C, I] },
  { name: "Shopping malls", img: "/images/sector-mall.jpg", alt: "Mall atrium with curved balconies and a lit ceiling", does: [A, C] },
  { name: "Hotels", img: "/images/sector-hotel.jpg", alt: "Hotel pavilion lit at dusk across a pool", does: [A, C, I] },
  { name: "Hospitals", img: "/images/sector-hospital.jpg", alt: "Glass-fronted hospital block and entrance canopy", does: [A, C, I], pos: "70% 50%" },
  { name: "Schools", img: "/images/sector-school.jpg", alt: "Brick campus building with a wide glazed entrance", does: [A, C, I] },
  { name: "Industrial", img: "/images/sector-industrial.jpg", alt: "Aisle between tall racking in a warehouse", does: [C] },
  { name: "Retail", img: "/images/sector-retail.jpg", alt: "Blue shopfront with lamps in the windows", does: [I] },
  { name: "Gyms", img: "/images/sector-gym.jpg", alt: "Bright gym floor with machines and free weights", does: [I] },
];

export const rooms: { name: string; line: string; img: string; alt: string; pos?: string }[] = [
  { name: "Living rooms", line: "Light, storage and seating planned around how the family uses the room.", img: "/images/room-living.jpg", alt: "Open living room with a white sofa, oak wall and glass doors" },
  { name: "Hotel suites", line: "Finishes that photograph well and survive daily housekeeping.", img: "/images/room-hotel.jpg", alt: "Hotel suite with a low timber bed and a wide window" },
  { name: "Retail floors", line: "Fixtures, lighting and routes that keep the product in front.", img: "/images/room-retail.jpg", alt: "Clothing store wall with pipe rails and shelves" },
  { name: "Hospital rooms", line: "Clean lines, washable surfaces and clear space around the bed.", img: "/images/room-hospital.jpg", alt: "White treatment room with a surgical light" },
  { name: "Learning spaces", line: "Daylight, acoustics and furniture that moves with the class.", img: "/images/room-school.jpg", alt: "School library with full-height glazing and round tables" },
  { name: "Gyms", line: "Equipment zones, flooring and lighting set out before the first machine arrives.", img: "/images/room-gym-floor.jpg", alt: "Black and white view of a gym with benches and cardio machines by tall windows" },
];

export const concepts: { name: string; type: string; line: string; img: string; alt: string; pos?: string }[] = [
  { name: "Finned pavilion", type: "Commercial", line: "The building from the top of this page: four levels behind a screen of white fins, with the lobby on the centre line.", img: "/images/render-dusk.jpg", alt: "Rendered four-storey building with white fins, lit at dusk" },
  { name: "Pool villa", type: "Residential", line: "Stacked white volumes, deep terraces and glass that opens onto water.", img: "/images/concept-villa.jpg", alt: "White modern villa with terraces and a pool" },
  { name: "Waterside hotel", type: "Hospitality", line: "Guest rooms in one long facade, with every public space facing the pool.", img: "/images/concept-hotel.jpg", alt: "White hotel facade lit at dusk behind a long pool" },
  { name: "Glass court", type: "Retail and offices", line: "Curved and folded curtain walls around a shared open court.", img: "/images/concept-commercial.jpg", alt: "Looking up at curved and folded blue glass facades", pos: "50% 62%" },
];
