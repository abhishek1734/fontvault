// blog-data.js
// Substack-first blog posts store + shared latest-post loader & card renderer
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
  }
];

// Kept out of visible listings so blog & homepage show only latest Substack posts,
// while direct article URLs in existing bookmarks/sitemaps continue to resolve.
const legacyBlogPosts = [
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

const blogData = Object.fromEntries([...blogPosts, ...legacyBlogPosts].map(p => [p.slug, p]));

function escapeBlogHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function normalizeRss2JsonItem(item) {
  const rawHtml = item.content || item.description || "";
  const plainText = rawHtml.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  const slugMatch = (item.link || "").match(/\/p\/([^/?#]+)/);
  const slug = slugMatch ? slugMatch[1] : String(item.title || "post").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const wordCount = plainText ? plainText.split(/\s+/).length : 0;
  const datePublished = item.pubDate ? item.pubDate.slice(0, 10) : "";
  return {
    slug,
    title: item.title || "Untitled",
    description: plainText.length > 160 ? plainText.slice(0, 157).trimEnd() + "..." : plainText,
    author: item.author || "Abhishek",
    datePublished,
    dateModified: datePublished,
    category: "Journal",
    tags: ["Substack", "Published"],
    coverImage: item.thumbnail || "",
    externalUrl: item.link || "",
    source: "substack",
    htmlContent: rawHtml,
    content: plainText,
    readTime: `${Math.max(1, Math.round(wordCount / 200))} min`
  };
}

/**
 * Fetches only the user's published Substack posts (newest first).
 * Tries FontVault's /api/blogs endpoint first, then falls back to rss2json
 * and finally to the pre-seeded blogPosts array so posts render immediately.
 */
async function fetchLatestSubstackPosts(limit) {
  const bySlug = new Map();
  let livePosts = null;

  try {
    const res = await fetch('/api/blogs');
    if (res.ok) {
      const payload = await res.json();
      if (payload && Array.isArray(payload.posts) && payload.posts.length > 0) {
        livePosts = payload.posts;
      }
    }
  } catch (_) {}

  if (!livePosts) {
    try {
      const res = await fetch('https://api.rss2json.com/v1/api.json?rss_url=https%3A%2F%2Ffontvault.substack.com%2Ffeed');
      if (res.ok) {
        const data = await res.json();
        if (data && data.status === 'ok' && Array.isArray(data.items) && data.items.length > 0) {
          livePosts = data.items.map(normalizeRss2JsonItem);
        }
      }
    } catch (_) {}
  }

  (livePosts || []).forEach(p => {
    if (p && p.slug) {
      bySlug.set(p.slug, p);
      blogData[p.slug] = p;
    }
  });

  blogPosts.forEach(p => {
    if (!bySlug.has(p.slug)) bySlug.set(p.slug, p);
  });

  const sorted = Array.from(bySlug.values()).sort(
    (a, b) => new Date(b.datePublished || 0) - new Date(a.datePublished || 0)
  );
  return typeof limit === 'number' && limit > 0 ? sorted.slice(0, limit) : sorted;
}

/**
 * Renders Substack post cards into a target grid element.
 */
function renderSubstackPostCards(containerEl, postsList) {
  if (!containerEl) return;
  const posts = Array.isArray(postsList) ? postsList : [];
  containerEl.setAttribute('data-post-count', String(posts.length));
  if (posts.length === 0) {
    containerEl.innerHTML = '';
    return;
  }
  containerEl.innerHTML = posts.map(post => {
    const href = `/blog-post.html?slug=${encodeURIComponent(post.slug)}`;
    const safeTitle = escapeBlogHtml(post.title);
    const safeDesc = escapeBlogHtml(post.description || "");
    const safeAuthor = escapeBlogHtml(post.author || "Abhishek");
    const safeCategory = escapeBlogHtml(post.category || "Article");
    const safeDate = escapeBlogHtml(post.datePublished || "");
    const safeReadTime = escapeBlogHtml(post.readTime || "5 min");
    const coverHtml = post.coverImage
      ? `<a href="${href}" class="blog-card-cover-link" tabindex="-1" aria-hidden="true">
           <div class="blog-card-cover">
             <img src="${escapeBlogHtml(post.coverImage)}" alt="${safeTitle}" loading="lazy">
           </div>
         </a>`
      : "";
    return `
      <article class="blog-card">
        <div>
          ${coverHtml}
          <div class="blog-meta">
            <span class="blog-published-badge">LATEST</span>
            <span>${safeCategory}</span>
            <span>&middot;</span>
            <span>${safeDate}</span>
            <span>&middot;</span>
            <span>${safeReadTime} Read</span>
          </div>
          <h3 class="blog-card-title">
            <a href="${href}">${safeTitle}</a>
          </h3>
          <p class="blog-card-desc">${safeDesc}</p>
        </div>
        <div class="blog-card-footer">
          <span class="blog-card-author">By ${safeAuthor}</span>
          <a href="${href}" class="blog-card-readmore">Read article &rarr;</a>
        </div>
      </article>
    `;
  }).join('');
}

if (typeof window !== 'undefined') {
  window.blogPosts = blogPosts;
  window.blogData = blogData;
  window.fetchLatestSubstackPosts = fetchLatestSubstackPosts;
  window.renderSubstackPostCards = renderSubstackPostCards;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { blogPosts, legacyBlogPosts, blogData };
}
