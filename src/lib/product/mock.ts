import { horseCategories, horseProducts } from "@/lib/listing/mock";
import type { ListingProduct } from "@/lib/listing/types";
import type { CentreColour, ProductVariant, StockProductDetail } from "./types";

/**
 * PROTOTYPE product detail data for the horse rosettes. Built from the listing's mock catalogue, so the name, size and
 * price on the detail page always match the card that linked to it. The colour combinations follow the client's
 * product-page reference. Article numbers are placeholders ("PROTO-…"), not real Intersilvi article numbers.
 * Replace with the commerce backend's product, variant and option data.
 */

const VARIANTS: Omit<ProductVariant, "available">[] = [
  { id: "blue-yellow", name: "Blue / Yellow", rings: ["royal-blue", "yellow"], previewCentre: "yellow" },
  { id: "red-white", name: "Red / White", rings: ["red", "white"], previewCentre: "white" },
  { id: "green-white", name: "Green / White", rings: ["green", "white"], previewCentre: "white" },
  { id: "navy-white", name: "Navy / White", rings: ["navy", "white"], previewCentre: "white" },
  { id: "pink-white", name: "Pink / White", rings: ["pink", "white"], previewCentre: "white" },
  { id: "purple-white", name: "Purple / White", rings: ["purple", "white"], previewCentre: "white" },
  { id: "black-white", name: "Black / White", rings: ["black", "white"], previewCentre: "white" },
  { id: "orange-white", name: "Orange / White", rings: ["orange", "white"], previewCentre: "white" },
  { id: "light-blue-white", name: "Light blue / White", rings: ["light-blue", "white"], previewCentre: "white" },
  { id: "yellow-white", name: "Yellow / White", rings: ["yellow", "white"], previewCentre: "white" },
  { id: "burgundy-white", name: "Burgundy / White", rings: ["bordeaux", "white"], previewCentre: "white" },
  { id: "grey-white", name: "Grey / White", rings: ["grey", "white"], previewCentre: "white" },
];

/** PROTOTYPE centre disc colours. The real list comes from the colour chart / product options. */
const CENTRE_COLOURS: CentreColour[] = [
  { id: "gold", name: "Gold", ribbon: "gold", available: true },
  { id: "silver", name: "Silver", ribbon: "silver", available: true },
  { id: "white", name: "White", ribbon: "white", available: true },
  { id: "yellow", name: "Yellow", ribbon: "yellow", available: true },
  { id: "royal-blue", name: "Royal blue", ribbon: "royal-blue", available: true },
  { id: "red", name: "Red", ribbon: "red", available: true },
  { id: "navy", name: "Navy", ribbon: "navy", available: true },
  { id: "black", name: "Black", ribbon: "black", available: true },
];

const categoryLabel = (id: string) => horseCategories.find((c) => c.id === id)?.label ?? id;

const slugOf = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

/**
 * The reference combinations, plus any design the listing card shows for this product that the reference list lacks,
 * so a design previewed on the listing can always be chosen here. Listing design ids map to variant ids (designAliases).
 */
function variantsFor(p: ListingProduct) {
  const variants: ProductVariant[] = VARIANTS.map((v) => ({ ...v, available: true }));
  const aliases: Record<string, string> = {};
  for (const d of p.designs) {
    let v = variants.find((x) => x.name.toLowerCase() === d.name.toLowerCase());
    if (!v && d.art.rings.length >= 2) {
      v = { id: slugOf(d.name), name: d.name, rings: [d.art.rings[0]!, d.art.rings[1]!], previewCentre: d.art.centre, available: true };
      variants.push(v);
    }
    if (v) aliases[d.id] = v.id;
  }
  return { variants, aliases };
}

function toDetail(p: ListingProduct, index: number): StockProductDetail {
  const category = { id: p.categoryId, label: categoryLabel(p.categoryId) };
  const { variants, aliases } = variantsFor(p);
  /* The listing data says which products need a centre disc choice. Products without one show no centre picker. */
  const hasCentre = p.requiredOptions.includes("centre");
  const centreLabel = p.designs[0]?.art.centreLabel;
  const articleNumber = `PROTO-${String(index + 1).padStart(2, "0")}`;
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    articleNumber,
    href: p.href,
    category,
    shortDescription: `A stock horse rosette for ${category.label.toLowerCase()} classes${centreLabel ? `, with a “${centreLabel}” centre` : ""}. Choose the ribbon colours${hasCentre ? " and the centre disc colour" : ""} here, then add your logo in the cart.`,
    description: [
      `${p.name} is a ready-designed rosette from the horse rosette range. You choose one of the ribbon colour combinations${hasCentre ? " and a centre disc colour" : ""}; the size and shape stay the same for every combination.`,
      "Each combination is its own line in the cart, so you can order several colour sets for the same class in one order.",
      "Prototype copy: replace with the product description from the catalogue.",
    ],
    images: [],
    art: { shape: "classic", centreLabel },
    variants,
    designAliases: aliases,
    defaultVariantId: variants[0]!.id,
    centreColours: hasCentre ? CENTRE_COLOURS : [],
    price: { unit: p.price, vat: "excl" },
    purchasable: true,
    /* No stock or production data in the prototype catalogue: left out rather than invented. */
    availability: undefined,
    /* No reviews in the prototype catalogue: the rating row is hidden. */
    rating: undefined,
    diameterCm: p.diameterCm,
    lengthCm: p.lengthCm,
    ribbonLength: { status: "unconfirmed", value: `${p.lengthCm - Math.round(p.diameterCm / 2)} cm`, note: "Prototype value. The catalogue data has no ribbon length yet." },
    ribbonWidths: { status: "unconfirmed", value: "35 mm · 50 mm · 65 mm", note: "Prototype value. The catalogue data has no ribbon widths yet." },
    specs: [
      { label: "Article number", value: articleNumber },
      { label: "Category", value: category.label },
      { label: "Diameter", value: `${p.diameterCm} cm` },
      { label: "Total length", value: `${p.lengthCm} cm` },
      { label: "Ribbon colours", value: `${variants.length} combinations` },
      { label: "Centre disc", value: hasCentre ? `${CENTRE_COLOURS.length} colours` : undefined },
      { label: "Logo or motif", value: "Optional, added in the cart" },
      /* Material, finish and fastening are not in the catalogue data yet: SpecList skips empty values. */
      { label: "Material", value: undefined },
    ],
    delivery: [
      "Shipping is calculated at checkout, based on your delivery address.",
      "You can enter a requested delivery date in the cart. It is a request: we confirm delivery with your order.",
    ],
    rules: {
      variantMode: "variant",
      variantChangesSku: false,
      variantChangesPrice: false,
      centreColourRequired: hasCentre,
      quantity: { min: 1, max: 999, step: 1 },
      logo: { accepted: true, chosenIn: "cart", sources: ["motif", "saved-logo", "upload"] },
    },
    source: "synthetic",
  };
}

/** Stock products only: custom rosette models open their own model page, not this one. */
const stockProducts = horseProducts.filter((p) => p.kind === "stock");

export const horseProductDetails: StockProductDetail[] = stockProducts.map(toDetail);

/** Related products: same category first, then the rest of the stock range, never the product itself. */
export function relatedFor(product: StockProductDetail, count = 5): ListingProduct[] {
  const others = stockProducts.filter((p) => p.id !== product.id);
  const same = others.filter((p) => p.categoryId === product.category.id);
  const rest = others.filter((p) => p.categoryId !== product.category.id);
  return [...same, ...rest].slice(0, count);
}
