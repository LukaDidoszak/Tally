import { IRS_2026 } from "../lib/finance.js";
import { money, pct } from "../lib/format.js";

function positive(value) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.max(0, number) : 0;
}

export default {
  id: "backdoor-roth",
  navTitle: "Backdoor Roth",
  title: "Backdoor Roth IRA: Pro-Rata Tax and Conversion Value",
  category: "investing",
  icon: "swap",
  blurb: "What a conversion really costs when you already hold pre-tax IRA money.",
  lede: "A backdoor Roth is a non-deductible IRA contribution followed by a conversion. If all of your IRA money is after-tax, the conversion is nearly tax-free. If you also hold pre-tax IRA dollars, the pro-rata rule makes part of every conversion taxable — and that is where the surprises come from. This page shows the tax due, the remaining basis and the long-run value of converting versus not converting.",

  fields: [
    {
      key: "traditionalBalance",
      label: "Existing traditional IRA balance",
      type: "money",
      value: 20000,
      min: 0,
      step: 1000,
      hint: "Total pre-tax and after-tax money in all traditional, SEP and SIMPLE IRAs on December 31.",
      group: "Your IRAs",
      slider: { min: 0, max: 500000, step: 1000 },
    },
    {
      key: "basis",
      label: "Existing after-tax basis",
      type: "money",
      value: 5000,
      min: 0,
      step: 500,
      hint: "Non-deductible contributions already made, tracked on Form 8606.",
      group: "Your IRAs",
    },
    {
      key: "newContribution",
      label: "New non-deductible contribution",
      type: "money",
      value: 7500,
      min: 0,
      step: 500,
      hint: `The 2026 IRA limit is ${money(IRS_2026.ira)} (${money(
        IRS_2026.ira + IRS_2026.iraCatchUp
      )} at 50+).`,
      group: "Your IRAs",
    },
    {
      key: "conversionAmount",
      label: "Amount you convert to Roth",
      type: "money",
      value: 27500,
      min: 0,
      step: 500,
      hint: "You can convert any amount up to the total IRA balance. There is no income limit on conversions.",
      group: "The conversion",
      slider: { min: 0, max: 200000, step: 500 },
    },
    {
      key: "marginalTaxRate",
      label: "Tax rate on the conversion",
      type: "percent",
      value: 24,
      min: 0,
      max: 50,
      step: 0.5,
      hint: "Federal plus state ordinary income rate, including any NIIT or IRMAA effects.",
      group: "The conversion",
    },
    {
      key: "years",
      label: "Years to hold the Roth",
      type: "number",
      value: 10,
      min: 1,
      max: 50,
      step: 1,
      suffix: "yrs",
      group: "Long-run comparison",
      slider: { min: 1, max: 40, step: 1 },
    },
    {
      key: "growthRate",
      label: "Annual investment return",
      type: "percent",
      value: 6,
      min: 0,
      max: 15,
      step: 0.1,
      group: "Long-run comparison",
    },
    {
      key: "retirementTaxRate",
      label: "Tax rate on traditional withdrawals",
      type: "percent",
      value: 22,
      min: 0,
      max: 50,
      step: 0.5,
      hint: "The rate you expect to pay when the remaining pre-tax money comes out.",
      group: "Long-run comparison",
    },
    {
      key: "capitalGainsRate",
      label: "Tax rate on a taxable account",
      type: "percent",
      value: 15,
      min: 0,
      max: 40,
      step: 0.5,
      hint: "Used for the side account if you pay the conversion tax from savings and invest it instead.",
      group: "Long-run comparison",
    },
  ],

  compute(v) {
    const traditional = positive(v.traditionalBalance);
    const newContribution = positive(v.newContribution);
    const totalIra = traditional + newContribution;
    const existingBasis = Math.min(positive(v.basis), totalIra);
    const basisTotal = Math.min(existingBasis + newContribution, totalIra);
    const preTax = Math.max(0, totalIra - basisTotal);
    const taxableShare = totalIra > 0 ? Math.max(0, 1 - basisTotal / totalIra) : 0;

    const requested = positive(v.conversionAmount);
    const conversion = Math.min(requested, totalIra);
    const taxablePortion = conversion * taxableShare;
    const taxRate = Math.min(60, Math.max(0, Number(v.marginalTaxRate) || 0));
    const taxDue = taxablePortion * (taxRate / 100);

    const years = Math.max(1, Math.min(50, Math.round(Number(v.years) || 10)));
    const growth = Math.max(0, Number(v.growthRate) || 0) / 100;
    const retirementRate = Math.min(60, Math.max(0, Number(v.retirementTaxRate) || 0)) / 100;
    const gainsRate = Math.min(50, Math.max(0, Number(v.capitalGainsRate) || 0)) / 100;

    const remaining = Math.max(0, totalIra - conversion);
    const growthFactor = Math.pow(1 + growth, years);
    const rothValue = conversion * growthFactor;
    const remainingValue = remaining * growthFactor;
    const remainingAfterTax = remainingValue * (1 - retirementRate);
    // The conversion tax is paid from savings, so it reduces net wealth in the
    // convert path. The no-convert path invests that same tax in a side account.
    const convertTotal = rothValue + remainingAfterTax - taxDue;

    const noConvertIra = totalIra * growthFactor;
    const noConvertIraAfterTax = noConvertIra * (1 - retirementRate);
    const sideAccount = taxDue * growthFactor;
    const sideGain = Math.max(0, sideAccount - taxDue);
    const sideAfterTax = sideAccount - sideGain * gainsRate;
    const noConvertTotal = noConvertIraAfterTax + sideAfterTax;

    const difference = convertTotal - noConvertTotal;
    const convertWins = difference >= 0;

    const pathAt = (year) => {
      const factor = Math.pow(1 + growth, year);
      const roth = conversion * factor;
      const remainingAfter = remaining * factor * (1 - retirementRate);
      const side = taxDue * factor;
      const sideTaxed = side - Math.max(0, side - taxDue) * gainsRate;
      const noConvert = totalIra * factor * (1 - retirementRate) + sideTaxed;
      return { convert: roth + remainingAfter - taxDue, noConvert };
    };

    let breakEven = null;
    for (let year = 0; year <= 60; year += 1) {
      const path = pathAt(year);
      if (path.convert >= path.noConvert - 0.005) {
        breakEven = year;
        break;
      }
    }

    const labels = [];
    const convertSeries = [];
    const rothSeries = [];
    const noConvertSeries = [];
    const chartYears = Math.min(40, years);
    for (let year = 0; year <= chartYears; year += 1) {
      const factor = Math.pow(1 + growth, year);
      labels.push(`Year ${year}`);
      const path = pathAt(year);
      convertSeries.push(path.convert);
      rothSeries.push(conversion * factor);
      noConvertSeries.push(path.noConvert);
    }

    const tableYears = [...new Set([0, 5, 10, 15, 20, years])]
      .filter((year) => year <= years)
      .sort((left, right) => left - right);
    const tableRows = tableYears.map((year) => {
      const path = pathAt(year);
      return [
        `Year ${year}`,
        money(conversion * Math.pow(1 + growth, year)),
        money(path.convert),
        money(path.noConvert),
        money(path.convert - path.noConvert),
      ];
    });

    const warnings = [];
    if (totalIra <= 0) {
      warnings.push(
        "Enter a positive IRA balance and contribution. With no IRA money there is nothing to convert."
      );
    }
    if (positive(v.basis) > totalIra && totalIra > 0) {
      warnings.push(
        "After-tax basis cannot exceed the total IRA balance. The basis was capped at the balance for this estimate."
      );
    }
    if (requested > totalIra + 0.01) {
      warnings.push(
        `The conversion was capped at the ${money(
          totalIra
        )} IRA balance. Convert no more than you hold.`
      );
    }
    if (newContribution > IRS_2026.ira + IRS_2026.iraCatchUp) {
      warnings.push(
        `The 2026 IRA contribution limit is ${money(IRS_2026.ira)}, or ${money(
          IRS_2026.ira + IRS_2026.iraCatchUp
        )} at 50+. An excess contribution needs to be corrected.`
      );
    }
    if (taxableShare > 0.05 && conversion > 0) {
      warnings.push(
        `${pct(taxableShare * 100, 1)} of the conversion is taxable because of the pro-rata rule. Every traditional, SEP and SIMPLE IRA you own on December 31 is included, even accounts you do not convert.`
      );
    }
    if (taxDue > 0) {
      warnings.push(
        `Pay the ${money(
          taxDue
        )} conversion tax from savings, not from the conversion itself. Withholding from the conversion shrinks the amount that reaches the Roth and can trigger a penalty before age 59½.`
      );
    }
    if (remaining > 0.01) {
      warnings.push(
        `Only ${money(conversion)} of the ${money(
          totalIra
        )} IRA is converted. The remaining pre-tax money still faces ordinary income tax and required minimum distributions later.`
      );
    }
    if (retirementRate >= taxRate && conversion > 0 && taxableShare > 0) {
      warnings.push(
        "Your assumed retirement rate is at least as high as the conversion rate, which is the case where paying tax now tends to win. Check that assumption carefully."
      );
    }

    return {
      hero: {
        label:
          conversion <= 0
            ? "No conversion entered"
            : `Roth value after ${years} year${years === 1 ? "" : "s"}`,
        value: money(rothValue),
        note:
          totalIra <= 0
            ? "Add IRA balances to see the conversion."
            : conversion <= 0
              ? "Enter an amount to convert. The page will show the pro-rata tax and the long-run comparison."
              : `Tax due now: ${money(taxDue)}. Converting is ${
                  convertWins ? "ahead" : "behind"
                } by ${money(Math.abs(difference))} after ${years} year${
                  years === 1 ? "" : "s"
                }, once the tax and a taxable side account are counted.`,
      },
      kpis: [
        {
          label: "Taxable share",
          value: pct(taxableShare * 100, 1),
          note: "Of the amount converted",
        },
        {
          label: "Tax due now",
          value: money(taxDue),
          note: `${money(taxablePortion)} of the conversion is taxable`,
        },
        {
          label: "Roth after years",
          value: money(rothValue),
          note: "Tax-free if qualified",
        },
        {
          label: "Break-even",
          value:
            conversion <= 0 || totalIra <= 0
              ? "—"
              : breakEven === null
                ? "After 60 yrs"
                : breakEven === 0
                  ? "Immediately"
                  : `${breakEven} yrs`,
          note:
            conversion <= 0 || totalIra <= 0
              ? "No conversion modeled"
              : "Conversion vs. keeping the IRA",
        },
      ],
      rows: [
        { label: "Existing traditional IRA", value: money(traditional) },
        { label: "New contribution", value: money(newContribution) },
        { label: "Total IRA balance", value: money(totalIra) },
        { label: "After-tax basis (including the new contribution)", value: money(basisTotal) },
        { label: "Pre-tax IRA money", value: money(preTax) },
        { label: "Taxable share of a conversion", value: pct(taxableShare * 100, 2) },
        { label: "Amount converted", value: money(conversion) },
        { label: "Taxable portion", value: money(taxablePortion) },
        { label: "Tax due at conversion", value: money(taxDue), total: true },
        { label: "Remaining traditional IRA", value: money(remaining) },
        {
          label: `Roth balance after ${years} year${years === 1 ? "" : "s"}`,
          value: money(rothValue),
        },
        {
          label: "Remaining IRA after tax",
          value: money(remainingAfterTax),
        },
        { label: "Convert: total after tax", value: money(convertTotal), total: true },
        {
          label: "Don't convert: IRA after tax",
          value: money(noConvertIraAfterTax),
        },
        {
          label: "Taxable side account after tax",
          value: money(sideAfterTax),
        },
        { label: "Don't convert: total after tax", value: money(noConvertTotal), total: true },
        {
          label: convertWins ? "Conversion advantage" : "Conversion cost",
          value: money(Math.abs(difference)),
          total: true,
        },
      ],
      breakdownTitle: "The pro-rata calculation and the long-run comparison",
      warnings,
      charts: [
        {
          type: "line",
          title: "Roth conversion vs. keeping the IRA",
          subtitle: `After-tax value at ${pct(v.growthRate, 1)} growth. The “don't convert” line includes the taxable account funded by the tax you would have paid.`,
          labels,
          fmt: "money",
          series: [
            { name: "Convert: total after tax", values: convertSeries, fill: true },
            { name: "Roth only", values: rothSeries, color: "var(--chart-2)" },
            { name: "Don't convert", values: noConvertSeries, color: "var(--chart-3)", dash: true },
          ],
        },
      ],
      table: {
        title: "Value over time",
        columns: ["Year", "Roth balance", "Convert total", "Don't convert", "Difference"],
        rows: tableRows,
      },
      notes: [
        "The pro-rata rule treats all of your traditional, SEP and SIMPLE IRAs as one account on December 31 of the conversion year. The taxable share is (total IRA balance − after-tax basis) ÷ total IRA balance, rounded to the nearest tenth of a percent on Form 8606.",
        "The new non-deductible contribution becomes part of the basis, which is why making the contribution in the same year improves the taxable share for the whole conversion. Workplace plans such as a 401(k) are not included in the pro-rata calculation.",
        "The conversion tax is assumed to be paid from savings. If you pay it from the conversion instead, less money reaches the Roth, and the withheld amount can be an early distribution subject to a 10% penalty before age 59½.",
        "The comparison credits the no-conversion path with a taxable side account equal to the tax you did not pay. That account grows at the same return but its gains are taxed at the capital gains rate, which is more favorable than ordinary income in most cases.",
        "Roth withdrawals are tax-free only when the account has been open five tax years and you are 59½ or older, disabled, deceased or using a first-time home purchase exception. Contributions come out before earnings.",
        "Required minimum distributions do not apply to Roth IRAs during the owner's life, while traditional IRAs require them starting at age 73 or 75. That flexibility is valuable but is not given a dollar value here.",
        "State tax, IRMAA, the net investment income tax, Roth 401(k) rules and the mega backdoor Roth through after-tax 401(k) contributions are outside this model. The five-year clocks for conversions are also simplified: each conversion has its own five-year period for penalty-free access to its converted earnings.",
      ],
      links: [
        {
          label: "Roth vs. traditional",
          description: "Compare the tax rates on contributions and withdrawals.",
          href: "#/roth-vs-traditional",
        },
        {
          label: "Roth 401(k)",
          description: "A workplace Roth option with different contribution limits.",
          href: "#/roth-401k",
        },
        {
          label: "Max out a 401(k)",
          description: "See how the employee deferral limit works.",
          href: "#/k401-max",
        },
        {
          label: "Required minimum distributions",
          description: "Roths avoid lifetime RMDs; traditional IRAs do not.",
          href: "#/rmd",
        },
        {
          label: "Estimated taxes",
          description: "A conversion can create a safe-harbor question for the same year.",
          href: "#/tax-payments",
        },
      ],
    };
  },
};
