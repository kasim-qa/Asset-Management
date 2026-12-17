export interface WebKnowledgeSource {
  title: string;
  url: string;
  snippet: string;
  provider: "Wikipedia" | "DuckDuckGo" | "Statutory Knowledge Base";
}

export interface WebSearchResult {
  query: string;
  sources: WebKnowledgeSource[];
  synthesizedSummary: string;
}

const STATUTORY_AND_OEM_KB: {
  keywords: string[];
  title: string;
  url: string;
  snippet: string;
}[] = [
  {
    keywords: ["companies act", "schedule ii", "depreciation", "wdv", "slm", "useful life", "residual"],
    title: "Companies Act 2013 — Schedule II (Useful Life & 5% Residual Floor)",
    url: "https://www.mca.gov.in/",
    snippet:
      "Schedule II prescribes useful lives by asset class (e.g., General Plant & Machinery: 15 yrs, Computers/IT: 3 yrs, Vehicles: 8 yrs, Factory Buildings: 30 yrs) with a normal maximum 5% residual value floor.",
  },
  {
    keywords: ["income tax", "section 32", "sec 32", "tax wdv", "block of assets", "180 days", "half-year"],
    title: "Income Tax Act 1961 — Section 32 Block WDV Rules (India)",
    url: "https://www.incometax.gov.in/",
    snippet:
      "Section 32 applies WDV on block-of-assets without salvage deduction: Plant & Machinery 15%, Computers/Software 40%, Buildings 10%, and Intangible Assets (know-how, patents, copyrights, trademarks, licenses) under Sec. 32(1)(ii) at 25%. Assets put to use <180 days get 50% (half-year) rate in Year 1.",
  },
  {
    keywords: ["ind as 38", "as 26", "intangible", "amortisation", "amortization", "software", "patent", "know-how"],
    title: "Ind AS 38 / AS 26 — Intangible Assets & Amortisation",
    url: "https://www.mca.gov.in/",
    snippet:
      "Ind AS 38 mandates systematic amortisation over finite useful life (typically Straight-Line / usage pattern) with 0% residual value unless an active market or third-party commitment exists. Indefinite-life intangibles require annual impairment testing under Ind AS 36.",
  },
  {
    keywords: ["ind as 16", "as 10", "property plant", "capitalization", "capitalisation", "recognition"],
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

async function fetchJsonWithTimeout(url: string, timeoutMs = 3500) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        "User-Agent": "NEXORA-AssetOne-Agent/1.0 (https://github.com/kasim-qa/Asset-Management)",
        Accept: "application/json",
      },
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export function cleanSearchTerms(rawQuery: string): string {
  return rawQuery
    .replace(/\b(what is|who is|tell me about|look up|lookup|search|find|check|compare|with|our|and|the|for|in|of|to|on|real world|real-world|explain|latest|current|about|show|all|erp|data|summary|risks|risk|expiring|renewal|draft|email|related|compliance|alerts|alert)\b/gi, " ")
    .replace(/AST-[A-Z]+-\d+/gi, " ")
    .replace(/EMP-\d+/gi, " ")
    .replace(/CAT-[A-Z]+/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export async function searchRealWorldWeb(
  rawQuery: string
): Promise<WebSearchResult> {
  const qLower = rawQuery.toLowerCase();
  const sources: WebKnowledgeSource[] = [];

  // 1. Check built-in Indian statutory & OEM benchmark KB first (always instant & accurate)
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

  // 2. Query live open web APIs (Wikipedia Search + Summary & DuckDuckGo Instant Answer) in parallel
  const searchQuery = cleanSearchTerms(rawQuery);
  const queryTerms = searchQuery.toLowerCase().split(/\s+/).filter((w) => w.length >= 3);
  if (queryTerms.length === 0) {
    const topSources = sources.slice(0, 4);
    return {
      query: rawQuery,
      sources: topSources,
      synthesizedSummary: topSources
        .map((s) => `• **${s.title}** (${s.provider}): ${s.snippet}`)
        .join("\n"),
    };
  }

  const wikiSearchUrl = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
    searchQuery
  )}&srlimit=3&format=json&origin=*`;
  const ddgUrl = `https://api.duckduckgo.com/?q=${encodeURIComponent(
    searchQuery
  )}&format=json&no_html=1&skip_redirect=1`;

  const [wikiData, ddgData] = await Promise.all([
    fetchJsonWithTimeout(wikiSearchUrl),
    fetchJsonWithTimeout(ddgUrl),
  ]);

  if (ddgData?.AbstractText && String(ddgData.AbstractText).trim()) {
    sources.push({
      title: String(ddgData.Heading || searchQuery),
      url: String(ddgData.AbstractURL || "https://duckduckgo.com"),
      snippet: String(ddgData.AbstractText).slice(0, 320),
      provider: "DuckDuckGo",
    });
  } else if (Array.isArray(ddgData?.RelatedTopics)) {
    const firstTopic = ddgData.RelatedTopics.find(
      (rt: { Text?: string; FirstURL?: string }) => rt?.Text && rt?.FirstURL
    );
    if (firstTopic) {
      sources.push({
        title: searchQuery,
        url: String(firstTopic.FirstURL),
        snippet: String(firstTopic.Text).slice(0, 280),
        provider: "DuckDuckGo",
      });
    }
  }

  const wikiHits = wikiData?.query?.search;
  if (Array.isArray(wikiHits) && wikiHits.length > 0) {
    // Require relevance: title or snippet must share meaningful overlap with queryTerms
    const bestHit = wikiHits.find((hit: { title?: string; snippet?: string }) => {
      const text = `${String(hit.title ?? "")} ${String(hit.snippet ?? "")}`.toLowerCase();
      return queryTerms.some((term) => text.includes(term));
    });
    const topTitle = bestHit ? String(bestHit.title ?? "") : "";
    const summaryData = topTitle
      ? await fetchJsonWithTimeout(
          `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(
            topTitle.replace(/\s+/g, "_")
          )}`
        )
      : null;

    if (summaryData?.extract) {
      const extractLower = `${String(summaryData.title ?? "")} ${String(summaryData.extract)}`.toLowerCase();
      if (queryTerms.some((term) => extractLower.includes(term))) {
        sources.push({
          title: String(summaryData.title || topTitle),
          url:
            summaryData.content_urls?.desktop?.page ||
            `https://en.wikipedia.org/wiki/${encodeURIComponent(topTitle.replace(/\s+/g, "_"))}`,
          snippet: String(summaryData.extract).slice(0, 360),
          provider: "Wikipedia",
        });
      }
    }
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

  const topSources = deduped.slice(0, 4);
  const synthesizedSummary =
    topSources.length > 0
      ? topSources.map((s) => `• **${s.title}** (${s.provider}): ${s.snippet}`).join("\n")
      : "";

  return {
    query: searchQuery,
    sources: topSources,
    synthesizedSummary,
  };
}
