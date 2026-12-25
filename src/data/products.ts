export type Audience = 'Developers' | 'Businesses' | 'Everyone'

export type Product = {
  id: 'juno' | 'avery' | 'lapis' | 'forge' | 'moka'
  name: string
  category: string
  tagline: string
  description: string
  points: string[]
  audiences: Audience[]
  /** Accent colour used for glows, dots and highlights. */
  accent: string
  logo: string
  /** Edit this when a product's stage changes, e.g. 'Beta' or 'Available now'. */
  status: string
}

export const PRODUCTS: Product[] = [
  {
    id: 'juno',
    name: 'Juno',
    category: 'Programming language',
    tagline: 'Compiled. Fast. Expressive.',
    description:
      'A modern compiled language built for performance and clarity: strong static types, native concurrency and a clean, readable syntax.',
    points: [
      'Compiles to native code with no runtime overhead',
      'Static types with strong inference',
      'Memory-safe by design, with built-in concurrency',
    ],
    audiences: ['Developers'],
    accent: '#19D47B',
    logo: '/products/juno.png',
    status: 'In development',
  },
  {
    id: 'avery',
    name: 'Avery',
    category: 'AI assistant',
    tagline: 'An assistant that remembers how you work.',
    description:
      'An AI assistant for research, writing, code and data analysis, with memory that learns how you like to work.',
    points: [
      'Deep research with sources',
      'Code generation and data analysis',
      'Remembers your preferences over time',
    ],
    audiences: ['Everyone', 'Businesses'],
    accent: '#F472B6',
    logo: '/products/avery.png',
    status: 'In development',
  },
  {
    id: 'forge',
    name: 'Forge',
    category: 'Code editor',
    tagline: 'A code editor that knows your whole project.',
    description:
      'An AI-native code editor for the web, with project-wide context for autocomplete, refactoring and debugging.',
    points: [
      'Autocomplete that understands your whole project',
      'Inline refactoring and clean-up',
      'Debugging with plain-English explanations',
    ],
    audiences: ['Developers'],
    accent: '#FF7A1A',
    logo: '/products/forge.png',
    status: 'In development',
  },
  {
    id: 'lapis',
    name: 'Lapis',
    category: 'Cloud servers',
    tagline: 'Servers you control, down to root.',
    description:
      'Raw, dedicated compute in seconds: full root-access virtual servers with private networking, snapshots and live monitoring.',
    points: [
      'Root-access servers, any stack',
      'Private networking and firewall controls',
      'Snapshots, backups and resource monitoring',
    ],
    audiences: ['Developers', 'Businesses'],
    accent: '#4A9BFF',
    logo: '/products/lapis.png',
    status: 'In development',
  },
  {
    id: 'moka',
    name: 'Moka',
    category: 'Private browser',
    tagline: 'Browse freely. Track nothing.',
    description:
      'A fast, privacy-first browser with ad and tracker blocking built in, and no telemetry.',
    points: [
      'Built-in ad and tracker blocking',
      'Fingerprint protection',
      'Optional built-in VPN',
    ],
    audiences: ['Everyone'],
    accent: '#C8A27A',
    logo: '/products/moka.png',
    status: 'In development',
  },
]

export const PRODUCT_BY_ID = Object.fromEntries(PRODUCTS.map((p) => [p.id, p])) as Record<
  Product['id'],
  Product
>

export const AUDIENCES: { id: Audience; title: string; blurb: string; products: Product['id'][] }[] = [
  {
    id: 'Developers',
    title: 'Developers',
    blurb: 'A language, an editor and servers for writing, building and running code.',
    products: ['juno', 'forge', 'lapis'],
  },
  {
    id: 'Businesses',
    title: 'Businesses',
    blurb: 'Servers to host on and an assistant your team can lean on.',
    products: ['lapis', 'avery'],
  },
  {
    id: 'Everyone',
    title: 'Everyone',
    blurb: 'Everyday software that is private, fast and easy to pick up.',
    products: ['moka', 'avery'],
  },
]

export const PRINCIPLES = [
  {
    title: 'Keep it clear',
    body: 'Software should stay understandable as it gets more capable. We pick simple building blocks and honest interfaces over hidden complexity.',
  },
  {
    title: 'Start with the person',
    body: 'A capable tool should not need a manual. We design for the person using it first and the technology second.',
  },
  {
    title: 'Build for years, not launch day',
    body: 'We want software that is still useful long after the novelty wears off.',
  },
] as const
