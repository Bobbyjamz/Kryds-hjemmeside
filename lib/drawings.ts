/* Tekster og billeder til /3d-og-tegninger.
   Nyt eksempel: læg billedet i public/3d og tilføj en linje i SECTIONS, SHEETS eller DETAILS. */

export type Text = { da: string; en: string };

export type Drawing = {
  src: string;
  w: number;
  h: number;
  title: Text;
  note: Text;
  /* Udsnit til siden, når hele tegningen er for høj. Stor visning bruger altid src. */
  crop?: { src: string; w: number; h: number };
};

export const MODEL_BEFORE = "/3d/bygning-foer.webp";
export const MODEL_AFTER = "/3d/bygning-efter.webp";
export const MODEL_SIZE = { w: 1800, h: 1529 };

export const OFFERS: { title: Text; note: Text; price: Text }[] = [
  {
    title: { da: "3D-billeder", en: "3D images" },
    note: {
      da: "Have, terrasse, carport eller facade. Din kunde ser resultatet, før I bygger.",
      en: "Garden, terrace, carport or facade. Your customer sees the result before you build.",
    },
    price: { da: "Fra 1.500 kr.", en: "From DKK 1,500" },
  },
  {
    title: { da: "Plantegninger", en: "Floor plans" },
    note: {
      da: "Rene plantegninger til boliger og lokaler. Mindst fem ad gangen.",
      en: "Clean floor plans of homes and premises. Minimum five at a time.",
    },
    price: { da: "Fra 350 kr. pr. stk.", en: "From DKK 350 each" },
  },
  {
    title: { da: "Evakueringsplaner", en: "Evacuation plans" },
    note: {
      da: "Vi tegner planen efter jeres mål. I godkender den, før den bliver hængt op.",
      en: "We draw the plan from your measurements. You approve it before it goes up.",
    },
    price: { da: "Fra 1.500 kr.", en: "From DKK 1,500" },
  },
  {
    title: { da: "Tegnehjælp til tegnestuer", en: "Drafting for architects" },
    note: {
      da: "Modeller, snit og knudepunkter, når I har for travlt.",
      en: "Models, sections and details when you are short of hands.",
    },
    price: { da: "Fra 3.500 kr. pr. dag", en: "From DKK 3,500 per day" },
  },
];

export const SECTIONS: Drawing[] = [
  {
    src: "/3d/snit-altan.webp", w: 1600, h: 2139,
    title: { da: "Altan og kvist", en: "Balcony and dormer" },
    note: { da: "Skåret igennem, så man ser tag, væg og gulv.", en: "Cut open to show roof, wall and floor." },
  },
  {
    src: "/3d/snit-karnap.webp", w: 1600, h: 1031,
    title: { da: "Karnap", en: "Bay window" },
    note: { da: "Stål i etagedækket bærer karnappen.", en: "Steel in the floor carries the bay." },
  },
  {
    src: "/3d/snit-vindue.webp", w: 1600, h: 1816,
    title: { da: "Vindue i isoleret mur", en: "Window in insulated wall" },
    note: { da: "Mur, isolering, karm og sålbænk.", en: "Brick, insulation, frame and sill." },
  },
];

export const PLAN: Drawing = {
  src: "/3d/plan.webp", w: 2226, h: 1536,
  title: { da: "Plantegning med mål og møbler", en: "Floor plan with dimensions and furniture" },
  note: { da: "Første sal med café, lounge og kontor.", en: "First floor with café, lounge and office." },
};

export const DETAILS: Drawing[] = [
  {
    src: "/3d/knude-tag-paa-rem.webp", w: 2000, h: 1123,
    title: { da: "Tag på væg", en: "Roof on wall" },
    note: { da: "Spær, rem og dampspærre.", en: "Rafter, plate and vapour barrier." },
  },
  {
    src: "/3d/knude-tagfod-rende.webp", w: 2000, h: 997,
    title: { da: "Tagfod med tagrende", en: "Eaves with gutter" },
    note: { da: "Luft ind under zinken, vand ud i renden.", en: "Air in under the zinc, water out to the gutter." },
  },
  {
    src: "/3d/knude-vindue-mur.webp", w: 2000, h: 1818,
    crop: { src: "/3d/knude-vindue-mur-udsnit.webp", w: 2000, h: 1120 },
    title: { da: "Vindue i mur", en: "Window in brick wall" },
    note: { da: "Set oppefra med ny isolering udenpå.", en: "Seen from above with new outside insulation." },
  },
];

/* Trin i byggeanimationen. "at" er sekundet, hvor trinnet begynder. */
export const BUILD_STEPS: { at: number; label: Text }[] = [
  { at: 0, label: { da: "Tegning", en: "Drawing" } },
  { at: 2.1, label: { da: "Vægge", en: "Walls" } },
  { at: 6.3, label: { da: "Tag", en: "Roof" } },
  { at: 8.2, label: { da: "Facade", en: "Facade" } },
  { at: 10.1, label: { da: "Færdig", en: "Finished" } },
];

export const COPY = {
  h1a: { da: "Se det i 3D,", en: "See it in 3D" },
  h1b: { da: "før I bygger", en: "before you build" },
  intro: {
    da: "Vi laver 3D-modeller, plantegninger og knudepunkter til håndværkere, gartnere og tegnestuer. Du sender billeder og mål. Vi tegner.",
    en: "We make 3D models, floor plans and construction details for builders, landscapers and architects. You send photos and measurements. We draw.",
  },
  mail: { da: "Send din opgave", en: "Send your project" },
  call: { da: "Ring 42 77 88 66", en: "Call +45 42 77 88 66" },
  before: { da: "Før", en: "Before" },
  after: { da: "Efter", en: "After" },
  slider: { da: "Træk for at skifte mellem før og efter", en: "Drag to switch between before and after" },
  buildAlt: { da: "Et hus bliver bygget op af sin egen plantegning", en: "A house rises out of its own floor plan" },
  buildSteps: { da: "Trin i byggeriet", en: "Building steps" },
  replay: { da: "Afspil igen", en: "Play again" },
  modelTitle: { da: "Før og efter", en: "Before and after" },
  modelNote: {
    da: "Træk i stregen. Facaden får nye karnapper og altaner.",
    en: "Drag the line. The facade gets new bay windows and balconies.",
  },
  practice: {
    da: "Alle tegninger på siden er fra vores eget øveprojekt. Det er ikke en kundesag, og det er ikke bygget.",
    en: "All drawings on this page are from our own practice project. It is not a customer job and has not been built.",
  },
  offersTitle: { da: "Det koster det", en: "What it costs" },
  offersNote: {
    da: "Priserne er til firmaer og uden moms. Du ser et udkast, før vi gør tegningen færdig. De færdige filer får du, når fakturaen er betalt.",
    en: "Prices are for businesses and exclude VAT. You see a draft before we finish the drawing. You get the final files once the invoice is paid.",
  },
  sectionsTitle: { da: "Skåret op i 3D", en: "Cut open in 3D" },
  sectionsNote: {
    da: "Så kan svenden og kunden se, hvad der sidder inde i væg, tag og gulv.",
    en: "Your crew and your customer can see what sits inside the wall, roof and floor.",
  },
  planTitle: { da: "Plantegninger", en: "Floor plans" },
  detailsTitle: { da: "Knudepunkter", en: "Construction details" },
  detailsNote: {
    da: "Her mødes to bygningsdele, og her kommer vandet ind, hvis det er lavet forkert.",
    en: "This is where two building parts meet, and where water gets in if it is done wrong.",
  },
  limits: {
    da: "3D-billeder viser en idé og er ikke byggetegninger. Vi regner ikke statik og søger ikke byggetilladelse. Tegner vi for en tegnestue, kontrollerer og godkender tegnestuen selv tegningerne.",
    en: "3D images show an idea and are not construction drawings. We do not do structural calculations or apply for building permits. When we draw for an architect, the architect checks and approves the drawings.",
  },
  detailsPick: { da: "Vælg knudepunkt", en: "Choose detail" },
  workTitle: { da: "Vil du hellere ud på opgaverne?", en: "Rather be out on the job?" },
  workNote: {
    da: "KrydsByg søger også folk til praktisk arbejde i København. Skriv dig op, så kontakter vi dig, når der er en opgave, der passer.",
    en: "KrydsByg is also looking for people for practical work in Copenhagen. Sign up and we will contact you when a job fits.",
  },
  workLink: { da: "Bliv medarbejder", en: "Work with us" },
  ctaTitle: { da: "Har du en opgave?", en: "Got a project?" },
  ctaNote: {
    da: "Skriv kort, hvad det er, og vedhæft et par billeder. Så får du en pris.",
    en: "Tell us briefly what it is and attach a few photos. We will send you a price.",
  },
  open: { da: "Vis stort", en: "Enlarge" },
  close: { da: "Luk", en: "Close" },
  prev: { da: "Forrige", en: "Previous" },
  next: { da: "Næste", en: "Next" },
  pan: { da: "Træk i tegningen for at se det hele.", en: "Drag the drawing to see all of it." },
} satisfies Record<string, Text>;
