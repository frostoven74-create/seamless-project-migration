import type { Category } from "./pilot";

/**
 * Demonstration scenarios for the Ripple Engine.
 *
 * Every preset is an ILLUSTRATIVE problem description written for a presentation. It is not a
 * report from a real school and it contains no measured results: the preset only fills the fields
 * a person would otherwise type, and the existing pilot analysis then runs on it unchanged.
 * Numbers that appear in the scenario (budget, duration, people in scope) are planning inputs the
 * visitor can edit, never findings.
 */
export type Preset = {
  id: string;
  categoryId: Category["id"];
  /** Short label for the picker. */
  label: string;
  /** One line naming the setting, shown under the label. */
  setting: string;
  problem: string;
  place: string;
  affected: string;
  conditions: string;
  resources: string;
  /** Indices into the category's own root-cause list, so a preset never invents a cause. */
  causes: number[];
  /** The pilot option this scenario is built around. */
  interventionId: string;
  /** Planning inputs for the scenario step — editable, never presented as findings. */
  scenario: {
    budget: number;
    currency: string;
    months: number;
    beneficiaries: number;
    scalePct: number;
  };
};

export const PRESETS: Preset[] = [
  /* ---------------- Water consumption and leakage · 4 ---------------- */
  {
    id: "water-school-leak",
    categoryId: "water",
    label: "Water leakage in school pipelines",
    setting: "School · washrooms and pipework",
    problem:
      "Water is being lost from leaking pipes and cisterns at the school. The main meter keeps moving after the building closes, two cisterns refill on their own overnight and the caretaker can hear running water inside the wall of block B.",
    place: "Riverside Primary (illustrative)",
    affected: "About 620 students and 45 staff",
    conditions:
      "Two weeks of meter readings show continuous night-time use. Pupils report low pressure at the top-floor taps. No leak survey has been carried out.",
    resources:
      "Caretaker 4 h per week, an eco-club of 12 students, a small maintenance budget held by the school office.",
    causes: [0, 1, 2],
    interventionId: "leak-repair",
    scenario: { budget: 1200, currency: "USD", months: 4, beneficiaries: 665, scalePct: 100 },
  },
  {
    id: "water-household-use",
    categoryId: "water",
    label: "Excessive water use in households",
    setting: "Neighbourhood · 40 households",
    problem:
      "Households in the pilot neighbourhood use far more water than comparable homes nearby. Long showers, taps left running while washing up and toilets that never stop refilling are the visible habits, and nobody knows what a normal weekly figure looks like.",
    place: "Pilot neighbourhood, 40 households (illustrative)",
    affected: "About 180 residents across 40 households",
    conditions:
      "Most homes have a meter but no one reads it regularly. Two families have already reported a leaking toilet. There is no shared baseline.",
    resources:
      "Two community volunteers, the local water office's billing data, and a Saturday morning slot at the community centre.",
    causes: [1, 2, 3],
    interventionId: "aerators",
    scenario: { budget: 800, currency: "USD", months: 6, beneficiaries: 180, scalePct: 100 },
  },
  {
    id: "water-irrigation",
    categoryId: "water",
    label: "Inefficient irrigation systems",
    setting: "School grounds · garden and field",
    problem:
      "The school garden and sports field are watered by hand and with sprinklers that run through the hottest part of the day. Large areas are overwatered while beds near the wall stay dry, and the tap is often left running between tasks.",
    place: "School garden and field (illustrative)",
    affected: "Garden club of 25 students, 3 grounds staff",
    conditions:
      "Watering happens at midday in term time. There is no timer, no rain sensor and no record of how much the garden uses separately from the building.",
    resources:
      "Grounds staff 3 h per week, garden club, a rainwater tank already installed but not connected.",
    causes: [0, 2, 3],
    interventionId: "rainwater",
    scenario: { budget: 1500, currency: "USD", months: 5, beneficiaries: 700, scalePct: 100 },
  },
  {
    id: "water-public-facilities",
    categoryId: "water",
    label: "Water wastage in public facilities",
    setting: "Public facilities · sports pavilion and toilets",
    problem:
      "The public sports pavilion and its toilets waste water every weekend: taps are left running, a urinal flush runs continuously and cleaning uses hoses instead of buckets. The facility has no sub-meter, so the loss is invisible on the utility bill.",
    place: "Community sports pavilion (illustrative)",
    affected: "Around 300 visitors each weekend, 6 cleaning staff",
    conditions:
      "One combined meter serves the pavilion and the adjacent park. Staff report the flush 'has always run'. No maintenance log exists.",
    resources: "Facilities officer 2 h per week, cleaning contractor, park maintenance budget.",
    causes: [0, 1, 3],
    interventionId: "water-audit",
    scenario: { budget: 600, currency: "USD", months: 3, beneficiaries: 300, scalePct: 100 },
  },

  /* ---------------- Electricity consumption · 3 ---------------- */
  {
    id: "energy-schools",
    categoryId: "energy",
    label: "Excessive electricity use in schools",
    setting: "School · classrooms and corridors",
    problem:
      "Electricity use at the school stays high long after lessons end. Corridor and yard lights are on all night, classroom lights and projectors are left running at break, and nobody can say which building uses the most because there is only one meter.",
    place: "Northgate Secondary (illustrative)",
    affected: "About 900 students and 70 staff",
    conditions:
      "The bill is paid centrally and never reviewed with staff. The last lamp replacement used whatever was in stock. No sub-metering exists.",
    resources:
      "Site manager 3 h per week, student council, the finance office's last 12 months of bills.",
    causes: [0, 1, 2],
    interventionId: "led",
    scenario: { budget: 4000, currency: "USD", months: 6, beneficiaries: 970, scalePct: 100 },
  },
  {
    id: "energy-streetlights",
    categoryId: "energy",
    label: "Streetlights operating unnecessarily",
    setting: "Neighbourhood · residential streets",
    problem:
      "Streetlights along three residential streets stay lit through the morning and some flicker all night. Residents report that the timer has not been adjusted for years, and the same lamps have never been replaced with efficient units.",
    place: "Three residential streets (illustrative)",
    affected: "About 240 households",
    conditions:
      "The lighting circuit is on a single timer controlled by the municipality. No one has logged which lamps fail. Residents have complained twice.",
    resources:
      "Municipal lighting contractor, two resident volunteers, council maintenance schedule.",
    causes: [0, 1, 3],
    interventionId: "led",
    scenario: { budget: 6000, currency: "USD", months: 8, beneficiaries: 240, scalePct: 100 },
  },
  {
    id: "energy-buildings",
    categoryId: "energy",
    label: "Inefficient building energy systems",
    setting: "Public building · heating, cooling and controls",
    problem:
      "A public building runs its heating and cooling at the same time in spring, and the ventilation plant starts hours before anyone arrives. There are no room-level controls, so opening a window is the only way to cool a room.",
    place: "Community library building (illustrative)",
    affected: "Around 400 daily visitors, 12 staff",
    conditions:
      "The building management system was installed years ago and is not maintained. Staff override it manually. No energy review has been done since installation.",
    resources: "Building manager 4 h per week, facilities contractor, one year of utility bills.",
    causes: [1, 2, 3],
    interventionId: "switch-off",
    scenario: { budget: 3500, currency: "USD", months: 6, beneficiaries: 400, scalePct: 100 },
  },

  /* ---------------- Food waste · 3 ---------------- */
  {
    id: "food-school-cafeteria",
    categoryId: "food",
    label: "Uneaten food in school cafeterias",
    setting: "School · cafeteria",
    problem:
      "A large share of the food served at lunch is thrown away untouched. Portions are the same for every age group, the queue closes before second servings are offered, and there is no record of what comes back on the plates.",
    place: "Central High cafeteria (illustrative)",
    affected: "About 750 students, 14 kitchen staff",
    conditions:
      "Service is 11:30–13:00. Waste goes in with general refuse, so nobody knows its weight. Students say portions are too large for younger year groups.",
    resources: "Catering manager 2 h per week, three student volunteers, kitchen scales.",
    causes: [0, 1, 3],
    interventionId: "plate-audit",
    scenario: { budget: 700, currency: "USD", months: 5, beneficiaries: 764, scalePct: 100 },
  },
  {
    id: "food-household",
    categoryId: "food",
    label: "Household food wastage",
    setting: "Neighbourhood · 30 households",
    problem:
      "Households throw away food every week: bread and fruit go stale before they are eaten, leftovers are not reused and shopping is done without a plan. Nobody weighs what is discarded, so the scale of the habit is invisible.",
    place: "Pilot households (illustrative)",
    affected: "About 110 residents across 30 households",
    conditions:
      "Weekly shop is done in one trip. Most homes have a fridge but no consistent storage routine. There is no surplus-sharing arrangement.",
    resources:
      "Community volunteers, the residents' association WhatsApp group, kitchen scales for a two-week audit.",
    causes: [1, 2, 3],
    interventionId: "share-table",
    scenario: { budget: 450, currency: "USD", months: 4, beneficiaries: 110, scalePct: 100 },
  },
  {
    id: "food-restaurants",
    categoryId: "food",
    label: "Food waste at restaurants",
    setting: "Local restaurants · three kitchens",
    problem:
      "Three local restaurants discard prepared food at the end of service because portions are fixed and surplus is not offered for redistribution. Kitchen staff have no weighing routine, and edible surplus goes into general waste.",
    place: "Three partner restaurants (illustrative)",
    affected: "Around 1,200 covers a week, 22 kitchen staff",
    conditions:
      "Service ends at 22:00. Surplus is binned at close. There is no cold-chain handover agreement with any food bank.",
    resources:
      "Restaurant managers, one refrigeration unit, a local food-sharing charity willing to collect.",
    causes: [0, 2, 3],
    interventionId: "compost",
    scenario: { budget: 900, currency: "USD", months: 5, beneficiaries: 1200, scalePct: 100 },
  },

  /* ---------------- Plastic consumption · 3 ---------------- */
  {
    id: "plastic-schools",
    categoryId: "plastic",
    label: "Single-use plastic in schools",
    setting: "School · canteen and events",
    problem:
      "Single-use bottles, cutlery and wrapping fill the school bins every day. There is no refill point, the canteen sells bottled water, and every event buys disposable cups because washing up is nobody's job.",
    place: "Hillcrest Primary (illustrative)",
    affected: "About 540 students and 38 staff",
    conditions:
      "Bins are emptied daily and general waste is collected twice a week. No waste audit has counted the plastic fraction. A water fountain exists but is not maintained.",
    resources: "Eco-club of 15 students, caretaker 2 h per week, canteen manager.",
    causes: [0, 1, 3],
    interventionId: "refill",
    scenario: { budget: 1100, currency: "USD", months: 5, beneficiaries: 578, scalePct: 100 },
  },
  {
    id: "plastic-packaging",
    categoryId: "plastic",
    label: "Plastic packaging waste",
    setting: "Public building · supplies and deliveries",
    problem:
      "Deliveries to the building arrive wrapped in several layers of plastic. Stationery, cleaning products and catering supplies each come in their own packaging, and none of it is separated, so the general waste bin is full within two days.",
    place: "Civic services building (illustrative)",
    affected: "Around 200 staff and 500 weekly visitors",
    conditions:
      "Procurement is centralised and specifies no packaging requirements. Waste is collected together. No supplier has been asked to reduce packaging.",
    resources:
      "Procurement officer 3 h per week, cleaning supervisor, waste contractor's collection data.",
    causes: [1, 2, 3],
    interventionId: "procurement",
    scenario: { budget: 500, currency: "USD", months: 6, beneficiaries: 700, scalePct: 100 },
  },
  {
    id: "plastic-waterways",
    categoryId: "plastic",
    label: "Plastic pollution in local waterways",
    setting: "Local river · riverside streets",
    problem:
      "Plastic bottles, bags and food wrapping collect along a stretch of the local river. Litter from nearby streets and an event space reaches the water through two drains, and there are no bins along the riverside path.",
    place: "Riverside path, 1.2 km stretch (illustrative)",
    affected: "Residents of three streets, riverside walkers",
    conditions:
      "Two drains discharge directly to the river. The last clean-up was unrecorded. Bins were removed after repeated damage.",
    resources:
      "River group of 20 volunteers, the council's drainage team, two local businesses willing to sponsor bins.",
    causes: [0, 2, 3],
    interventionId: "reusables",
    scenario: { budget: 1300, currency: "USD", months: 6, beneficiaries: 600, scalePct: 100 },
  },

  /* ---------------- Waste segregation · 2 ---------------- */
  {
    id: "waste-school-segregation",
    categoryId: "waste",
    label: "Improper waste segregation in schools",
    setting: "School · classrooms and yard",
    problem:
      "Recyclables and food waste go into the same bins at school. Bins are not labelled, cleaners empty everything together, and the collection contractor takes one mixed load each week, so any separation pupils attempt is undone by the end of the day.",
    place: "St. Aidan's School (illustrative)",
    affected: "About 680 students, 42 staff, 5 cleaners",
    conditions:
      "Two general bins per corridor. No food-waste collection. Cleaning happens after lessons with a single trolley.",
    resources:
      "Facilities manager 3 h per week, student council, the waste contractor's current schedule.",
    causes: [0, 1, 2],
    interventionId: "bins",
    scenario: { budget: 1400, currency: "USD", months: 5, beneficiaries: 727, scalePct: 100 },
  },
  {
    id: "waste-household-mixed",
    categoryId: "waste",
    label: "Mixed household waste disposal",
    setting: "Neighbourhood · 50 households",
    problem:
      "Households put everything into one bag: food, plastic, paper and glass. The building's collection point has one container, no labels and no schedule that residents can rely on, so even willing households have nowhere to separate waste.",
    place: "Apartment block, 50 households (illustrative)",
    affected: "About 160 residents",
    conditions:
      "One shared container emptied twice a week. Recycling is collected separately by the municipality but few residents know the day. No composting exists.",
    resources:
      "Building committee of 4 residents, municipal recycling service, caretaker 2 h per week.",
    causes: [1, 2, 3],
    interventionId: "recycling-partner",
    scenario: { budget: 750, currency: "USD", months: 5, beneficiaries: 160, scalePct: 100 },
  },
];

export function presetsFor(categoryId: Category["id"] | string): Preset[] {
  return PRESETS.filter((p) => p.categoryId === categoryId);
}

export function getPreset(id: string | undefined): Preset | undefined {
  if (!id) return undefined;
  return PRESETS.find((p) => p.id === id);
}
