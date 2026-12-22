export interface WebKnowledgeSource {
  title: string;
  url: string;
  snippet: string;
  provider:
    | "Google Search"
    | "Google News"
    | "Web Search"
    | "Wikipedia"
    | "DuckDuckGo"
    | "Statutory Knowledge Base";
}

export interface WebSearchResult {
  query: string;
  sources: WebKnowledgeSource[];
  synthesizedSummary: string;
  generativeAnswer: string;
}

const STATUTORY_AND_OEM_KB: {
  keywords: string[];
  title: string;
  url: string;
  snippet: string;
}[] = [
  {
    keywords: [
      "companies act",
      "schedule ii",
      "depreciation",
      "wdv",
      "slm",
      "useful life",
      "residual",
    ],
    title: "Companies Act 2013 — Schedule II (Useful Life & 5% Residual Floor)",
    url: "https://www.mca.gov.in/",
    snippet:
      "Schedule II prescribes useful lives by asset class (e.g., General Plant & Machinery: 15 yrs, Computers/IT: 3 yrs, Vehicles: 8 yrs, Factory Buildings: 30 yrs) with a normal maximum 5% residual value floor.",
  },
  {
    keywords: [
      "income tax",
      "section 32",
      "sec 32",
      "tax wdv",
      "block of assets",
      "180 days",
      "half-year",
    ],
    title: "Income Tax Act 1961 — Section 32 Block WDV Rules (India)",
    url: "https://www.incometax.gov.in/",
    snippet:
      "Section 32 applies WDV on block-of-assets without salvage deduction: Plant & Machinery 15%, Computers/Software 40%, Buildings 10%, and Intangible Assets (know-how, patents, copyrights, trademarks, licenses) under Sec. 32(1)(ii) at 25%. Assets put to use <180 days get 50% (half-year) rate in Year 1.",
  },
  {
    keywords: [
      "ind as 38",
      "as 26",
      "intangible",
      "amortisation",
      "amortization",
      "software",
      "patent",
      "know-how",
    ],
    title: "Ind AS 38 / AS 26 — Intangible Assets & Amortisation",
    url: "https://www.mca.gov.in/",
    snippet:
      "Ind AS 38 mandates systematic amortisation over finite useful life (typically Straight-Line / usage pattern) with 0% residual value unless an active market or third-party commitment exists. Indefinite-life intangibles require annual impairment testing under Ind AS 36.",
  },
  {
    keywords: [
      "ind as 16",
      "as 10",
      "property plant",
      "capitalization",
      "capitalisation",
      "recognition",
    ],
    title: "Ind AS 16 / AS 10 — Property, Plant & Equipment Recognition",
    url: "https://www.mca.gov.in/",
    snippet:
      "PPE is recognized when future economic benefits are probable and cost is reliably measurable; initial cost includes purchase price, non-refundable duties, freight, installation & testing, net of refundable GST Input Tax Credit (ITC).",
  },
  {
    keywords: ["gst", "itc", "hsn", "sac", "8457", "8502", "9973", "tds", "194c", "194j"],
    title: "India GST (HSN/SAC) & Capital Goods ITC Compliance",
    url: "https://www.gst.gov.in/",
    snippet:
      "Industrial CNC machining centers (HSN 8457) & DG sets (HSN 8502) typically attract 18% GST; software licensing SAC 997331 attracts 18% GST. Under Sec. 16(3) of CGST Act, depreciation/amortisation cannot be claimed on the GST tax component if Input Tax Credit (ITC) is availed.",
  },
  {
    keywords: ["cnc", "bfw", "bharat fritz werner", "machining"],
    title: "Bharat Fritz Werner Ltd. (BFW) — Industrial CNC Machines",
    url: "https://www.bfw.co.in/",
    snippet:
      "Bharat Fritz Werner (BFW), headquartered in Bengaluru, India, is one of India's largest CNC machine tool manufacturers (VMCs like BMV series, HMCs, and 5-axis machining centers for automotive and precision engineering).",
  },
  {
    keywords: ["thermax", "boiler", "steam"],
    title: "Thermax Limited — Industrial Boilers & Thermal Energy",
    url: "https://www.thermaxglobal.com/",
    snippet:
      "Thermax Limited (Pune, India) manufactures IBR-certified packaged steam boilers (such as Revomax), chillers, and captive energy systems requiring periodic IBR safety certification and water-chemistry maintenance.",
  },
  {
    keywords: ["kirloskar", "diesel generator", "dg set", "cpcb"],
    title: "Kirloskar Oil Engines (KOEL) & CPCB-IV+ Emission Norms",
    url: "https://www.kirloskaroilengines.com/",
    snippet:
      "Kirloskar industrial DG sets (500 kVA class) follow CPCB-IV+ emission standards in India, requiring 250/500-hour preventive lube/filter PM schedules and annual electrical inspector compliance.",
  },
  {
    keywords: ["siemens", "nx", "cad", "cam", "plm"],
    title: "Siemens NX CAD/CAM & PLM Enterprise Licensing",
    url: "https://plm.sw.siemens.com/",
    snippet:
      "Siemens NX CAD/CAM software licenses represent intangible engineering IP capitalized at license + implementation cost and amortised over contractual / economic life under Ind AS 38.",
  },
];

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(Number(dec)))
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

async function fetchWithTimeout(
  url: string,
  accept = "application/json",
  timeoutMs = 3800
): Promise<string | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        Accept: accept,
        "Accept-Language": "en-IN,en;q=0.9",
      },
    });
    if (!res.ok) return null;
    return await res.text();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchJsonWithTimeout(url: string, timeoutMs = 3800) {
  const txt = await fetchWithTimeout(url, "application/json", timeoutMs);
  if (!txt) return null;
  try {
    return JSON.parse(txt);
  } catch {
    return null;
  }
}

export function cleanSearchTerms(rawQuery: string): string {
  return rawQuery
    .replace(
      /\b(search google for|google search for|search google|search web for|on google|via google|on the internet|what is|what are|who is|who are|where is|where are|when was|when were|why is|why do|why does|how does|how do|how is|how are|how to|tell me about|explain to me|explain|look up|lookup|search for|search|find out|please|kindly|compare|with our|with erp|our erp|real world|real-world|summary|risks|risk|expiring|renewal|draft|email|compliance|alerts|alert)\b/gi,
      " "
    )
    .replace(/\b(the|a|an|of|for|in|on|to|and|or|by|with|about|work|does|do)\b/gi, " ")
    .replace(/AST-[A-Z]+-\d+/gi, " ")
    .replace(/EMP-\d+/gi, " ")
    .replace(/CAT-[A-Z]+/gi, " ")
    .replace(/[?!.,]+$/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function unwrapDdgHref(rawHref: string): string {
  try {
    const clean = decodeHtmlEntities(rawHref);
    if (clean.includes("uddg=")) {
      const m = clean.match(/uddg=([^&]+)/);
      if (m) return decodeURIComponent(m[1]);
    }
    if (clean.startsWith("//")) return `https:${clean}`;
    if (clean.startsWith("http")) return clean;
    return "https://duckduckgo.com";
  } catch {
    return "https://duckduckgo.com";
  }
}

async function searchDuckDuckGoWebHtml(
  query: string
): Promise<WebKnowledgeSource[]> {
  const html = await fetchWithTimeout(
    `https://html.duckduckgo.com/html/?q=${encodeURIComponent(query)}`,
    "text/html,application/xhtml+xml",
    4200
  );
  if (!html) return [];

  const results: WebKnowledgeSource[] = [];
  const blockRegex =
    /<a[^>]*class="[^"]*result__a[^"]*"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>[\s\S]*?(?:<a[^>]*class="[^"]*result__snippet[^"]*"[^>]*>([\s\S]*?)<\/a>|<div[^>]*class="[^"]*result__snippet[^"]*"[^>]*>([\s\S]*?)<\/div>)?/gi;

  let m: RegExpExecArray | null;
  while ((m = blockRegex.exec(html)) !== null && results.length < 4) {
    const href = unwrapDdgHref(m[1] || "");
    const title = decodeHtmlEntities(m[2] || "");
    const snippet = decodeHtmlEntities(m[3] || m[4] || "");
    if (!title || title.length < 3 || !href.startsWith("http")) continue;
    // Skip ad redirects
    if (href.includes("duckduckgo.com/y.js")) continue;
    results.push({
      title,
      url: href,
      snippet: snippet || `Web result from ${new URL(href).hostname}`,
      provider: "Web Search",
    });
  }
  return results;
}

async function searchGoogleNewsRss(
  query: string
): Promise<WebKnowledgeSource[]> {
  const xml = await fetchWithTimeout(
    `https://news.google.com/rss/search?q=${encodeURIComponent(
      query
    )}&hl=en-IN&gl=IN&ceid=IN:en`,
    "application/rss+xml, application/xml, text/xml",
    4000
  );
  if (!xml) return [];

  const results: WebKnowledgeSource[] = [];
  const itemRegex = /<item>([\s\S]*?)<\/item>/gi;
  let m: RegExpExecArray | null;
  while ((m = itemRegex.exec(xml)) !== null && results.length < 3) {
    const block = m[1];
    const titleM = block.match(/<title>([\s\S]*?)<\/title>/i);
    const linkM = block.match(/<link>([\s\S]*?)<\/link>/i);
    const sourceM = block.match(/<source[^>]*>([\s\S]*?)<\/source>/i);
    const pubDateM = block.match(/<pubDate>([\s\S]*?)<\/pubDate>/i);

    const rawTitle = decodeHtmlEntities(titleM?.[1] ?? "");
    const link = decodeHtmlEntities(linkM?.[1] ?? "https://news.google.com");
    const publisher = decodeHtmlEntities(sourceM?.[1] ?? "Google News");
    const dateShort = pubDateM?.[1]
      ? new Date(pubDateM[1]).toLocaleDateString("en-IN", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        })
      : "";

    if (!rawTitle) continue;
    const cleanTitle = rawTitle.replace(/\s+-\s+[^-]+$/, "").trim();
    results.push({
      title: cleanTitle || rawTitle,
      url: link,
      snippet: `${publisher}${dateShort ? ` (${dateShort})` : ""}: ${rawTitle}`,
      provider: "Google News",
    });
  }
  return results;
}

export function tryEvaluateSimpleMath(rawQuery: string): string | null {
  const q = rawQuery.trim();
  const pctMatch = q.match(
    /(\d+(?:\.\d+)?)\s*%\s*of\s*(?:inr|rs\.?|₹)?\s*([\d,]+(?:\.\d+)?)/i
  );
  if (pctMatch) {
    const pct = Number(pctMatch[1]);
    const base = Number(pctMatch[2].replace(/,/g, ""));
    if (Number.isFinite(pct) && Number.isFinite(base)) {
      const val = (pct / 100) * base;
      return `**${pct}%** of **${base.toLocaleString("en-IN")}** is **${val.toLocaleString(
        "en-IN",
        { maximumFractionDigits: 2 }
      )}**.`;
    }
  }

  const exprMatch = q.match(
    /^(?:what is|calculate|compute|solve|evaluate)?\s*([-+/*().\d\s]{3,40})\s*\??$/i
  );
  if (exprMatch && /[\d].*[-+/*]/.test(exprMatch[1])) {
    const sanitized = exprMatch[1].replace(/[^-+/*().\d\s]/g, "");
    try {
      const fn = new Function(`"use strict"; return (${sanitized});`);
      const out = Number(fn());
      if (Number.isFinite(out)) {
        return `**${sanitized.trim()}** = **${out.toLocaleString("en-IN", {
          maximumFractionDigits: 4,
        })}**.`;
      }
    } catch {
      return null;
    }
  }
  return null;
}

function buildGenerativeAnswer(
  rawQuery: string,
  sources: WebKnowledgeSource[]
): string {
  if (sources.length === 0) return "";

  const nonSearchLinkSources = sources.filter(
    (s) => s.provider !== "Google Search"
  );
  if (nonSearchLinkSources.length === 0) return "";

  const informative = nonSearchLinkSources.filter(
    (s) => s.snippet && !s.snippet.startsWith("Web result from ")
  );
  const ordered = informative.length > 0 ? informative : nonSearchLinkSources;
  const primary = ordered[0];
  const secondary = ordered.slice(1, 3);

  const lines: string[] = [];
  lines.push(primary.snippet);

  if (secondary.length > 0) {
    lines.push("");
    lines.push("**Additional Findings from Google & Web Sources:**");
    for (const s of secondary) {
      lines.push(`• **${s.title}** (${s.provider}): ${s.snippet}`);
    }
  }

  const googleQueryUrl = `https://www.google.com/search?q=${encodeURIComponent(
    cleanSearchTerms(rawQuery) || rawQuery
  )}`;
  lines.push("");
  lines.push(
    `Checked live web results (${Array.from(
      new Set(nonSearchLinkSources.map((s) => s.provider))
    ).join(", ")}) — you can also inspect sources or [open Google Search](${googleQueryUrl}) below.`
  );

  return lines.join("\n");
}

export async function searchRealWorldWeb(
  rawQuery: string
): Promise<WebSearchResult> {
  const qLower = rawQuery.toLowerCase();
  const sources: WebKnowledgeSource[] = [];

  // 1. Check built-in Indian statutory & OEM benchmark KB first
  for (const item of STATUTORY_AND_OEM_KB) {
    if (item.keywords.some((kw) => qLower.includes(kw))) {
      sources.push({
        title: item.title,
        url: item.url,
        snippet: item.snippet,
        provider: "Statutory Knowledge Base",
      });
    }
  }

  // 2. Clean search phrase preserving key nouns/intent
  const cleaned = cleanSearchTerms(rawQuery);
  const effectiveQuery = cleaned.length >= 2 ? cleaned : rawQuery.trim();
  const queryTerms = effectiveQuery
    .toLowerCase()
    .split(/\s+/)
    .filter((w) => w.length >= 3);

  if (queryTerms.length === 0) {
    const topSources = sources.slice(0, 4);
    return {
      query: rawQuery,
      sources: topSources,
      synthesizedSummary: topSources
        .map((s) => `• **${s.title}** (${s.provider}): ${s.snippet}`)
        .join("\n"),
      generativeAnswer: buildGenerativeAnswer(rawQuery, topSources),
    };
  }

  const wikiSearchUrl = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
    effectiveQuery
  )}&srlimit=3&format=json&origin=*`;
  const ddgUrl = `https://api.duckduckgo.com/?q=${encodeURIComponent(
    effectiveQuery
  )}&format=json&no_html=1&skip_redirect=1`;

  const wantsNewsOrCurrent =
    /\b(latest|news|today|current|price|rate|2025|2026|winner|update|trend)\b/i.test(
      rawQuery
    );

  // Query live Wikipedia, DDG Instant Answer, DDG Web HTML, and Google News RSS in parallel
  const [wikiData, ddgData, ddgWebHits, gNewsHits] = await Promise.all([
    fetchJsonWithTimeout(wikiSearchUrl),
    fetchJsonWithTimeout(ddgUrl),
    searchDuckDuckGoWebHtml(effectiveQuery),
    searchGoogleNewsRss(effectiveQuery),
  ]);

  if (ddgData?.AbstractText && String(ddgData.AbstractText).trim()) {
    sources.push({
      title: String(ddgData.Heading || effectiveQuery),
      url: String(ddgData.AbstractURL || "https://duckduckgo.com"),
      snippet: String(ddgData.AbstractText).slice(0, 360),
      provider: "DuckDuckGo",
    });
  } else if (Array.isArray(ddgData?.RelatedTopics)) {
    const firstTopic = ddgData.RelatedTopics.find(
      (rt: { Text?: string; FirstURL?: string }) => rt?.Text && rt?.FirstURL
    );
    if (firstTopic) {
      sources.push({
        title: effectiveQuery,
        url: String(firstTopic.FirstURL),
        snippet: String(firstTopic.Text).slice(0, 320),
        provider: "DuckDuckGo",
      });
    }
  }

  const wikiHits = wikiData?.query?.search;
  if (Array.isArray(wikiHits) && wikiHits.length > 0) {
    const bestHit = wikiHits.find(
      (hit: { title?: string; snippet?: string }) => {
        const text = `${String(hit.title ?? "")} ${String(
          hit.snippet ?? ""
        )}`.toLowerCase();
        return queryTerms.some((term) => text.includes(term));
      }
    );
    const topTitle = bestHit ? String(bestHit.title ?? "") : "";
    const summaryData = topTitle
      ? await fetchJsonWithTimeout(
          `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(
            topTitle.replace(/\s+/g, "_")
          )}`
        )
      : null;

    if (summaryData?.extract) {
      const extractLower = `${String(summaryData.title ?? "")} ${String(
        summaryData.extract
      )}`.toLowerCase();
      if (queryTerms.some((term) => extractLower.includes(term))) {
        sources.push({
          title: String(summaryData.title || topTitle),
          url:
            summaryData.content_urls?.desktop?.page ||
            `https://en.wikipedia.org/wiki/${encodeURIComponent(
              topTitle.replace(/\s+/g, "_")
            )}`,
          snippet: String(summaryData.extract).slice(0, 380),
          provider: "Wikipedia",
        });
      }
    }
  }

  if (wantsNewsOrCurrent && gNewsHits.length > 0) {
    sources.push(...gNewsHits);
    sources.push(...ddgWebHits);
  } else {
    sources.push(...ddgWebHits);
    sources.push(...gNewsHits);
  }

  // Always include direct Google Search citation link when web sources were queried
  const googleSearchUrl = `https://www.google.com/search?q=${encodeURIComponent(
    effectiveQuery
  )}`;
  if (sources.length > 0) {
    sources.push({
      title: `Google Search: ${effectiveQuery}`,
      url: googleSearchUrl,
      snippet: `Search Google for live results on "${effectiveQuery}".`,
      provider: "Google Search",
    });
  }

  const deduped: WebKnowledgeSource[] = [];
  const seen = new Set<string>();
  for (const s of sources) {
    const key = s.title.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      deduped.push(s);
    }
  }

  const topSources = deduped.slice(0, 5);
  const synthesizedSummary =
    topSources.length > 0
      ? topSources
          .filter((s) => s.provider !== "Google Search")
          .map((s) => `• **${s.title}** (${s.provider}): ${s.snippet}`)
          .join("\n")
      : "";

  return {
    query: effectiveQuery,
    sources: topSources,
    synthesizedSummary,
    generativeAnswer: buildGenerativeAnswer(rawQuery, topSources),
  };
}
