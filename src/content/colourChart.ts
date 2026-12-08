/**
 * Colour chart, read from the live page (intersilvi.com/colorchart/charts, 2026-11-30): every swatch, in the order the
 * live page lists them, with the live image file. Names are the live names in sentence case.
 * Images are hot-linked from the store's media host, like the rest of the client photography (see media.ts).
 */
const MEDIA = "https://designer.intersilvi.se/media/";

export interface ChartItem {
  name: string;
  src: string;
}
export interface ChartSection {
  id: string;
  /** Full heading of the category, shown above its swatches. */
  title: string;
  /** Short name for the category list (CMS field, translated per store). Falls back to the title; long names wrap. */
  label?: string;
  /** "photo": a ribbon photograph, filled frame. "pattern": a printed pattern, shown whole on a plain tile. */
  kind: "photo" | "pattern";
  items: ChartItem[];
}

const item = (name: string, file: string): ChartItem => ({ name, src: `${MEDIA}${file}` });

export const colourChart: ChartSection[] = [
  {
    id: "rosettes",
    label: "Award rosettes",
    title: "Colour chart for award rosettes",
    kind: "photo",
    items: [
      item("Black", "productdesigner/colorchart/Black.jpg"),
      item("Light gray", "productdesigner/colorchart/Light_gray.jpg"),
      item("Gray", "productdesigner/colorchart/Gray.jpg"),
      item("Beige", "productdesigner/colorchart/Beige.jpg"),
      item("Old pink", "productdesigner/colorchart/Old_Pink.jpg"),
      item("Yellow", "productdesigner/colorchart/Yellow.jpg"),
      item("Light blue", "productdesigner/colorchart/Light_Blue.jpg"),
      item("Rose gold", "productdesigner/colorchart/Rose_Gold.jpg"),
      item("Lilac", "productdesigner/colorchart/Lilac.jpg"),
      item("Gray-green", "productdesigner/colorchart/Gray-green.jpg"),
      item("Heather", "productdesigner/colorchart/Heather.jpg"),
      item("Blue", "productdesigner/colorchart/Blue.jpg"),
      item("Light yellow", "productdesigner/colorchart/Light_Yellow.jpg"),
      item("Red", "productdesigner/colorchart/Red.jpg"),
      item("Cerise", "productdesigner/colorchart/Cerise.jpg"),
      item("Orange", "productdesigner/colorchart/Orange.jpg"),
      item("Rainbow", "productdesigner/colorchart/Rainbow.jpg"),
      item("Apricot", "productdesigner/colorchart/Apricot.jpg"),
      item("White", "productdesigner/colorchart/White.jpg"),
      item("Bottle green", "productdesigner/colorchart/Bottle_Green.jpg"),
      item("Baby pink", "productdesigner/colorchart/Baby_pink.jpg"),
      item("Darkgrey", "productdesigner/colorchart/Darkgrey.jpg"),
      item("Lavender", "productdesigner/colorchart/lavender.jpg"),
      item("Chestnut", "productdesigner/colorchart/Chestnut.jpg"),
      item("Mint green", "productdesigner/colorchart/Mint_green.jpg"),
      item("Light green", "productdesigner/colorchart/Light_Green.jpg"),
      item("Cherry", "productdesigner/colorchart/Cherry.jpg"),
      item("Green", "productdesigner/colorchart/Green.jpg"),
      item("Turquoise green", "productdesigner/colorchart/Turquoise_Green.jpg"),
      item("Navy", "productdesigner/colorchart/Navy.jpg"),
      item("Brown", "productdesigner/colorchart/Brown.jpg"),
      item("Denim", "productdesigner/colorchart/Denim.jpg"),
      item("Golden yellow", "productdesigner/colorchart/Golden_Yellow.jpg"),
      item("Aqua", "productdesigner/colorchart/Aqua.jpg"),
      item("Sea blue", "productdesigner/colorchart/Sea_blue.jpg"),
      item("Old purple", "productdesigner/colorchart/Old_Purple.jpg"),
      item("Latte", "productdesigner/colorchart/Latte.jpg"),
      item("Cream", "productdesigner/colorchart/Cream.jpg"),
    ],
  },
  {
    id: "sashes",
    label: "Horse & promotional sashes",
    title: "Colour chart for horse sashes and promotional sashes",
    kind: "photo",
    items: [
      item("Black", "productdesigner/colorchart/Black_1.jpg"),
      item("Gray", "productdesigner/colorchart/Gray_1.jpg"),
      item("Red-white-red", "productdesigner/colorchart/Red-White-Red.jpg"),
      item("Beige", "productdesigner/colorchart/Beige_1.jpg"),
      item("Yellow", "productdesigner/colorchart/Yellow_1.jpg"),
      item("Light blue", "productdesigner/colorchart/Light_Blue_1.jpg"),
      item("Dark purple", "productdesigner/colorchart/Dark_Purple.jpg"),
      item("Red-white-navy-white-red", "productdesigner/colorchart/Red-White-Navy-White-Red.jpg"),
      item("Blue", "productdesigner/colorchart/Blue_1.jpg"),
      item("Red", "productdesigner/colorchart/Red_1.jpg"),
      item("Cerise", "productdesigner/colorchart/Cerise_1.jpg"),
      item("Lavender", "productdesigner/colorchart/Lavender.jpg"),
      item("Orange", "productdesigner/colorchart/Orange_1.jpg"),
      item("Rainbow", "productdesigner/colorchart/Rainbow_1.jpg"),
      item("White", "productdesigner/colorchart/White_1.jpg"),
      item("Baby pink", "productdesigner/colorchart/Baby_pink_1.jpg"),
      item("Blue-white-blue", "productdesigner/colorchart/Blue-White-Blue.jpg"),
      item("Blue-yellow-blue", "productdesigner/colorchart/Blue-Yellow-Blue.jpg"),
      item("Green", "productdesigner/colorchart/Green_1.jpg"),
      item("Navy", "productdesigner/colorchart/Navy_1.jpg"),
      item("Aqua", "productdesigner/colorchart/Aqua_1.jpg"),
    ],
  },
  {
    id: "patterns",
    label: "Patterns to print",
    title: "Patterns to print on ribbons",
    kind: "pattern",
    items: [
      item("Leopard", "productdesigner/colorchart/Leopard.svg"),
      item("Ghosts", "productdesigner/colorchart/Ghosts.svg"),
      item("Stripes and circles", "productdesigner/colorchart/Stripes_and_Circles.svg"),
      item("Dots and circles", "productdesigner/colorchart/Dots_and_Circles.svg"),
      item("Easter", "productdesigner/colorchart/Easter.svg"),
      item("", "productdesigner/colorchart/Dots_large_small.svg"),
      item("Horses", "productdesigner/colorchart/Horse_1.svg"),
      item("Horses", "productdesigner/colorchart/horses.svg"),
      item("Paws filled", "productdesigner/colorchart/Paws_Filled.svg"),
      item("Flowers", "productdesigner/colorchart/Flowers.svg"),
      item("Stripes", "productdesigner/colorchart/Stripes.svg"),
      item("Stripes straight", "productdesigner/colorchart/Stripes_straight_1.svg"),
      item("Christmas", "productdesigner/colorchart/Christmas.svg"),
      item("Puppy", "productdesigner/colorchart/Puppy.svg"),
      item("Horses", "productdesigner/colorchart/Horses_1_.svg"),
      item("Net", "productdesigner/colorchart/Net.svg"),
      item("Stars", "productdesigner/colorchart/Stars.svg"),
      item("Owls", "productdesigner/colorchart/Owls.svg"),
      item("Halloween", "productdesigner/colorchart/Halloween.svg"),
      item("Waves", "productdesigner/colorchart/Waves.svg"),
      item("Stars filled", "productdesigner/colorchart/Stars_Filled.svg"),
      item("Pink ribbon", "productdesigner/colorchart/Pink_Ribbon.svg"),
      item("Dots", "productdesigner/colorchart/Dots.svg"),
      item("Splash", "productdesigner/colorchart/Splash.svg"),
      item("Pattern", "productdesigner/colorchart/Patterns.svg"),
      item("Drops", "productdesigner/colorchart/Drops_1.svg"),
      item("Hearts", "productdesigner/colorchart/Hearts.svg"),
      item("Horseshoes", "productdesigner/colorchart/Horseshoes_1.svg"),
      item("Dog bones & hearts", "productdesigner/colorchart/Dog_Bones_Hearts.svg"),
      item("Snowflakes", "productdesigner/colorchart/Snowflakes.svg"),
    ],
  },
  {
    id: "metallic",
    label: "Metallic ribbon",
    title: "Metallic ribbon for design rosettes",
    kind: "photo",
    items: [
      item("Blue metallic", "productdesigner/colorchart/Blue_metallic.jpg"),
      item("Red metallic", "productdesigner/colorchart/Red_metallic.jpg"),
      item("Pink metallic", "productdesigner/colorchart/Pink_metallic.jpg"),
      item("Gold metallic", "productdesigner/colorchart/Gold_metallic.jpg"),
      item("Bronze metallic", "productdesigner/colorchart/Bronze_metallic.jpg"),
      item("Yellow metallic", "productdesigner/colorchart/Yellow_metallic.jpg"),
      item("Navy metallic", "productdesigner/colorchart/Navy_metallic.jpg"),
      item("Green metallic", "productdesigner/colorchart/Green_metallic.jpg"),
      item("Lilac metallic", "productdesigner/colorchart/Lilac_metallic.jpg"),
      item("Silver metallic", "productdesigner/colorchart/Silver_metallic.jpg"),
      item("Rose metallic", "productdesigner/colorchart/Rose_metallic.jpg"),
      item("Lavender metallic", "productdesigner/colorchart/Lavender_metallic.jpg"),
    ],
  },
  {
    id: "tassels",
    label: "Tassels",
    title: "Tassels for our design rosettes",
    kind: "photo",
    items: [
      item("Dark cerise", "productdesigner/colorchart/Dark_Cerise.jpg"),
      item("Heather", "productdesigner/colorchart/Heather_1.jpg"),
      item("Silver", "productdesigner/colorchart/Silver.jpg"),
      item("Cerise", "productdesigner/colorchart/Cerise_2.jpg"),
      item("Bronze", "productdesigner/colorchart/Bronze.jpg"),
      item("Gold", "productdesigner/colorchart/Gold.jpg"),
      item("Rainbow", "productdesigner/colorchart/Rainbow_2.jpg"),
      item("Green", "productdesigner/colorchart/Green_2.jpg"),
      item("Aqua", "productdesigner/colorchart/Aqua_2.jpg"),
    ],
  },
];
