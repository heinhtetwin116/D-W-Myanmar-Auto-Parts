/**
 * Website-facing groups mapped to existing ERPNext Item Group names.
 * Unlisted Item Groups are intentionally classified as "other".
 */
export const ITEM_GROUP_CATEGORY_MAP = {
  engine: [
    "Engine Mounting",
    "Exhaust",
    "Fuel Filter",
    "Gasket",
    "Manifold",
    "Oil Seal",
    "Piston boot",
    "Tensioner Pulley",
    "Thermostat (SEAL)",
    "Valve Cover Gasket",
    "Water Inlet",
    "Water Pipe",
    "Nozzle Tube",
    "Ignition",
    "Radiator",
  ],
  brakes: [
    "Brake Master Cylinder",
    "Brake Washer",
    "Brake Wheel Cylinder",
    "Disc Brake Piston",
    "Fusan Toko Shoe",
    "Hoku Brake Shoe",
    "Seiken",
    "Shoe Clip",
    "U Pad",
  ],
  suspension: [
    "Arm Bushing",
    "Boot",
    "CV Boot Clamp",
    "CV Joint",
    "Joint Ball (GMG)",
    "King Pin Kit",
    "Link",
    "Shock Absorber",
    "Spring Bumber & Shock Absorber Boot",
    "Stabilizer Rubber",
    "Steering Gear",
    "Steering Pump",
    "Strut Mounting",
    "Suspension Arm",
    "Upper & Lower (Control) Arm",
    "HLC (TIE Rod-Ball Joint)",
  ],
} as const;

/**
 * ERPNext groups that should not appear as standalone website categories.
 * This only hides them from the category list; it does not remove products.
 */
export const HIDDEN_ITEM_GROUP_NAMES = [
  "All Item Groups",
  "BYD ATTO 3",
  "GLADE",
  "Hi-Q",
  "High End",
  "JT",
  "KORPER BESONDERS",
  "MAX",
  "NOK",
  "Refer brand",
  "Seiken",
  "Sparko",
] as const;

/**
 * Item Groups whose OEM numbers must stay hidden on the public website.
 * Names are based on the supplied ERPNext Item export.
 */
export const HIDDEN_OEM_ITEM_GROUP_NAMES = [
  "Boot",
  "Spring Bumber & Shock Absorber Boot",
  "DCIF",
  "Exhaust",
  "Exhaust Mouting",
  "Nozzle Tube",
  "Pin",
  "Pin Boot",
  "Radiator",
  "T-Pipe",
  "T-Pipe Price",
] as const;

const normalizeItemGroupName = (name: string) =>
  name.trim().replace(/\s+/g, " ").toLowerCase();

export function shouldHideOemForItemGroup(itemGroup: string): boolean {
  const normalizedGroup = normalizeItemGroupName(itemGroup);
  return HIDDEN_OEM_ITEM_GROUP_NAMES.some(
    (name) => normalizeItemGroupName(name) === normalizedGroup,
  );
}

export type ItemGroupCategory = keyof typeof ITEM_GROUP_CATEGORY_MAP | "other";
export const ITEM_GROUP_CATEGORY_KEYS = [
  "engine",
  "brakes",
  "suspension",
  "other",
] as const;

export function itemGroupNamesForCategory(
  category: Exclude<ItemGroupCategory, "other">,
): string[] {
  return [...ITEM_GROUP_CATEGORY_MAP[category]];
}

export function itemGroupCategoryForName(
  name: string,
): Exclude<ItemGroupCategory, "other"> | null {
  for (const [category, names] of Object.entries(ITEM_GROUP_CATEGORY_MAP)) {
    if ((names as readonly string[]).includes(name)) {
      return category as Exclude<ItemGroupCategory, "other">;
    }
  }
  return null;
}
