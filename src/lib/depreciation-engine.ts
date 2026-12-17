export type AssetNature = "Tangible" | "Intangible";

export type ChargeType = "Depreciation" | "Amortisation";

export type DepreciationMethod = "SLM" | "WDV" | "Unit of Production";

export type DepreciationRule =
  | "Companies Act 2013 (Schedule II)"
  | "Income Tax Act 1961 (WDV)"
  | "Ind AS / IFRS"
  | "Ind AS 38 / AS 26 (Intangible Amortisation)"
  | "Income Tax Act Sec. 32(1)(ii) (Intangible Block)"
  | "Ind AS 38 — Usage / Revenue-Based Amortisation";

export type DepreciationFrequency = "Monthly" | "Quarterly" | "Annually";

export type DepreciationConvention =
  | "Pro-Rata Daily"
  | "Full Month"
  | "Half-Year (180 Days)";

export function getChargeTypeForNature(nature: AssetNature): ChargeType {
  return nature === "Intangible" ? "Amortisation" : "Depreciation";
}

export function getDefaultRuleForNature(nature: AssetNature): DepreciationRule {
  return nature === "Intangible"
    ? "Ind AS 38 / AS 26 (Intangible Amortisation)"
    : "Companies Act 2013 (Schedule II)";
}

export function isIntangibleRule(rule: string): boolean {
  return (
    rule.includes("Ind AS 38") ||
    rule.includes("AS 26") ||
    rule.includes("Sec. 32(1)(ii)") ||
    rule.toLowerCase().includes("intangible") ||
    rule.toLowerCase().includes("amortisation")
  );
}

export interface DepreciationCalcInput {
  method: DepreciationMethod;
  rule: DepreciationRule;
  assetNature?: AssetNature;
  capitalizedCost: number;
  openingWdv: number;
  scrapValue: number;
  salesValue: number;
  usefulLifeYears: number;
  ratePercent: number;
  frequency: DepreciationFrequency;
  convention: DepreciationConvention;
  totalUnits?: number;
  unitsProduced?: number;
}

export interface DepreciationCalcResult {
  depreciableBase: number;
  effectiveRatePercent: number;
  depPerUnit: number;
  periodDepreciation: number;
  closingWdv: number;
  accumulatedDep: number;
  projectedGainLossOnSale: number;
  isFullyDepreciated: boolean;
}

export interface ScheduleProjectionRow {
  yearIndex: number;
  fiscalYear: string;
  method: DepreciationMethod;
  ratePercent: number;
  openingWdv: number;
  depreciationAmount: number;
  accumulatedDep: number;
  closingWdv: number;
  scrapValue: number;
  estimatedSalesValue: number;
}

export const DEPRECIATION_RULE_PRESETS: {
  rule: DepreciationRule;
  assetNature: AssetNature;
  chargeType: ChargeType;
  defaultMethod: DepreciationMethod;
  defaultConvention: DepreciationConvention;
  residualPercent: number;
  summary: string;
}[] = [
  {
    rule: "Companies Act 2013 (Schedule II)",
    assetNature: "Tangible",
    chargeType: "Depreciation",
    defaultMethod: "WDV",
    defaultConvention: "Pro-Rata Daily",
    residualPercent: 5,
    summary:
      "Tangible: 5% maximum residual/scrap value floor; useful-life based SLM or WDV rates for statutory books.",
  },
  {
    rule: "Income Tax Act 1961 (WDV)",
    assetNature: "Tangible",
    chargeType: "Depreciation",
    defaultMethod: "WDV",
    defaultConvention: "Half-Year (180 Days)",
    residualPercent: 0,
    summary:
      "Tangible: Block-of-assets WDV (15% Plant & Machinery, 40% IT/Computers) with 180-day half-year put-to-use rule.",
  },
  {
    rule: "Ind AS / IFRS",
    assetNature: "Tangible",
    chargeType: "Depreciation",
    defaultMethod: "Unit of Production",
    defaultConvention: "Full Month",
    residualPercent: 5,
    summary:
      "Tangible: Component & economic consumption accounting supporting SLM, WDV, and Unit of Production.",
  },
  {
    rule: "Ind AS 38 / AS 26 (Intangible Amortisation)",
    assetNature: "Intangible",
    chargeType: "Amortisation",
    defaultMethod: "SLM",
    defaultConvention: "Pro-Rata Daily",
    residualPercent: 0,
    summary:
      "Intangible: Systematic Straight-Line amortisation over finite useful life (typically 3–10 yrs) with 0% residual value unless committed third-party buyout.",
  },
  {
    rule: "Income Tax Act Sec. 32(1)(ii) (Intangible Block)",
    assetNature: "Intangible",
    chargeType: "Amortisation",
    defaultMethod: "WDV",
    defaultConvention: "Half-Year (180 Days)",
    residualPercent: 0,
    summary:
      "Intangible: 25% flat WDV tax block for know-how, patents, copyrights, trademarks, licenses & commercial rights.",
  },
  {
    rule: "Ind AS 38 — Usage / Revenue-Based Amortisation",
    assetNature: "Intangible",
    chargeType: "Amortisation",
    defaultMethod: "Unit of Production",
    defaultConvention: "Full Month",
    residualPercent: 0,
    summary:
      "Intangible: Pattern-of-consumption / seat-hour or output-based amortisation for licensed IP, CAD/PLM & production tooling IP.",
  },
];

export function computeSuggestedRate(
  method: DepreciationMethod,
  capitalizedCost: number,
  scrapValue: number,
  usefulLifeYears: number
): number {
  const life = Math.max(1, usefulLifeYears || 10);
  if (method === "SLM") {
    return Number((100 / life).toFixed(2));
  }
  if (method === "WDV") {
    const cost = Math.max(1, capitalizedCost);
    const salvage = Math.max(1, scrapValue > 0 ? scrapValue : cost * 0.05);
    const ratio = Math.min(0.99, salvage / cost);
    const rate = (1 - Math.pow(ratio, 1 / life)) * 100;
    return Number(Math.max(1, Math.min(95, rate)).toFixed(2));
  }
  return 0;
}

export function calculatePeriodDepreciation(
  input: DepreciationCalcInput
): DepreciationCalcResult {
  const cost = Math.max(0, Number(input.capitalizedCost) || 0);
  const opening = Math.max(0, Number(input.openingWdv) || cost);
  const scrap = Math.max(0, Math.min(cost, Number(input.scrapValue) || 0));
  const sales = Math.max(0, Number(input.salesValue) || 0);
  const life = Math.max(1, Number(input.usefulLifeYears) || 10);

  const depreciableBase = Math.max(0, cost - scrap);
  const maxAllowedDep = Math.max(0, opening - scrap);

  const freqFactor =
    input.frequency === "Monthly"
      ? 1 / 12
      : input.frequency === "Quarterly"
      ? 1 / 4
      : 1;
  const convFactor =
    input.convention === "Half-Year (180 Days)" && input.frequency === "Annually"
      ? 0.5
      : 1;

  let effectiveRate = Number(input.ratePercent) || 0;
  let depPerUnit = 0;
  let rawPeriodDep = 0;

  if (input.method === "SLM") {
    if (effectiveRate <= 0) {
      effectiveRate = computeSuggestedRate("SLM", cost, scrap, life);
    }
    const annualDep =
      input.ratePercent > 0
        ? depreciableBase * (effectiveRate / 100)
        : depreciableBase / life;
    rawPeriodDep = annualDep * freqFactor * convFactor;
  } else if (input.method === "WDV") {
    if (effectiveRate <= 0) {
      effectiveRate = computeSuggestedRate("WDV", cost, scrap, life);
    }
    const annualDep = opening * (effectiveRate / 100);
    rawPeriodDep = annualDep * freqFactor * convFactor;
  } else {
    // Unit of Production
    const totalUnits = Math.max(0, Number(input.totalUnits) || 0);
    const produced = Math.max(0, Number(input.unitsProduced) || 0);
    depPerUnit = totalUnits > 0 ? depreciableBase / totalUnits : 0;
    rawPeriodDep = depPerUnit * produced;
  }

  const periodDepreciation = Math.round(
    Math.min(maxAllowedDep, Math.max(0, rawPeriodDep))
  );
  const closingWdv = Math.max(scrap, Math.round(opening - periodDepreciation));
  const accumulatedDep = Math.max(0, Math.round(cost - closingWdv));
  const projectedGainLossOnSale = Math.round(sales - closingWdv);

  return {
    depreciableBase: Math.round(depreciableBase),
    effectiveRatePercent: Number(effectiveRate.toFixed(2)),
    depPerUnit: Number(depPerUnit.toFixed(2)),
    periodDepreciation,
    closingWdv,
    accumulatedDep,
    projectedGainLossOnSale,
    isFullyDepreciated: closingWdv <= scrap,
  };
}

export function generateDepreciationSchedule(
  input: DepreciationCalcInput,
  startFyYear = 2026,
  yearsCount = 6
): ScheduleProjectionRow[] {
  const rows: ScheduleProjectionRow[] = [];
  const cost = Math.max(0, Number(input.capitalizedCost) || 0);
  const scrap = Math.max(0, Math.min(cost, Number(input.scrapValue) || 0));
  const life = Math.max(1, Math.min(20, Number(input.usefulLifeYears) || 10));
  const count = Math.min(yearsCount, life);

  let currentOpening = Math.max(scrap, Number(input.openingWdv) || cost);
  const totalUnits = Math.max(1, Number(input.totalUnits) || 100000);
  const annualUnits =
    Number(input.unitsProduced) > 0
      ? Number(input.unitsProduced)
      : Math.round(totalUnits / life);

  for (let i = 0; i < count; i++) {
    const fyStart = startFyYear + i;
    const fyEndShort = String((fyStart + 1) % 100).padStart(2, "0");
    const fiscalYear = `FY ${fyStart}-${fyEndShort}`;

    const res = calculatePeriodDepreciation({
      ...input,
      openingWdv: currentOpening,
      frequency: "Annually",
      convention: i === 0 ? input.convention : "Pro-Rata Daily",
      unitsProduced: annualUnits,
      totalUnits,
    });

    // Estimated market resale decays smoothly from initial salesValue toward scrap
    const baseSales =
      Number(input.salesValue) > 0 ? Number(input.salesValue) : currentOpening;
    const estSales = Math.max(
      scrap,
      Math.round(
        scrap + (baseSales - scrap) * Math.max(0.15, 1 - (i + 1) / (life + 1))
      )
    );

    rows.push({
      yearIndex: i + 1,
      fiscalYear,
      method: input.method,
      ratePercent: res.effectiveRatePercent,
      openingWdv: Math.round(currentOpening),
      depreciationAmount: res.periodDepreciation,
      accumulatedDep: res.accumulatedDep,
      closingWdv: res.closingWdv,
      scrapValue: Math.round(scrap),
      estimatedSalesValue: estSales,
    });

    currentOpening = res.closingWdv;
    if (currentOpening <= scrap) break;
  }

  return rows;
}
