export interface VentureCompany {
  name: string;
  href: string;
  logoUrl: string;
  role: string;
  /** `YYYY-MM` */
  start: string;
  location: string;
  description: string;
  lines: { title: string; text: string }[];
}

export interface VentureProduct {
  name: string;
  href: string;
  linkLabel: string;
  appStoreUrl?: string;
  /** Slug of a case study in src/content/case-studies */
  caseStudy?: string;
  iconUrl: string;
  imageUrl: string;
  imageAlt: string;
  role: string;
  /** `YYYY-MM`; omit when not launched */
  start?: string;
  /** Shown in brackets, e.g. for a product that isn't out yet */
  status?: string;
  tagline: string;
  highlights: { value: string; label: string }[];
  /** Supports `**bold**` */
  bullets: string[];
  stack: string[];
  /** How the product works and how it was built, as ordered steps */
  systems?: {
    title: string;
    text: string;
    steps: string[];
    /** The step that waits for a person, highlighted */
    waitsAt?: string;
  }[];
}

export interface Ventures {
  company: VentureCompany;
  products: VentureProduct[];
  /** Where the founder is heading next; omit to hide */
  next?: {
    title: string;
    text: string;
    note: string;
    href: string;
    linkLabel: string;
  };
}
