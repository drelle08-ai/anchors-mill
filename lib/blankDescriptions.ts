/**
 * Product copy for each blank garment + brand, keyed by "garment|brand" (lowercased).
 * Source: the owners' "Blank descriptions" sheet, written from manufacturer specs.
 * Shown on each Shop product page. Blanks without an entry show no description.
 */
export const BLANK_DESCRIPTIONS: Record<string, string> = {
  "t-shirt|bella canvas": "Bella+Canvas 3001C unisex tee in 4.2 oz, 100% Airlume combed and ring-spun cotton. Lightweight and breathable, with a soft feel and a relaxed unisex fit.",
  "t-shirt|comfort colors": "Comfort Colors 1717 heavyweight tee in 6.1 oz, 100% ring-spun cotton. Garment-dyed and pre-shrunk for a soft, lived-in feel, with a relaxed fit and a double-needle collar.",
  "t-shirt|gildan": "Gildan G200 Ultra Cotton tee in 6 oz, 100% US cotton. Pre-shrunk with a standard straight fit and a double-needle crewneck. A classic everyday tee.",
  "t-shirt|next level apparel": "Next Level 3600 unisex tee in 100% cotton. Soft and lightweight with a classic fit, pre-laundered to help limit shrinkage.",
  "t-shirt|port & company": "Port & Company PC61 Essential tee in 6.1 oz, 100% preshrunk cotton. A heavyweight tee with a cover-seamed neck and shoulder-to-shoulder taping for durability and shape.",
  "t-shirt|shaka wear": "Shaka Wear 6 oz Active short-sleeve crewneck tee in 100% USA cotton (heather gray is 90% cotton / 10% polyester; charcoal, safety green and lime are 50% cotton / 50% polyester). Double-needle sleeves and hem, non-topstitched collar, forward shoulder seam and tear-away label.",
  "t-shirt|shaka wear active": "Shaka Wear 6 oz Active short-sleeve crewneck tee in 100% USA cotton (heather gray is 90% cotton / 10% polyester; charcoal, safety green and lime are 50% cotton / 50% polyester). Double-needle sleeves and hem, non-topstitched collar, forward shoulder seam and tear-away label.",
  "t-shirt|shaka wear super max": "Shaka Wear 7.5 oz Max Heavyweight tee in 100% USA cotton (16 singles). A thick, durable fabric with a slightly oversized fit through the chest and length.",
  "long sleeve|port & company": "Port & Company PC61LS Long Sleeve Essential tee in 6.1 oz, 100% soft-spun cotton. Rib knit collar, shoulder-to-shoulder back neck tape and a tear-away label.",
  "long sleeve|shaka wear": "Shaka Wear 6 oz Active long-sleeve tee in 100% USA cotton (heather gray is 90% cotton / 10% polyester; charcoal and safety green are 50% cotton / 50% polyester). Classic fit with a forward-thrusted shoulder seam, 7/8 seamless non-topstitched collar, shoulder-to-shoulder neck tape, double-needle sleeves and hem, and a tear-away label.",
  "long sleeve|shaka wear active": "Shaka Wear 6 oz Active long-sleeve tee in 100% USA cotton (heather gray is 90% cotton / 10% polyester; charcoal and safety green are 50% cotton / 50% polyester). Classic fit with a forward-thrusted shoulder seam, 7/8 seamless non-topstitched collar, shoulder-to-shoulder neck tape, double-needle sleeves and hem, and a tear-away label.",
  "long sleeve|bella canvas": "Bella+Canvas 3511 unisex 6 oz heavyweight long sleeve tee, 100% Airlume combed and ring-spun cotton (Athletic Heather is 90% cotton / 10% polyester). A boxier, relaxed fit with a drop shoulder and side seams, and a tear-away label.",
  "long sleeve|gildan": "Gildan G240 Ultra Cotton long sleeve tee in 6 oz, 100% preshrunk US cotton (Sport Grey is 90% cotton / 10% polyester; Dark Heather and safety colors are 50% cotton / 50% polyester). Classic fit with double-needle stitching, a rib collar, taped shoulders and ribbed cuffs.",
  "long sleeve|shaka wear super max": "Shaka Wear 7.5 oz Max Heavyweight long-sleeve tee in 100% USA cotton (16 singles) with a 3.5% Lycra rib collar. Oversized, relaxed fit with a thick mock-neck collar and dropped shoulders. Heavyweight, durable fabric with a smooth finish for printing.",
  "sweatshirt|gildan": "Gildan G180 Heavy Blend crewneck sweatshirt in 8 oz, 50% cotton / 50% polyester fleece. Classic fit with set-in sleeves and double-needle stitching throughout. Pill-resistant yarn gives a soft, smooth surface for printing.",
  "hoodie|gildan": "Gildan G185 Heavy Blend hooded sweatshirt in 8 oz, 50% cotton / 50% polyester fleece. Classic fit with a double-lined hood, color-matched drawcord and pouch pocket. Ribbing with spandex for stretch and recovery, and pill-resistant fabric.",
  "hoodie|port & company": "Port & Company PC78H Core Fleece pullover hoodie in 7.8 oz, 50% cotton / 50% polyester fleece. Air-jet yarn gives a softer, pill-resistant finish.",
  "hoodie|shaka wear fleece": "Shaka Wear 12 oz heavyweight fleece pullover in a 60% cotton / 40% polyester blend. Heavyweight cuffs and a kangaroo pocket.",
}

/** Description for a blank's garment and brand, if one is written. */
export function blankDescription(garment: string, brand: string): string | undefined {
  return BLANK_DESCRIPTIONS[`${garment.trim().toLowerCase()}|${brand.trim().toLowerCase()}`]
}
