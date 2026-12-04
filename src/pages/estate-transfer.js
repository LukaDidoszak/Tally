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

function isInherited(v) {
  return v.mode !== "stepup" && v.mode !== "liquidity";
}

export default {
  id: "estate-transfer",
  navTitle: "Estate transfer",
  title: "Estate Transfer & Inherited Assets",
  category: "planning",
  icon: "doc",
  blurb: "Inherited IRA withdrawals, step-up basis and an estate liquidity check.",
  lede: "What heirs actually receive depends on how assets pass, not just on the size of the estate. This page models the 10-year inherited IRA rule, the step-up in basis on capital assets, and whether an estate has enough liquid money to pay its bills without a forced sale.",

  fields: [
    {
      key: "mode",
      label: "What do you want to model?",
      type: "select",
      cast: "string",
      value: "inherited",
      options: [
        { value: "inherited", label: "Inherited IRA withdrawals" },
        { value: "stepup", label: "Step-up in cost basis" },
        { value: "liquidity", label: "Estate liquidity" },
      ],
      group: "Scenario",
    },

    {
      key: "inheritedBalance",
      label: "Inherited account balance",
      type: "money",
      value: 500000,
      min: 0,
      step: 5000,
      group: "Inherited IRA",
      showWhen: isInherited,
      slider: { min: 0, max: 2000000, step: 5000 },
    },
    {
      key: "beneficiaryTaxRate",
      label: "Beneficiary's tax rate",
      type: "percent",
      value: 24,
      min: 0,
      max: 60,
      step: 1,
      hint: "The ordinary income rate on traditional IRA withdrawals. Inherited Roth accounts are generally tax-free.",
      group: "Inherited IRA",
      showWhen: isInherited,
    },
    {
      key: "growthPct",
      label: "Investment growth",
      type: "percent",
      value: 6,
      min: 0,
      max: 20,
      step: 0.5,
      group: "Inherited IRA",
      showWhen: isInherited,
    },
    {
      key: "distributionYears",
      label: "Years to empty the account",
      type: "number",
      value: 10,
      min: 1,
      max: 30,
      step: 1,
      suffix: "yrs",
      hint: "The SECURE Act generally requires a non-spouse beneficiary to empty an inherited IRA within 10 years.",
      group: "Inherited IRA",
      showWhen: isInherited,
    },
    {
      key: "lumpSumToggle",
      label: "Take a lump sum instead of spreading withdrawals",
      type: "toggle",
      value: false,
      hint: "A lump sum can push the beneficiary into a higher bracket. The page still shows the spread comparison.",
      group: "Inherited IRA",
      showWhen: isInherited,
    },

    {
      key: "costBasis",
      label: "Original cost basis",
      type: "money",
      value: 200000,
      min: 0,
      step: 5000,
      group: "Step-up basis",
      showWhen: (v) => v.mode === "stepup",
    },
    {
      key: "valueAtDeath",
      label: "Value at death",
      type: "money",
      value: 600000,
      min: 0,
      step: 5000,
      group: "Step-up basis",
      showWhen: (v) => v.mode === "stepup",
      slider: { min: 0, max: 3000000, step: 5000 },
    },
    {
      key: "heirTaxRate",
      label: "Heir's capital gains rate",
      type: "percent",
      value: 15,
      min: 0,
      max: 40,
      step: 1,
      hint: "Long-term capital gains rate, plus the 3.8% NIIT if it applies.",
      group: "Step-up basis",
      showWhen: (v) => v.mode === "stepup",
    },
    {
      key: "stateEstateTaxPct",
      label: "State estate or inheritance tax",
      type: "percent",
      value: 0,
      min: 0,
      max: 20,
      step: 0.5,
      hint: "A simplified flat rate on the value at death. Real state taxes have their own exemptions and brackets.",
      group: "Step-up basis",
      showWhen: (v) => v.mode === "stepup",
    },

    {
      key: "estateValue",
      label: "Gross estate value",
      type: "money",
      value: 1200000,
      min: 0,
      step: 10000,
      group: "Estate liquidity",
      showWhen: (v) => v.mode === "liquidity",
      slider: { min: 0, max: 10000000, step: 10000 },
    },
    {
      key: "illiquidAssets",
      label: "Illiquid assets",
      type: "money",
      value: 800000,
      min: 0,
      step: 10000,
      hint: "Real estate, a business, collectibles or other assets that cannot be sold quickly at full value.",
      group: "Estate liquidity",
      showWhen: (v) => v.mode === "liquidity",
    },
    {
      key: "cash",
      label: "Cash and marketable investments",
      type: "money",
      value: 100000,
      min: 0,
      step: 5000,
      group: "Estate liquidity",
      showWhen: (v) => v.mode === "liquidity",
    },
    {
      key: "lifeInsurance",
      label: "Life insurance death benefit",
      type: "money",
      value: 500000,
      min: 0,
      step: 10000,
      hint: "Proceeds are generally income-tax-free but may be included in the estate if the decedent owned the policy.",
      group: "Estate liquidity",
      showWhen: (v) => v.mode === "liquidity",
    },
    {
      key: "debts",
      label: "Debts and administration costs",
      type: "money",
      value: 150000,
      min: 0,
      step: 5000,
      group: "Estate liquidity",
      showWhen: (v) => v.mode === "liquidity",
    },
    {
      key: "funeralCosts",
      label: "Funeral and final expenses",
      type: "money",
      value: 20000,
      min: 0,
      step: 1000,
      group: "Estate liquidity",
      showWhen: (v) => v.mode === "liquidity",
    },
    {
      key: "estateTax",
      label: "Estate tax due",
      type: "money",
      value: 0,
      min: 0,
      step: 5000,
      hint: "Federal or state estate tax that must be paid from the estate. Use the estate-tax page for a federal estimate.",
      group: "Estate liquidity",
      showWhen: (v) => v.mode === "liquidity",
    },
  ],

  compute(v) {
    const mode = v.mode === "stepup" || v.mode === "liquidity" ? v.mode : "inherited";

    // Inherited IRA: equal withdrawals that exhaust a growing account.
    const inheritedBalance = nonNegative(v.inheritedBalance);
    const beneficiaryTaxRate = clamp(toNumber(v.beneficiaryTaxRate), 0, 60) / 100;
    const growthRate = clamp(toNumber(v.growthPct), 0, 20) / 100;
    const distributionYears = clamp(Math.round(toNumber(v.distributionYears) || 10), 1, 30);
    const lumpSum = Boolean(v.lumpSumToggle);

    const spreadAnnual =
      growthRate === 0
        ? inheritedBalance / distributionYears
        : (inheritedBalance * growthRate) /
          (1 - Math.pow(1 + growthRate, -distributionYears));

    let inheritedCurrent = inheritedBalance;
    let totalWithdrawn = 0;
    let totalTax = 0;
    const spreadRows = [];
    const spreadPath = [inheritedBalance];
    for (let year = 1; year <= distributionYears; year += 1) {
      const start = inheritedCurrent;
      const growth = start * growthRate;
      inheritedCurrent += growth;
      const withdrawal = Math.min(inheritedCurrent, spreadAnnual);
      const tax = withdrawal * beneficiaryTaxRate;
      inheritedCurrent = Math.max(0, inheritedCurrent - withdrawal);
      totalWithdrawn += withdrawal;
      totalTax += tax;
      spreadPath.push(inheritedCurrent);
      spreadRows.push([
        `Year ${year}`,
        money(start),
        money(growth),
        money(withdrawal),
        money(tax),
        money(withdrawal - tax),
        money(inheritedCurrent),
      ]);
    }
    const spreadAfterTax = totalWithdrawn - totalTax;
    const lumpTax = inheritedBalance * beneficiaryTaxRate;
    const lumpAfterTax = inheritedBalance - lumpTax;
    const spreadingAdvantage = spreadAfterTax - lumpAfterTax;
    const selectedAfterTax = lumpSum ? lumpAfterTax : spreadAfterTax;
    const selectedTax = lumpSum ? lumpTax : totalTax;

    // Step-up in basis.
    const basis = nonNegative(v.costBasis);
    const valueAtDeath = nonNegative(v.valueAtDeath);
    const heirTaxRate = clamp(toNumber(v.heirTaxRate), 0, 40) / 100;
    const stateEstatePct = clamp(toNumber(v.stateEstateTaxPct), 0, 20) / 100;
    const unrealizedGain = Math.max(0, valueAtDeath - basis);
    const carryoverTax = unrealizedGain * heirTaxRate;
    const taxErased = carryoverTax;
    const stateTax = valueAtDeath * stateEstatePct;
    const netToHeirs = Math.max(0, valueAtDeath - stateTax);

    // Estate liquidity.
    const grossEstate = nonNegative(v.estateValue);
    const illiquid = Math.min(grossEstate, nonNegative(v.illiquidAssets));
    const cash = Math.min(grossEstate, nonNegative(v.cash));
    const insurance = nonNegative(v.lifeInsurance);
    const debts = nonNegative(v.debts);
    const funeral = nonNegative(v.funeralCosts);
    const estateTax = nonNegative(v.estateTax);
    const liquidAssets = cash + insurance;
    const obligations = debts + funeral + estateTax;
    const shortfall = Math.max(0, obligations - liquidAssets);
    const surplus = Math.max(0, liquidAssets - obligations);
    const coverage = obligations > 0 ? (liquidAssets / obligations) * 100 : 100;
    const illiquidShare = grossEstate > 0 ? (illiquid / grossEstate) * 100 : 0;

    const inheritedHero = {
      label: lumpSum
        ? "After-tax value of a lump-sum distribution"
        : `After-tax value over ${distributionYears} years`,
      value: money(selectedAfterTax),
      note: `${money(selectedTax)} of income tax on ${money(
        lumpSum ? inheritedBalance : totalWithdrawn
      )} withdrawn. Spreading the account produces ${money(spreadAfterTax)} after tax.`,
    };
    const stepupHero = {
      label: "Capital gains tax erased by the step-up",
      value: money(taxErased),
      note: `Basis resets from ${money(basis)} to ${money(
        valueAtDeath
      )}, erasing ${money(unrealizedGain)} of gain. State estate tax is separate.`,
    };
    const liquidityHero = {
      label: shortfall > 0 ? "Liquidity shortfall" : "Liquidity surplus",
      value: money(shortfall > 0 ? shortfall : surplus),
      note:
        shortfall > 0
          ? `Liquid assets cover ${pct(coverage, 0)} of ${money(
              obligations
            )} of obligations. The estate may need to sell illiquid assets.`
          : `Liquid assets cover ${pct(coverage, 0)} of ${money(
              obligations
            )} of obligations.`,
    };

    const kpis =
      mode === "inherited"
        ? [
            {
              label: "Annual withdrawal",
              value: money(spreadAnnual),
              note: `${distributionYears} equal withdrawals`,
            },
            {
              label: "Total income tax",
              value: money(lumpSum ? lumpTax : totalTax),
              note: lumpSum ? "All in one year" : `At ${pct(beneficiaryTaxRate * 100, 0)}`,
            },
            {
              label: "After-tax total",
              value: money(selectedAfterTax),
              note: lumpSum ? "Lump sum now" : `Over ${distributionYears} years`,
            },
            {
              label: "Value of spreading",
              value: money(spreadingAdvantage),
              note: "After-tax spread minus lump sum",
            },
          ]
        : mode === "stepup"
          ? [
              {
                label: "Unrealized gain",
                value: money(unrealizedGain),
                note: "Value at death minus basis",
              },
              {
                label: "Tax with carryover basis",
                value: money(carryoverTax),
                note: `At ${pct(heirTaxRate * 100, 1)}`,
              },
              {
                label: "Tax with step-up",
                value: money(0),
                note: "Basis resets to fair market value",
              },
              {
                label: "Net to heirs after state tax",
                value: money(netToHeirs),
                note: stateEstatePct > 0 ? `At ${pct(stateEstatePct * 100, 1)}` : "No state tax entered",
              },
            ]
          : [
              {
                label: "Liquid assets",
                value: money(liquidAssets),
                note: "Cash plus life insurance",
              },
              {
                label: "Obligations",
                value: money(obligations),
                note: "Debts, funeral and estate tax",
              },
              {
                label: "Coverage",
                value: pct(coverage, 0),
                note: "Liquid assets divided by obligations",
              },
              {
                label: "Illiquid share of estate",
                value: pct(illiquidShare, 0),
                note: "Hard to sell without a discount",
              },
            ];

    const rows =
      mode === "inherited"
        ? [
            { label: "Inherited account balance", value: money(inheritedBalance) },
            { label: "Beneficiary tax rate", value: pct(beneficiaryTaxRate * 100, 1) },
            { label: "Growth rate", value: pct(growthRate * 100, 1) },
            { label: "Distribution window", value: `${distributionYears} years` },
            { label: "Annual withdrawal", value: money(spreadAnnual) },
            { label: "Total withdrawn", value: money(totalWithdrawn) },
            { label: "Total income tax on spread", value: money(totalTax) },
            { label: "After-tax spread total", value: money(spreadAfterTax), total: true },
            { label: "Lump-sum tax", value: money(lumpTax) },
            { label: "After-tax lump sum", value: money(lumpAfterTax) },
            {
              label: spreadingAdvantage >= 0 ? "Spreading advantage" : "Lump sum advantage",
              value: money(Math.abs(spreadingAdvantage)),
            },
            {
              label: lumpSum ? "Selected plan: lump sum" : "Selected plan: spread",
              value: money(selectedAfterTax),
              total: true,
            },
          ]
        : mode === "stepup"
          ? [
              { label: "Original cost basis", value: money(basis) },
              { label: "Value at death", value: money(valueAtDeath) },
              { label: "Unrealized gain", value: money(unrealizedGain) },
              { label: "Basis after step-up", value: money(valueAtDeath) },
              { label: "Heir capital gains rate", value: pct(heirTaxRate * 100, 1) },
              { label: "Tax with carryover basis", value: money(carryoverTax) },
              { label: "Tax with step-up", value: money(0) },
              { label: "Capital gains tax erased", value: money(taxErased), total: true },
              { label: "State estate or inheritance tax", value: money(stateTax) },
              { label: "Net value to heirs", value: money(netToHeirs), total: true },
            ]
          : [
              { label: "Gross estate", value: money(grossEstate) },
              { label: "Illiquid assets", value: money(illiquid) },
              { label: "Cash and marketable investments", value: money(cash) },
              { label: "Life insurance death benefit", value: money(insurance) },
              { label: "Total liquid assets", value: money(liquidAssets), total: true },
              { label: "Debts and administration", value: money(debts) },
              { label: "Funeral and final expenses", value: money(funeral) },
              { label: "Estate tax due", value: money(estateTax) },
              { label: "Total obligations", value: money(obligations), total: true },
              { label: "Liquidity shortfall", value: money(shortfall) },
              { label: "Liquidity surplus", value: money(surplus) },
              { label: "Coverage of obligations", value: pct(coverage, 0) },
              { label: "Illiquid share of estate", value: pct(illiquidShare, 1) },
            ];

    const warnings = [];
    if (mode === "inherited") {
      if (distributionYears !== 10) {
        warnings.push(
          `The account is spread over ${distributionYears} years. The SECURE Act generally requires a non-spouse beneficiary to empty an inherited IRA within 10 years; a longer window applies only in limited cases.`
        );
      }
      if (lumpSum) {
        warnings.push(
          "A lump-sum distribution can push the beneficiary into a higher bracket than the rate entered here. Model the actual tax year, including state tax, before choosing it."
        );
      }
      if (beneficiaryTaxRate >= 0.32) {
        warnings.push(
          "At a 32% or higher rate, spreading the withdrawals may still be better than a lump sum, but each year's bracket matters. Consider filling lower brackets first."
        );
      }
      if (growthRate > 0.1) {
        warnings.push(
          "A high growth assumption increases the amount left to withdraw and the tax bill. Investment returns are not guaranteed."
        );
      }
      if (inheritedBalance === 0) {
        warnings.push("Enter an inherited account balance to see a withdrawal estimate.");
      }
      if (spreadingAdvantage < 0) {
        warnings.push(
          "In this model the lump sum leaves more after tax than spreading the withdrawals, because the assumed growth does not overcome the extra years of tax. Check the growth and tax assumptions."
        );
      }
    }
    if (mode === "stepup") {
      if (valueAtDeath < basis) {
        warnings.push(
          "The value at death is below the original basis, so there is no gain to erase. A step-down can also reduce the basis for heirs."
        );
      }
      if (stateEstatePct > 0) {
        warnings.push(
          "The state estate or inheritance tax is a flat approximation. Real state taxes have exemptions, brackets and rules that can differ sharply."
        );
      }
      if (valueAtDeath === 0) {
        warnings.push("Enter a value at death to see the step-up benefit.");
      }
    }
    if (mode === "liquidity") {
      if (shortfall > 0) {
        warnings.push(
          `The estate is short ${money(
            shortfall
          )} of liquid money for its obligations. Heirs may need to sell illiquid assets quickly, borrow, or use life insurance proceeds.`
        );
      }
      if (illiquidShare > 70) {
        warnings.push(
          `${pct(illiquidShare, 0)} of the gross estate is illiquid. A forced sale or a business succession problem can reduce what heirs actually receive.`
        );
      }
      if (insurance > 0) {
        warnings.push(
          "Life insurance is counted as liquid, but proceeds are included in the taxable estate if the decedent owned the policy. An irrevocable life insurance trust can change that."
        );
      }
      if (estateTax === 0) {
        warnings.push(
          "No estate tax is included. Federal estate tax, state estate tax and income tax on retirement accounts may still be due; use the estate-tax page for a federal estimate."
        );
      }
      if (obligations === 0) {
        warnings.push("No obligations are entered, so the liquidity check has nothing to cover.");
      }
    }

    const notes = [
      "The 10-year rule for inherited IRAs generally applies to non-spouse beneficiaries under the SECURE Act. A surviving spouse can often roll the account into their own IRA; minor children, disabled beneficiaries and chronically ill beneficiaries have other exceptions.",
      "When the original owner died on or after the required beginning date, annual required minimum distributions may also be required inside the 10-year window. This page models equal withdrawals, not the separate RMD calculation.",
      "Inherited traditional IRA withdrawals are ordinary income to the beneficiary. Inherited Roth IRA withdrawals are generally tax-free if the account has been open long enough. State income tax is not included.",
      "The step-up in basis resets the cost basis of capital assets to fair market value at death. It does not apply to traditional IRAs, 401(k)s or other income in respect of a decedent, which remain taxable when withdrawn.",
      "Gifts made during life generally carry over the donor's basis, so the step-up is a death-time benefit. Community property states and some trusts have different basis rules.",
      "Estate liquidity is about timing as much as total wealth. Federal estate tax is generally due within nine months, and probate and administration can take longer than expected.",
      "Life insurance is not automatically free of estate tax. Ownership, beneficiary designations and incidents of ownership determine whether the death benefit is included in the gross estate.",
      "This is a planning estimate, not legal, tax or investment advice. Estate documents, beneficiary designations, trusts and business succession plans should be reviewed with a qualified professional.",
    ];

    return {
      hero:
        mode === "inherited"
          ? inheritedHero
          : mode === "stepup"
            ? stepupHero
            : liquidityHero,
      kpis,
      rows,
      breakdownTitle:
        mode === "inherited"
          ? "Inherited account detail"
          : mode === "stepup"
            ? "Basis and tax detail"
            : "Liquidity detail",
      warnings,
      charts:
        mode === "inherited"
          ? [
              {
                type: "line",
                title: "Inherited account balance",
                subtitle: `Equal withdrawals over ${distributionYears} years at ${pct(
                  growthRate * 100,
                  1
                )} growth.`,
                labels: Array.from({ length: distributionYears + 1 }, (_, index) =>
                  index === 0 ? "Start" : `Yr ${index}`
                ),
                fmt: "money",
                series: [{ name: "Remaining balance", values: spreadPath, fill: true }],
              },
            ]
          : mode === "stepup"
            ? [
                {
                  type: "bar",
                  title: "Capital gains tax: carryover basis versus step-up",
                  subtitle: "A step-up erases the pre-death gain for the heir.",
                  labels: ["Carryover basis", "Step-up"],
                  fmt: "money",
                  series: [{ name: "Capital gains tax", values: [carryoverTax, 0] }],
                },
              ]
            : [
                {
                  type: "bar",
                  title: "Liquid assets versus obligations",
                  subtitle: "Life insurance is treated as liquid; illiquid assets are not.",
                  labels: ["Cash", "Life insurance", "Illiquid assets", "Obligations"],
                  fmt: "money",
                  series: [
                    {
                      name: "Amount",
                      values: [cash, insurance, illiquid, obligations],
                    },
                  ],
                },
              ],
      table:
        mode === "inherited"
          ? {
              title: `Withdrawal schedule over ${distributionYears} years`,
              columns: [
                "Year",
                "Starting balance",
                "Growth",
                "Withdrawal",
                "Tax",
                "After tax",
                "Ending balance",
              ],
              rows: spreadRows,
            }
          : mode === "stepup"
            ? {
                title: "Step-up benefit at different values",
                columns: [
                  "Value at death",
                  "Unrealized gain",
                  "Tax with carryover basis",
                  "Tax with step-up",
                  "Tax erased",
                ],
                rows: [250000, 500000, 1000000, 2000000, 5000000].map((value) => {
                  const gain = Math.max(0, value - basis);
                  return [
                    money(value),
                    money(gain),
                    money(gain * heirTaxRate),
                    money(0),
                    money(gain * heirTaxRate),
                  ];
                }),
              }
            : {
                title: "Liquidity at different insurance amounts",
                columns: ["Life insurance", "Liquid assets", "Obligations", "Shortfall", "Coverage"],
                rows: [0, 250000, 500000, 1000000, 2000000].map((amount) => {
                  const liquid = cash + amount;
                  const gap = Math.max(0, obligations - liquid);
                  const cover = obligations > 0 ? (liquid / obligations) * 100 : 100;
                  return [
                    money(amount),
                    money(liquid),
                    money(obligations),
                    money(gap),
                    pct(cover, 0),
                  ];
                }),
              },
      notes,
      links: [
        {
          label: "Estimate the federal estate tax",
          description: "Check the exemption, deductions and 40% rate before the liquidity test.",
          href: "#/estate-tax",
        },
        {
          label: "Check life insurance coverage",
          description: "See how much death benefit your family actually needs.",
          href: "#/life-insurance",
        },
        {
          label: "Plan required minimum distributions",
          description: "RMDs interact with inherited accounts and the 10-year rule.",
          href: "#/rmd",
        },
        {
          label: "Inventory the estate",
          description: "Start with a net worth statement of assets and debts.",
          href: "#/net-worth",
        },
      ],
    };
  },
};
