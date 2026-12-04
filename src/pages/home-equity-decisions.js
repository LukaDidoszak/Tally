import { balanceAt, futureValueOfMonthly, loanPayment } from "../lib/finance.js";
import { money, pct } from "../lib/format.js";

function toNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

function nonNegative(value) {
  return Math.max(0, toNumber(value));
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

const MODES = {
  sell: "Sell the home",
  cashout: "Cash-out refinance",
  payoff: "Pay off vs. invest",
};

export default {
  id: "home-equity-decisions",
  navTitle: "Home equity decisions",
  title: "Home Sale, Cash-Out & Payoff Decisions",
  category: "home",
  icon: "home",
  blurb: "What selling, borrowing against equity, or paying off the mortgage really leaves you with.",
  lede: "Home equity is useful only when you decide what to do with it. Compare the cash left after a sale, the cost of a cash-out refinance, or whether paying down the mortgage beats investing the same money.",

  sources: [
    {
      label: "IRS Topic 701: home sale gain exclusion",
      url: "https://www.irs.gov/taxtopics/tc701",
    },
    {
      label: "CFPB: cash-out refinancing",
      url: "https://www.consumerfinance.gov/ask-cfpb/what-is-a-cash-out-refinance-en-1967/",
    },
  ],

  fields: [
    {
      key: "mode",
      label: "What are you deciding?",
      type: "select",
      value: "sell",
      cast: "string",
      options: Object.entries(MODES).map(([value, label]) => ({ value, label })),
      group: "The decision",
    },
    {
      key: "homeValue",
      label: "Home value",
      type: "money",
      value: 550000,
      min: 0,
      step: 5000,
      group: "The property",
      slider: { min: 100000, max: 2000000, step: 5000 },
    },
    {
      key: "mortgage",
      label: "Mortgage balance",
      type: "money",
      value: 320000,
      min: 0,
      step: 5000,
      group: "The property",
    },
    {
      key: "purchasePrice",
      label: "Original purchase price",
      type: "money",
      value: 420000,
      min: 0,
      step: 5000,
      hint: "Used as the cost basis for the simplified sale-gain estimate.",
      group: "Selling",
    },
    {
      key: "sellingCostPct",
      label: "Selling costs",
      type: "percent",
      value: 6,
      min: 0,
      max: 15,
      step: 0.1,
      hint: "Commissions, title, transfer taxes and seller concessions.",
      group: "Selling",
    },
    {
      key: "exclusion",
      label: "Capital-gains exclusion",
      type: "money",
      value: 500000,
      min: 0,
      step: 5000,
      hint: "Simplified. A qualifying single filer generally excludes up to $250,000; a qualifying joint return up to $500,000.",
      group: "Selling",
    },
    {
      key: "capGainsRate",
      label: "Capital-gains tax rate",
      type: "percent",
      value: 15,
      min: 0,
      max: 40,
      step: 1,
      hint: "Only the gain above the exclusion is taxed in this estimate.",
      group: "Selling",
    },
    {
      key: "currentRate",
      label: "Current mortgage rate",
      type: "percent",
      value: 6,
      min: 0,
      max: 20,
      step: 0.05,
      group: "Mortgage and refinance",
    },
    {
      key: "remainingYears",
      label: "Years left on the mortgage",
      type: "number",
      value: 25,
      min: 1,
      max: 40,
      step: 1,
      suffix: "yrs",
      group: "Mortgage and refinance",
    },
    {
      key: "cashOut",
      label: "Cash to take out",
      type: "money",
      value: 50000,
      min: 0,
      step: 5000,
      group: "Cash-out refinance",
    },
    {
      key: "newRate",
      label: "New refinance rate",
      type: "percent",
      value: 6.5,
      min: 0,
      max: 20,
      step: 0.05,
      group: "Cash-out refinance",
    },
    {
      key: "newTerm",
      label: "New loan term",
      type: "select",
      value: 30,
      options: [
        { value: 30, label: "30 years" },
        { value: 25, label: "25 years" },
        { value: 20, label: "20 years" },
        { value: 15, label: "15 years" },
        { value: 10, label: "10 years" },
      ],
      group: "Cash-out refinance",
    },
    {
      key: "closingCosts",
      label: "Refinance closing costs",
      type: "money",
      value: 6000,
      min: 0,
      step: 250,
      group: "Cash-out refinance",
    },
    {
      key: "financeCosts",
      label: "Finance the closing costs",
      type: "toggle",
      value: false,
      hint: "When off, closing costs reduce the cash you receive at closing.",
      group: "Cash-out refinance",
    },
    {
      key: "payoffAmount",
      label: "Amount used to pay down the mortgage",
      type: "money",
      value: 320000,
      min: 0,
      step: 5000,
      hint: "The comparison invests the same amount instead of paying down the loan.",
      group: "Pay off vs. invest",
    },
    {
      key: "investmentReturn",
      label: "Investment return",
      type: "percent",
      value: 7,
      min: 0,
      max: 20,
      step: 0.1,
      hint: "Before tax. The model applies the tax rate below to the return.",
      group: "Pay off vs. invest",
    },
    {
      key: "investmentTaxRate",
      label: "Tax rate on investment gains",
      type: "percent",
      value: 22,
      min: 0,
      max: 50,
      step: 1,
      hint: "A simplified annual drag, not a full capital-gains calculation.",
      group: "Pay off vs. invest",
    },
    {
      key: "years",
      label: "Comparison period",
      type: "number",
      value: 10,
      min: 1,
      max: 40,
      step: 1,
      suffix: "yrs",
      group: "Pay off vs. invest",
    },
  ],

  syncFields({ form, state }) {
    const mode = MODES[state.mode] ? state.mode : "sell";
    const visible = {
      sell: new Set(["mode", "homeValue", "mortgage", "purchasePrice", "sellingCostPct", "exclusion", "capGainsRate"]),
      cashout: new Set([
        "mode",
        "homeValue",
        "mortgage",
        "currentRate",
        "remainingYears",
        "cashOut",
        "newRate",
        "newTerm",
        "closingCosts",
        "financeCosts",
      ]),
      payoff: new Set([
        "mode",
        "homeValue",
        "mortgage",
        "currentRate",
        "remainingYears",
        "payoffAmount",
        "investmentReturn",
        "investmentTaxRate",
        "years",
      ]),
    }[mode];

    form.querySelectorAll(".field").forEach((field) => {
      const key = field.querySelector("[data-key]")?.dataset.key;
      if (key) field.hidden = !visible.has(key);
    });
    form.querySelectorAll(".field-group").forEach((group) => {
      group.hidden = Array.from(group.querySelectorAll(".field")).every((field) => field.hidden);
    });
  },

  compute(v) {
    const mode = MODES[v.mode] ? v.mode : "sell";
    const homeValue = nonNegative(v.homeValue);
    const mortgage = nonNegative(v.mortgage);
    const years = clamp(Math.round(toNumber(v.years)), 1, 40);

    if (mode === "sell") {
      const sellingCostPct = clamp(toNumber(v.sellingCostPct), 0, 15);
      const sellingCosts = homeValue * (sellingCostPct / 100);
      const amountRealized = homeValue - sellingCosts;
      const netBeforeTax = amountRealized - mortgage;
      const gain = Math.max(0, amountRealized - nonNegative(v.purchasePrice));
      const exclusion = nonNegative(v.exclusion);
      const excluded = Math.min(gain, exclusion);
      const taxableGain = Math.max(0, gain - excluded);
      const tax = taxableGain * (clamp(toNumber(v.capGainsRate), 0, 40) / 100);
      const proceeds = netBeforeTax - tax;

      return {
        hero: {
          label: "Estimated cash after selling",
          value: money(proceeds),
          note: `${money(homeValue)} sale price, ${money(sellingCosts)} selling costs, ${money(mortgage)} mortgage payoff${
            tax > 0 ? ` and ${money(tax)} capital-gains tax` : " and no federal capital-gains tax in this estimate"
          }.`,
        },
        kpis: [
          { label: "Sale price", value: money(homeValue) },
          { label: "Selling costs", value: money(sellingCosts), note: `${pct(sellingCostPct, 1)} of price` },
          { label: "Mortgage payoff", value: money(mortgage) },
          { label: "Taxable gain", value: money(taxableGain), note: `${money(excluded)} excluded` },
        ],
        rows: [
          { label: "Home value", value: money(homeValue) },
          {
            label: "Selling costs",
            value: sellingCosts > 0 ? `-${money(sellingCosts)}` : money(0),
          },
          { label: "Net before mortgage", value: money(amountRealized) },
          {
            label: "Mortgage payoff",
            value: mortgage > 0 ? `-${money(mortgage)}` : money(0),
          },
          { label: "Realized gain", value: money(gain) },
          { label: "Exclusion used", value: money(excluded) },
          { label: "Taxable gain", value: money(taxableGain) },
          { label: "Estimated capital-gains tax", value: money(tax) },
          { label: "Cash proceeds", value: money(proceeds), total: true },
        ],
        breakdownTitle: "Where the sale price goes",
        warnings: [
          ...(proceeds < 0
            ? [`The sale would leave you about ${money(Math.abs(proceeds))} short of paying off the mortgage and costs.`]
            : []),
          ...(taxableGain > 0
            ? [
                "The exclusion is simplified. Ownership-and-use tests, prior exclusions, depreciation, state tax and the actual basis can change the taxable gain.",
              ]
            : []),
          ...(homeValue > 0 && mortgage > homeValue
            ? ["The mortgage is larger than the estimated sale price. A short sale or bringing cash to closing may be required."]
            : []),
        ],
        charts: [
          {
            type: "bar",
            title: "Sale proceeds bridge",
            subtitle: "The sale price pays selling costs, the mortgage and any tax before cash reaches you.",
            labels: ["Sale price", "Selling costs", "Mortgage", "Tax", "Cash proceeds"],
            fmt: "money",
            series: [
              {
                name: "Amount",
                values: [homeValue, -sellingCosts, -mortgage, -tax, proceeds],
              },
            ],
          },
        ],
        table: {
          title: "Sale worksheet",
          columns: ["Item", "Amount"],
          rows: [
            ["Sale price", money(homeValue)],
            ["Selling costs", money(sellingCosts)],
            ["Net sale price", money(amountRealized)],
            ["Mortgage payoff", money(mortgage)],
            ["Capital-gains exclusion", money(excluded)],
            ["Taxable gain", money(taxableGain)],
            ["Estimated tax", money(tax)],
            ["Cash after sale", money(proceeds)],
          ],
        },
        notes: [
          "The capital-gains exclusion is a simplified federal estimate. The $250,000/$500,000 exclusion generally requires ownership and use for two of the five years before the sale, and it cannot be used more often than every two years in most cases.",
          "Selling costs vary by market and negotiation. Commissions, title insurance, transfer taxes, repairs and concessions are all lumped into the percentage you enter.",
          "The mortgage payoff is assumed to be the only lien. A HELOC, second mortgage or property-tax lien would reduce the proceeds further.",
          "State income tax, depreciation recapture, special assessments and HOA transfer fees are not included. This is not legal or tax advice; confirm the numbers with a tax professional and the closing settlement statement.",
        ],
      };
    }

    if (mode === "cashout") {
      const currentRate = clamp(toNumber(v.currentRate), 0, 20);
      const currentYears = clamp(toNumber(v.remainingYears), 1, 40);
      const cashOut = nonNegative(v.cashOut);
      const newRate = clamp(toNumber(v.newRate), 0, 20);
      const newTerm = clamp(toNumber(v.newTerm), 1, 40);
      const closingCosts = nonNegative(v.closingCosts);
      const financeCosts = Boolean(v.financeCosts);
      const newLoan = mortgage + cashOut + (financeCosts ? closingCosts : 0);
      const cashReceived = Math.max(0, cashOut - (financeCosts ? 0 : closingCosts));
      const currentPayment = loanPayment(mortgage, currentRate, currentYears);
      const newPayment = loanPayment(newLoan, newRate, newTerm);
      const paymentChange = newPayment - currentPayment;
      const cltv = homeValue > 0 ? (newLoan / homeValue) * 100 : 0;

      return {
        hero: {
          label: "Cash received at closing",
          value: money(cashReceived),
          note: `The new loan is ${money(newLoan)} at ${pct(newRate, 2)} for ${newTerm} years. The payment ${
            paymentChange >= 0 ? "rises" : "falls"
          } by ${money(Math.abs(paymentChange))} a month.`,
        },
        kpis: [
          { label: "New loan", value: money(newLoan) },
          { label: "Payment change", value: `${paymentChange >= 0 ? "+" : "-"}${money(Math.abs(paymentChange))}`, note: "Per month" },
          { label: "New payment", value: money(newPayment) },
          { label: "Loan-to-value", value: pct(cltv, 1), note: cltv > 80 ? "PMI may apply" : "Below 80% LTV" },
        ],
        rows: [
          { label: "Current mortgage", value: money(mortgage) },
          { label: "Cash taken out", value: money(cashOut) },
          { label: "Closing costs", value: money(closingCosts) },
          { label: "Closing costs financed", value: financeCosts ? "Yes" : "No" },
          { label: "New loan balance", value: money(newLoan) },
          { label: "Cash received", value: money(cashReceived) },
          { label: "Current payment", value: money(currentPayment) },
          { label: "New payment", value: money(newPayment) },
          { label: "Monthly change", value: `${paymentChange >= 0 ? "+" : "-"}${money(Math.abs(paymentChange))}`, total: true },
          { label: "Break-even investment return", value: pct(newRate, 2) },
        ],
        breakdownTitle: "The refinance",
        warnings: [
          ...(cashReceived <= 0 && cashOut > 0
            ? ["Closing costs consume the entire cash-out amount. You would owe more without receiving cash."]
            : []),
          ...(cltv > 90
            ? [`The new loan is ${pct(cltv, 1)} of the home value. Lenders may require mortgage insurance or decline the loan.`]
            : []),
          ...(paymentChange > 0
            ? [`The payment rises by ${money(paymentChange)} a month. The cash out is borrowed money, not income.`]
            : []),
        ],
        charts: [
          {
            type: "bar",
            title: "Current vs. cash-out mortgage",
            subtitle: "A cash-out refinance replaces the old loan with a larger one.",
            labels: ["Current loan", "New loan", "Current payment", "New payment"],
            fmt: "money",
            series: [{ name: "Amount", values: [mortgage, newLoan, currentPayment, newPayment] }],
          },
        ],
        table: {
          title: "Current vs. cash-out refinance",
          columns: ["", "Current mortgage", "Cash-out refinance"],
          rows: [
            ["Rate", pct(currentRate, 2), pct(newRate, 2)],
            ["Term", `${currentYears} years left`, `${newTerm} years`],
            ["Loan balance", money(mortgage), money(newLoan)],
            ["Monthly payment", money(currentPayment), money(newPayment)],
            ["Cash received", "—", money(cashReceived)],
            ["Closing costs", "—", money(closingCosts)],
          ],
        },
        notes: [
          "The break-even return is the after-tax investment return that would need to beat the new mortgage rate. It is a rough benchmark, not a projection; investments can lose money and the mortgage interest is a contractual cost.",
          "Closing costs can be paid in cash or financed. Financing them raises the loan balance and the interest, but preserves more cash at closing.",
          "A cash-out refinance resets the amortization schedule and may replace a low-rate first mortgage. Compare the full new loan with keeping the old mortgage and using a HELOC or home-equity loan.",
          "The estimate ignores points, lender credits, prepayment penalties, escrow adjustments, PMI and the tax treatment of mortgage interest. Use Loan Estimates from multiple lenders.",
          "Borrowing against home equity puts the house at risk if you cannot repay. This is a planning estimate, not a recommendation or legal advice.",
        ],
      };
    }

    const currentRate = clamp(toNumber(v.currentRate), 0, 20);
    const remainingYears = clamp(toNumber(v.remainingYears), 1, 40);
    const payoff = Math.min(mortgage, nonNegative(v.payoffAmount));
    const investmentReturn = clamp(toNumber(v.investmentReturn), 0, 20);
    const taxRate = clamp(toNumber(v.investmentTaxRate), 0, 50);
    const afterTaxReturn = investmentReturn * (1 - taxRate / 100);
    const paymentBefore = loanPayment(mortgage, currentRate, remainingYears);
    const remainingLoan = Math.max(0, mortgage - payoff);
    const paymentAfter = remainingLoan > 0 ? loanPayment(remainingLoan, currentRate, remainingYears) : 0;
    const freedMonthly = Math.max(0, paymentBefore - paymentAfter);
    const balanceAAfter = (year) =>
      balanceAt(remainingLoan, currentRate, remainingYears * 12, Math.round(year * 12));
    const balanceBAfter = (year) =>
      balanceAt(mortgage, currentRate, remainingYears * 12, Math.round(year * 12));

    // The freed payment stops when the original mortgage would have been paid
    // off. Contributions made until then keep compounding afterward; without
    // this cap a comparison longer than the remaining term invents payments
    // that no longer exist.
    const freedInvestedAfter = (year, returnPct) => {
      const contributionYears = Math.min(Math.max(0, year), remainingYears);
      const atStop = futureValueOfMonthly(freedMonthly, returnPct, contributionYears);
      return atStop * Math.pow(1 + returnPct / 100, Math.max(0, year - contributionYears));
    };

    const compareAt = (year) => {
      const investedA = freedInvestedAfter(year, afterTaxReturn);
      const investedB = payoff * Math.pow(1 + afterTaxReturn / 100, year);
      const balanceA = balanceAAfter(year);
      const balanceB = balanceBAfter(year);
      const netA = investedA - balanceA;
      const netB = investedB - balanceB;
      return { investedA, investedB, balanceA, balanceB, netA, netB, advantage: netA - netB };
    };

    const advantageAt = (returnPct) => {
      const r = returnPct * (1 - taxRate / 100);
      const investedA = freedInvestedAfter(years, r);
      const investedB = payoff * Math.pow(1 + r / 100, years);
      return investedA - balanceAAfter(years) - (investedB - balanceBAfter(years));
    };

    let breakEvenReturn = null;
    const atZero = advantageAt(0);
    const atThirty = advantageAt(30);
    if (atZero === 0) {
      breakEvenReturn = 0;
    } else if (atZero * atThirty < 0) {
      let low = 0;
      let high = 30;
      for (let i = 0; i < 50; i += 1) {
        const mid = (low + high) / 2;
        if (advantageAt(mid) > 0) high = mid;
        else low = mid;
      }
      breakEvenReturn = (low + high) / 2;
    } else if (atThirty === 0) {
      breakEvenReturn = 30;
    }

    const final = compareAt(years);
    const payoffWins = final.advantage >= 0;
    const yearRows = [];
    const labels = ["Now"];
    // Both paths start with the same cash and the same mortgage. Derive the
    // opening point from the same comparison as every later year instead of
    // showing the invest path as a windfall at time zero.
    const start = compareAt(0);
    const seriesA = [start.netA];
    const seriesB = [start.netB];
    for (let year = 1; year <= years; year += 1) {
      const point = compareAt(year);
      labels.push(`Yr ${year}`);
      seriesA.push(point.netA);
      seriesB.push(point.netB);
      yearRows.push([
        `Year ${year}`,
        money(point.investedA),
        money(point.investedB),
        money(point.balanceB),
        money(point.advantage),
      ]);
    }

    return {
      hero: {
        label: payoffWins ? "Paying down the mortgage comes out ahead" : "Investing the money comes out ahead",
        value: money(Math.abs(final.advantage)),
        note: `After ${years} years, the ${
          payoffWins ? "payoff" : "invest"
        } path is ahead by ${money(Math.abs(final.advantage))} in this simplified comparison.`,
      },
      kpis: [
        { label: "Mortgage payment", value: money(paymentBefore), note: "Before payoff" },
        { label: "Payment after payoff", value: money(paymentAfter), note: `${money(freedMonthly)} freed monthly` },
        { label: "After-tax investment return", value: pct(afterTaxReturn, 2), note: `${pct(taxRate, 0)} tax drag` },
        { label: "Break-even return", value: breakEvenReturn === null ? (advantageAt(0) > 0 ? "Below 0%" : "Above 30%") : pct(breakEvenReturn, 2) },
      ],
      rows: [
        { label: "Mortgage balance", value: money(mortgage) },
        { label: "Amount applied to the mortgage", value: money(payoff) },
        { label: "Remaining mortgage", value: money(remainingLoan) },
        { label: "Monthly payment before", value: money(paymentBefore) },
        { label: "Monthly payment after", value: money(paymentAfter) },
        { label: "Freed monthly cash", value: money(freedMonthly) },
        { label: "Payoff path net worth", value: money(final.netA) },
        { label: "Invest path net worth", value: money(final.netB) },
        {
          label: payoffWins ? "Payoff advantage" : "Invest advantage",
          value: money(Math.abs(final.advantage)),
          total: true,
        },
      ],
      breakdownTitle: "Pay off vs. invest",
      warnings: [
        ...(payoff <= 0
          ? ["Enter an amount above $0 to compare paying down the mortgage with investing."]
          : []),
        ...(payoff < mortgage
          ? ["This is a partial paydown. The remaining mortgage is recast over the same remaining term in the model; lenders may require a formal recast."]
          : []),
        ...(breakEvenReturn === null
          ? [
              advantageAt(0) > 0
                ? "The payoff path wins even at a 0% investment return with these assumptions. That usually means the mortgage rate is high relative to the after-tax return."
                : "Investing wins even at a 30% return with these assumptions. Check the inputs; the result is unusually one-sided.",
            ]
          : []),
      ],
      charts: [
        {
          type: "line",
          title: "Net worth: pay down vs. invest",
          subtitle: "Home value is common to both paths, so the chart compares invested assets minus the remaining mortgage.",
          labels,
          fmt: "money",
          series: [
            { name: "Pay down mortgage", values: seriesA, fill: true },
            { name: "Invest the cash", values: seriesB, color: "var(--chart-2)" },
          ],
        },
      ],
      table: {
        title: "Year-by-year comparison",
        columns: ["Year", "Payoff investments", "Invest portfolio", "Mortgage left", "Payoff advantage"],
        rows: yearRows,
      },
      notes: [
        "Both paths start with the same cash. Paying down the mortgage uses it to reduce debt and invests the freed monthly payment; investing keeps the mortgage and invests the lump sum. Home value cancels out because it is the same in both paths.",
        "The investment return is reduced by the tax rate you enter, approximating annual tax drag. Real capital-gains tax depends on holding period, gains, losses and the rest of your return.",
        "A mortgage payoff is a guaranteed after-tax return equal to the mortgage rate, while investment returns are uncertain. The break-even return is a comparison, not a prediction.",
        "The model assumes a fixed-rate mortgage, no prepayment penalty, no refinance and no mortgage interest deduction. It also ignores liquidity: money in the house is harder to access than money in a taxable account.",
        "Recasting a partially paid mortgage is lender-specific. Some lenders apply extra principal without changing the monthly payment; this model assumes the remaining balance is re-amortized over the same term.",
        "This is a planning estimate, not financial, tax or legal advice. Consider your emergency fund, job stability, risk tolerance and other goals before choosing.",
      ],
    };
  },
};
