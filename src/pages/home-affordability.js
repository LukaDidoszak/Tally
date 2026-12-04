import { money, moneyCompact, pct } from "../lib/format.js";

export default {
  id: "home-affordability",
  navTitle: "Home affordability",
  title: "How Much House Can I Afford?",
  category: "home",
  icon: "home",
  blurb: "A price range built from income, debts, down payment and rates.",
  lede: "Lenders size a mortgage from your income, existing debts and down payment. This works backward from a 28% housing ratio and your chosen total DTI cap to estimate a maximum home price, including taxes, insurance, mortgage insurance and HOA dues.",

  fields: [
    {
      key: "income",
      label: "Gross annual income",
      type: "money",
      value: 120000,
      min: 0,
      step: 1000,
      group: "Your finances",
      slider: { min: 30000, max: 500000, step: 1000 },
    },
    {
      key: "debts",
      label: "Monthly debt payments",
      type: "money",
      value: 500,
      min: 0,
      step: 25,
      hint: "Auto, student, personal loans and credit card minimums.",
      group: "Your finances",
    },
    {
      key: "downPayment",
      label: "Down payment",
      type: "money",
      value: 60000,
      min: 0,
      step: 5000,
      group: "Your finances",
      slider: { min: 0, max: 400000, step: 5000 },
    },
    {
      key: "rate",
      label: "Mortgage rate",
      type: "percent",
      value: 6.5,
      min: 0,
      max: 15,
      step: 0.05,
      group: "The loan",
      slider: { min: 0, max: 12, step: 0.05 },
    },
    {
      key: "term",
      label: "Loan term",
      type: "select",
      value: 30,
      options: [
        { value: 30, label: "30 years" },
        { value: 20, label: "20 years" },
        { value: 15, label: "15 years" },
        { value: 10, label: "10 years" },
      ],
      group: "The loan",
    },
    {
      key: "dtiLimit",
      label: "Total DTI cap",
      type: "select",
      value: 36,
      options: [
        { value: 36, label: "36% — conservative" },
        { value: 41, label: "41% — moderate" },
        { value: 43, label: "43% — qualified mortgage" },
        { value: 50, label: "50% — stretched" },
      ],
      group: "The loan",
    },
    {
      key: "taxRate",
      label: "Property tax",
      type: "percent",
      value: 1.1,
      min: 0,
      max: 5,
      step: 0.05,
      hint: "Annual, as a share of home value.",
      group: "Ongoing costs",
    },
    {
      key: "insurance",
      label: "Home insurance",
      type: "money",
      value: 2200,
      min: 0,
      step: 100,
      hint: "Per year.",
      group: "Ongoing costs",
    },
    {
      key: "hoa",
      label: "HOA dues",
      type: "money",
      value: 0,
      min: 0,
      step: 10,
      hint: "Per month.",
      group: "Ongoing costs",
    },
    {
      key: "pmiRate",
      label: "Mortgage insurance (PMI)",
      type: "percent",
      value: 0.55,
      min: 0,
      max: 2,
      step: 0.05,
      hint: "Annual rate, charged while the down payment is under 20%. Enter 0 if none.",
      group: "Ongoing costs",
    },
  ],

  compute(v) {
    const monthlyIncome = Math.max(0, v.income) / 12;
    const debts = Math.max(0, v.debts);
    const down = Math.max(0, v.downPayment);
    const frontCap = monthlyIncome * 0.28;
    const backCap = monthlyIncome * (v.dtiLimit / 100) - debts;
    const maxHousing = Math.max(0, Math.min(frontCap, backCap));

    const i = Math.max(0, v.rate) / 100 / 12;
    const n = Math.max(1, v.term * 12);
    const factor = i === 0 ? 1 / n : i / (1 - Math.pow(1 + i, -n));
    const taxFactor = Math.max(0, v.taxRate) / 1200;
    const insurance = Math.max(0, v.insurance) / 12;
    const hoa = Math.max(0, v.hoa);
    const pmiFactor = Math.max(0, v.pmiRate) / 1200;
    const pmiAt = (homePrice) =>
      homePrice > 0 && down < homePrice * 0.2
        ? Math.max(0, homePrice - down) * pmiFactor
        : 0;
    const paymentAt = (homePrice) => {
      const homeLoan = Math.max(0, homePrice - down);
      const homePmi = pmiAt(homePrice);
      const homeTax = homePrice * taxFactor;
      const homePrincipal = homeLoan * factor;
      return {
        loan: homeLoan,
        principalInterest: homePrincipal,
        tax: homeTax,
        pmi: homePmi,
        payment: homePrincipal + homeTax + insurance + hoa + homePmi,
      };
    };
    const denominator = factor + taxFactor;

    const solvePrice = (pmiCost) => {
      const withPmi = denominator + pmiCost;
      return withPmi > 0
        ? Math.max(0, (maxHousing + down * (factor + pmiCost) - insurance - hoa) / withPmi)
        : 0;
    };
    let price = solvePrice(0);
    for (let pass = 0; pass < 2 && price >= down; pass += 1) {
      price = solvePrice(pmiAt(price) > 0 ? pmiFactor : 0);
    }
    if (price < down) {
      const fixedCosts = insurance + hoa;
      const cashPrice =
        taxFactor > 0
          ? Math.max(0, (maxHousing - fixedCosts) / taxFactor)
          : maxHousing >= fixedCosts
            ? down
            : 0;
      price = Math.min(down, cashPrice);
    }
    const noRoom = maxHousing <= 0 || price <= 0;
    if (noRoom) price = 0;

    const atPrice = noRoom
      ? { loan: 0, principalInterest: 0, tax: 0, pmi: 0, payment: 0 }
      : paymentAt(price);
    const { loan, principalInterest, tax, pmi, payment } = atPrice;
    const displayInsurance = noRoom ? 0 : insurance;
    const costParts = [
      "taxes",
      "insurance",
      ...(pmi > 0 ? ["PMI"] : []),
      ...(hoa > 0 ? ["HOA dues"] : []),
    ];
    const costList = `${costParts.slice(0, -1).join(", ")} and ${costParts[costParts.length - 1]}`;
    const dti = monthlyIncome > 0 ? ((payment + debts) / monthlyIncome) * 100 : 0;

    const points = [0.6, 0.8, 0.9, 1, 1.1, 1.2].map((scale) => {
      const pointPrice = Math.max(0, price * scale);
      const point = paymentAt(pointPrice);
      return {
        price: pointPrice,
        payment: point.payment,
        dti: monthlyIncome > 0 ? ((point.payment + debts) / monthlyIncome) * 100 : 0,
      };
    });

    return {
      hero: {
        label: "Estimated maximum home price",
        value: money(price),
        note: noRoom
          ? "No affordable price at this income and debt level. Reduce debts, raise income or choose a lower DTI cap."
          : `About ${money(loan)} financed, with an estimated ${money(payment)} monthly payment including ${costList}.`,
      },
      kpis: [
        { label: "Loan amount", value: money(loan), note: `${money(down)} down` },
        { label: "Monthly payment", value: money(payment), note: `DTI ${pct(dti, 1)}` },
        {
          label: "Housing budget",
          value: money(maxHousing),
          note:
            backCap < frontCap
              ? `DTI cap after ${money(debts)} of debts`
              : "28% front-end limit",
        },
        { label: "Down payment", value: money(down), note: `${pct(price > 0 ? (down / price) * 100 : 0, 1)} of price` },
      ],
      rows: [
        { label: "Gross monthly income", value: money(monthlyIncome) },
        { label: "Maximum housing payment (28%)", value: money(frontCap) },
        { label: `Maximum total debt (${pct(v.dtiLimit, 0)} DTI)`, value: money(monthlyIncome * (v.dtiLimit / 100)) },
        { label: "Existing monthly debts", value: money(debts) },
        { label: "Housing budget used", value: money(maxHousing) },
        { label: "Principal & interest", value: money(principalInterest) },
        { label: "Property tax", value: money(tax) },
        { label: "Insurance", value: money(displayInsurance) },
        ...(pmi > 0 ? [{ label: "Mortgage insurance (PMI)", value: money(pmi) }] : []),
        ...(hoa > 0 ? [{ label: "HOA dues", value: money(hoa) }] : []),
        { label: "Estimated monthly payment", value: money(payment) },
        { label: "Maximum home price", value: money(price), total: true },
      ],
      breakdownTitle: "How the number is built",
      warnings: [
        ...(noRoom
          ? ["At this income and debt level there is no room for a housing payment at the chosen DTI cap."]
          : []),
        ...(!noRoom && down > price
          ? ["The down payment is larger than the estimated affordable price. You could buy with cash or keep more of it in reserve."]
          : []),
        ...(dti > 43
          ? [`The payment plus existing debts produces a ${pct(dti, 1)} DTI, above the 43% qualified-mortgage level.`]
          : []),
        ...(pmi > 0
          ? [
              `With ${pct(price > 0 ? (down / price) * 100 : 0, 1)} down, PMI is included at ${pct(v.pmiRate, 2)} a year (${money(pmi)} a month). It typically ends when the balance reaches 78–80% of the home's value.`,
            ]
          : []),
      ],
      charts: noRoom
        ? []
        : [
            {
              type: "line",
              title: "Monthly payment at different prices",
          subtitle: "Principal, interest, property tax, insurance, PMI and HOA dues at each price.",
          labels: points.map((point) => moneyCompact(point.price)),
          fmt: "money",
          reference: { value: maxHousing, label: "Housing budget" },
          series: [{ name: "Monthly payment", values: points.map((point) => point.payment), fill: true }],
        },
        {
          type: "bar",
          title: "Monthly payment breakdown",
          subtitle: "The maximum affordable payment, split into its parts.",
          labels: ["Payment"],
          fmt: "money",
          series: [
            { name: "Principal & interest", values: [principalInterest] },
            { name: "Property tax", values: [tax] },
            { name: "Insurance", values: [insurance] },
            { name: "PMI", values: [pmi] },
            { name: "HOA", values: [hoa] },
          ],
        },
      ],
      table: noRoom
        ? null
        : {
            title: "Price scenarios",
            columns: ["Home price", "Loan", "Monthly payment", "DTI"],
            rows: [0.8, 0.9, 1, 1.1].map((scale) => {
          const pointPrice = price * scale;
          const point = paymentAt(pointPrice);
          const pointDti = monthlyIncome > 0 ? ((point.payment + debts) / monthlyIncome) * 100 : 0;
          return [
            money(pointPrice),
            money(point.loan),
            money(point.payment),
                pct(pointDti, 1),
              ];
            }),
          },
      notes: [
        "The estimate uses a 28% front-end housing ratio and the total DTI cap you choose. Many lenders allow 43–50% back-end DTI, but a higher ratio leaves less room for saving and surprises.",
        "Property tax is modeled as a percentage of the purchase price. Insurance is the annual premium you enter. Actual escrow amounts depend on the county, coverage and claims history.",
        "Mortgage insurance is included when the down payment is below 20% of the price, at the annual PMI rate you enter. It typically ends when the loan balance reaches 78–80% of the home's value; FHA loans use a different mortgage-insurance structure.",
        "Closing costs, moving costs, furniture, immediate repairs and an emergency reserve are not part of the price. Keep cash aside for them.",
        "Lenders also weigh credit score, reserves, employment history and the home appraisal. A preapproval is the real number; this is a planning estimate.",
      ],
    };
  },
};
