// blog-data.js
// Static blog posts database for dynamic routing and sitemap generation
const blogPosts = [
  {
    slug: "5-font-pairings-that-make-your-website",
    title: "5 Font Pairings That Make Your Website Look Expensive (Google Fonts Edition)",
    description: "A curated selection of typefaces for your next design project.",
    author: "Abhishek",
    datePublished: "2026-11-21",
    dateModified: "2026-11-21",
    category: "Journal",
    tags: ["Font Pairing", "Google Fonts", "Published"],
    coverImage: "https://substack-post-media.s3.amazonaws.com/public/images/91ac66f0-48c4-40b8-9446-0f8e8bc4d9fb_1448x1086.png",
    externalUrl: "https://fontvault.substack.com/p/5-font-pairings-that-make-your-website",
    source: "substack",
    content: "Five proven Google Fonts heading and body pairings: Instrument Serif + DM Sans, Space Grotesk + Inter, Cormorant Garamond + Manrope, Syne + Work Sans, and Fraunces + Plus Jakarta Sans.",
    readTime: "7 min"
  },
  {
    slug: "best-fonts-for-ui-design",
    title: "Best Fonts for Modern UI Design in 2026",
    description: "Explore the most readable, accessible, and high-performance typefaces for web and mobile user interfaces, with pairing suggestions.",
    author: "Elena Rostova",
    datePublished: "2026-03-10",
    dateModified: "2026-07-06",
    category: "Design",
    tags: ["UI/UX", "Sans-Serif", "Accessibility"],
    content: "Good typography is the foundation of user interface design. In this guide, we review the top fonts like Inter, Satoshi, and SF Pro that offer excellent legibility at micro sizes and render crisp on high-density screens.",
    readTime: "5 min"
  },
  {
    slug: "guide-to-font-pairing",
    title: "The Ultimate Guide to AI-Powered Font Pairing",
    description: "Learn how to use AI to find the perfect typeface combinations for your website, brand identity, or presentation projects.",
    author: "Marcus Aurel",
    datePublished: "2026-04-15",
    dateModified: "2026-07-06",
    category: "AI Tools",
    tags: ["AI", "Font Pairing", "Web Design"],
    content: "Font pairing is both an art and a science. With modern AI models, we can analyze the structural and visual characteristics of fonts to recommend matches with perfect visual hierarchy. Here is how to construct great pairings.",
    readTime: "7 min"
  },
  {
    slug: "minimalist-typography-trends",
    title: "Minimalist Typography Trends: Less is More",
    description: "Discover how top luxury and lifestyle brands use clean, minimal typography to create high-end brand appeal.",
    author: "Sophia Chen",
    datePublished: "2026-05-20",
    dateModified: "2026-07-06",
    category: "Trends",
    tags: ["Minimalist", "Luxury", "Design Principles"],
    content: "Minimalist design relies heavily on typography to carry the message. By using ultra-light weights, generous letter-spacing, and extreme contrast, modern brands achieve a sleek, premium, and sophisticated visual tone.",
    readTime: "4 min"
  },
  {
    slug: "choosing-brand-typeface",
    title: "How to Choose the Right Brand Typeface",
    description: "A step-by-step framework for selecting a typeface that aligns with your brand personality, target audience, and product goals.",
    author: "Elena Rostova",
    datePublished: "2026-06-01",
    dateModified: "2026-07-06",
    category: "Branding",
    tags: ["Identity", "Foundry", "Marketing"],
    content: "Your typeface choice communicates brand value before the user reads a single word. Serif fonts express heritage and reliability, while sans-serif fonts suggest modernity and friendliness. We break down the checklist.",
    readTime: "6 min"
  },
  {
    slug: "serif-vs-sans-serif-in-web-design",
    title: "Serif vs. Sans-Serif: Readability on the Web",
    description: "A comprehensive look at readability studies comparing Serif and Sans-Serif typefaces on digital displays.",
    author: "Dr. Alistair Vance",
    datePublished: "2026-06-25",
    dateModified: "2026-07-06",
    category: "Research",
    tags: ["Legibility", "Web Standards", "Typography History"],
    content: "For decades, it was assumed that sans-serif was superior for screen reading. However, with modern high-DPI displays, high-quality serif fonts have closed the legibility gap. Let's look at what eye-tracking studies tell us.",
    readTime: "8 min"
  }
];

const blogData = Object.fromEntries(blogPosts.map(p => [p.slug, p]));

if (typeof window !== 'undefined') {
  window.blogPosts = blogPosts;
  window.blogData = blogData;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { blogPosts, blogData };
}
