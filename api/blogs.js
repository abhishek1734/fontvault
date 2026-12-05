// api/blogs.js — Vercel Serverless Function
// Fetches published blog posts dynamically from FontVault's Substack RSS feed.

const SUBSTACK_FEED_URL = "https://fontvault.substack.com/feed";

/**
 * Strip balanced HTML elements matching a class token (e.g. Substack subscribe widgets).
 */
function stripBalancedElement(html, tag, classToken) {
  let out = html;
  const openNeedle = new RegExp(`<${tag}\\b[^>]*\\bclass=["'][^"']*\\b${classToken}\\b[^"']*["'][^>]*>`, "i");
  while (true) {
    const match = openNeedle.exec(out);
    if (!match) break;
    const startIdx = match.index;
    let pos = startIdx + match[0].length;
    let depth = 1;
    const tagRe = new RegExp(`<(\\/?)${tag}\\b[^>]*>`, "gi");
    tagRe.lastIndex = pos;
    let next;
    while (depth > 0 && (next = tagRe.exec(out)) !== null) {
      if (next[1] === "/") depth--;
      else depth++;
      pos = tagRe.lastIndex;
    }
    out = out.slice(0, startIdx) + out.slice(pos);
  }
  return out;
}

/**
 * Clean Substack RSS article HTML for native rendering on FontVault.
 */
function cleanArticleHtml(rawHtml) {
  if (!rawHtml) return "";
  let clean = rawHtml;
  clean = stripBalancedElement(clean, "div", "subscription-widget-wrap-editor");
  clean = stripBalancedElement(clean, "div", "subscription-widget");
  clean = stripBalancedElement(clean, "div", "image-link-expand");
  clean = stripBalancedElement(clean, "button", "image-link-expand");
  clean = clean
    .replace(/<script\b[\s\S]*?<\/script>/gi, "")
    .replace(/<iframe\b[\s\S]*?<\/iframe>/gi, "")
    .replace(/<form\b[\s\S]*?<\/form>/gi, "")
    .replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "");
  return clean.trim();
}

function decodeCdataOrText(block, tagName) {
  const escapedTag = tagName.replace(":", "\\:");
  const re = new RegExp(`<${escapedTag}[^>]*>(?:<!\\[CDATA\\[([\\s\\S]*?)\\]\\]>|([\\s\\S]*?))<\\/${escapedTag}>`, "i");
  const m = block.match(re);
  return m ? (m[1] !== undefined ? m[1] : m[2] || "").trim() : "";
}

function decodeHtmlEntities(str) {
  return String(str || "")
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function formatDateIso(pubDate) {
  if (!pubDate) return "2026-01-01";
  const d = new Date(pubDate);
  if (Number.isNaN(d.getTime())) return "2026-01-01";
  return d.toISOString().slice(0, 10);
}

function estimateReadTime(html) {
  const text = String(html || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  const words = text ? text.split(" ").length : 0;
  const mins = Math.max(2, Math.round(words / 200));
  return `${mins} min`;
}

function parseFeedXml(xml) {
  const posts = [];
  const items = xml.match(/<item>[\s\S]*?<\/item>/gi) || [];
  for (const item of items) {
    const title = decodeHtmlEntities(decodeCdataOrText(item, "title"));
    const description = decodeHtmlEntities(decodeCdataOrText(item, "description"));
    const link = decodeCdataOrText(item, "link");
    const author = decodeHtmlEntities(decodeCdataOrText(item, "dc:creator")) || "FontVault Team";
    const pubDate = decodeCdataOrText(item, "pubDate");
    const enclosureMatch = item.match(/<enclosure\b[^>]*\burl=["']([^"']+)["']/i);
    const coverImage = enclosureMatch ? enclosureMatch[1] : "";
    const rawHtml = decodeCdataOrText(item, "content:encoded");
    const htmlContent = cleanArticleHtml(rawHtml);

    let slug = "";
    const pMatch = link.match(/\/p\/([^/?#]+)/i);
    if (pMatch) {
      slug = pMatch[1].toLowerCase();
    } else if (title) {
      slug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    }

    if (!title || !slug) continue;

    posts.push({
      slug,
      title,
      description,
      author,
      datePublished: formatDateIso(pubDate),
      dateModified: formatDateIso(pubDate),
      category: "Journal",
      tags: ["Typography", "Substack", "Published"],
      coverImage,
      externalUrl: link,
      source: "substack",
      readTime: estimateReadTime(htmlContent || description),
      htmlContent
    });
  }
  return posts;
}

module.exports = async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Cache-Control", "public, s-maxage=300, stale-while-revalidate=600");

  try {
    const response = await fetch(SUBSTACK_FEED_URL, {
      headers: { "User-Agent": "FontVault/2.0 (+https://fontvault.vercel.app)" }
    });
    if (!response.ok) {
      throw new Error(`Substack feed returned HTTP ${response.status}`);
    }
    const xml = await response.text();
    const posts = parseFeedXml(xml);
    return res.status(200).json({ posts, source: "substack-rss" });
  } catch (err) {
    return res.status(200).json({ posts: [], source: "fallback", error: err.message });
  }
};
