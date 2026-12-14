import type { MediaKey } from "./media";

/**
 * About us page content, as editable data (a CMS can supply the same shape).
 *
 * Every factual statement comes from the live About page (intersilvi.com/about-us, read 2026-11-30): founded 1982 as a
 * Labrador kennel, rosettes sewn for puppy buyers then dog clubs, renamed Inter Silvi AB in 1992, company and production
 * in Osby with the showroom, quality and reliability. Nothing else is claimed. Production stages, people and customer
 * process are NOT included because no approved material exists yet (see docs/ABOUT-US-CONTENT.md).
 *
 * Wording that echoes the homepage ("handmade", "30+ years", "premium ribbons") is deliberately not repeated here.
 */
export interface AboutImage {
  media: MediaKey;
  caption?: string;
}

export const about = {
  seo: {
    title: "About us",
    description: "Inter Silvi began in 1982 as a Labrador kennel and became a maker of award rosettes in Osby, northern Skåne. Read how we got here and how we work.",
  },
  hero: {
    title: "It started with a Labrador kennel.",
    intro: "Founded in 1982, Inter Silvi grew from rosettes sewn for puppy buyers into an award rosette maker in Osby.",
    image: { media: "dogsRosettesLineup" } satisfies AboutImage,
    facts: [
      { title: "Handmade", text: "in our workshop" },
      { title: "Osby", text: "northern Skåne" },
      { title: "Showroom", text: "visit us on site" },
    ],
  },
  story: {
    eyebrow: "Our story",
    title: "From puppy buyers to dog clubs",
    intro: "Four decades of rosettes, from one kennel in Skåne to clubs and events across the country.",
    image: { media: "dogWearingRosette", caption: "A show dog wearing a rosette." } satisfies AboutImage,
    chapters: [
      {
        marker: "1982",
        label: "Founded as a kennel",
        text: [
          "The company was founded as a kennel, breeding Labradors.",
          "One day we began sewing rosettes for our puppy buyers. The rosettes spread to dog clubs, and it did not take long before they overtook the kennel business.",
        ],
      },
      { marker: "1992", label: "Inter Silvi AB", text: ["The company changed its name to Inter Silvi AB."] },
      /* PLACEHOLDER: year and wording to be confirmed by the client (see docs/ABOUT-US-CONTENT.md). */
      {
        marker: "2010",
        label: "Design your own, online",
        text: [
          "We launched our own online rosette designer and opened it to everyone.",
          "Now anyone can design a rosette, preview it and send it straight to our workshop in Osby.",
        ],
      },
      { marker: "Today", label: "Made in Osby", text: ["The company and its production are in Osby, in northern Skåne. Our showroom is there too."] },
    ],
  },
  practice: {
    eyebrow: "How we work",
    title: "A prize has to be there when it is needed",
    intro: "From the manufacturing process to warehousing and logistics, we work to keep quality and reliability high.",
    columns: [
      {
        icon: "shield" as const,
        title: "Quality",
        text: "We aim for quality in everything we do. We keep developing our manufacturing process and follow the quality requirements that apply in the market.",
      },
      {
        icon: "clock" as const,
        title: "Reliability",
        text: "Prize rosettes have to be available when the customer needs them, so we work hard to keep reliability and service high. Our success rests on long experience, high flexibility and advanced warehousing and logistics systems.",
      },
    ],
  },
  cta: {
    title: "Have something special in mind?",
    body: "Get in touch with our team to discuss your requirements.",
    primary: { label: "Contact us" },
    secondary: { label: "Design your own rosette", href: "/design-your-own" },
  },
};
