import { CATEGORIES } from "../pages/categories.js";

/**
 * Search is deliberately local and small: a page's title, navigation label,
 * category, blurb, lede and a curated set of plain-language aliases. The
 * aliases bridge the gap between what a page is called and what a person
 * searches for ("house payment", "paycheck", "kid", "morgage").
 */
export const SEARCH_ALIASES = {
  mortgage: "home loan mortgage payment mortgage rate house payment piti amortization principal interest rate apr escrow lender refinance",
  "government-mortgage": "fha va usda reverse mortgage hecm down payment pmi funding fee",
  "rent-vs-buy": "rent buy house housing decision lease purchase",
  "home-equity": "heloc home equity loan second mortgage borrowing equity",
  "home-equity-decisions": "sell house sale proceeds cash out refinance payoff invest mortgage",
  "closing-costs": "closing costs fees points title escrow home purchase",
  "rental-property": "rental income landlord cap rate cash on cash noi property",
  "property-tax": "property tax closing costs state rates escrow",
  "home-affordability": "how much house afford income mortgage budget",
  dti: "debt to income ratio mortgage approval",
  "auto-loan": "car loan auto vehicle payment finance",
  "auto-lease": "car lease auto vehicle monthly payment",
  "vehicle-cost": "car cost ownership depreciation insurance maintenance gas resale",
  "fuel-ev": "gas electric vehicle ev charging fuel cost",
  "mortgage-refinance": "refinance mortgage rate break even closing costs",
  investing: "compound growth investment savings future value stock market",
  tvm: "time value money present future value interest rate rule 72 apr apy",
  cagr: "compound annual growth return roi fee impact",
  dividend: "dividend yield income drip reinvest stock market",
  bond: "bond price yield ytm duration interest rate",
  "retirement-income": "retirement age income gap roth conversion ladder withdrawal sequence drawdown",
  "roth-401k": "roth traditional 401k workplace match retirement tax",
  "multi-year-tax": "multi year tax projection salary growth future taxes",
  "401k": "401k retirement employer match deferral",
  "k401-max": "401k max out contribution limit catch up",
  "roth-vs-traditional": "roth traditional ira retirement tax",
  fire: "financial independence retire early fi number coast lean fat barista",
  "retirement-savings": "retirement nest egg required contribution shortfall",
  "retirement-withdrawal": "retirement drawdown withdrawal portfolio 4 percent",
  rmd: "required minimum distribution rmd retirement age",
  cd: "certificate of deposit cd savings apy",
  "money-market": "money market fund yield savings",
  "savings-goal": "savings goal target emergency fund",
  "sinking-fund": "sinking fund cd ladder savings target",
  "savings-rate": "savings rate debt to asset ratio",
  checking: "checking account fees minimum balance",
  "emergency-fund": "emergency fund rainy day expenses",
  "credit-card": "credit card pay off credit card debt",
  "credit-utilization": "credit utilization annual fee rewards",
  "card-rewards": "credit card rewards cash back points",
  "balance-transfer": "balance transfer credit card promo apr",
  "minimum-payment": "minimum payment credit card debt",
  "debt-payoff": "pay off debt get out of debt snowball avalanche payoff",
  "loan-comparison": "compare loans offers side by side",
  "generic-loan": "any loan payment amortization biweekly balloon interest only",
  "personal-loan": "personal loan payment interest",
  "payday-loan": "payday loan apr fee",
  "student-loan": "student loan payment interest",
  "student-loan-repayment": "student loan idr income driven repayment pslf forgiveness refinance",
  "auto-refinance": "car loan refinance auto",
  budget: "monthly budget spending plan 50 30 20",
  "student-budget": "student budget college living costs",
  "life-event-budget": "wedding vacation trip renovation remodel pet dog cat baby child raising children event budget worksheet",
  "cost-of-living": "cost of living city comparison salary",
  affordability: "where can i afford to live city salary",
  "major-purchase": "major purchase sales tax cash financing affordability",
  "self-employment": "self employed contractor 1099 freelance home office w2 quarterly estimated tax se tax qbi",
  "business-valuation": "business valuation revenue ebitda multiple company worth",
  "life-insurance": "life insurance disability coverage needs term permanent dime",
  "health-plan": "medical health insurance plan deductible premium hsa fsa",
  "hsa-fsa": "medical hsa fsa health savings flexible spending limits",
  "college-savings": "save for college college fund 529 education savings",
  "college-cost": "cost of college tuition 529 school",
  childcare: "child care daycare nanny kid child cost",
  inflation: "inflation purchasing power price increase",
  "federal-tax": "federal tax state tax income tax take home paycheck withholding",
  "itemized-deductions": "itemized standard deduction salt mortgage interest charitable",
  "temporary-tax-deductions": "senior tips overtime car loan interest obbba deduction",
  "tax-loss-harvesting": "tax loss harvesting wash sale capital loss carryforward",
  "social-security": "social security benefit claiming age retirement ssa",
  "social-security-tax": "social security tax provisional income irmaa medicare",
  "capital-gains": "capital gains tax short term long term niit",
  "bonus-tax": "bonus tax on bonus withholding supplemental wage paycheck",
  "tax-credits": "child tax credit ctc eitc earned income saver credit",
  "estate-tax": "estate gift tax inheritance exemption",
  "hourly-salary": "hourly salary overtime wage paycheck",
  raise: "raise salary increase real wage inflation",
  "total-compensation": "total compensation job offer benefits equity",
  freelance: "freelance rate contractor self employed hourly",
  "net-worth": "net worth assets liabilities balance sheet",
  "lifetime-net-worth": "lifetime net worth projection retirement timeline",
  "net-worth-percentile": "net worth percentile age wealth comparison",
  "income-percentile": "income percentile age salary comparison",
  "cpi-explorer": "cpi inflation history consumer price index",
  "compare-scenarios": "compare scenarios decision side by side tradeoff",
  "custom-calculator": "custom calculator formula build your own expression",
  "monte-carlo": "monte carlo simulation retirement probability distribution stock market",
  "portfolio-analytics": "portfolio analytics returns volatility sharpe sortino drawdown stock market",
  "historical-backtest": "historical backtest stock market bond returns sequence risk",
  "social-security-family": "social security spouse spousal survivor child family maximum divorced widow widower earnings test",
  "household-retirement": "retirement household readiness nest egg income replacement retirement gap",
  "car-affordability": "how much car can i afford auto budget 20 4 10 rule car payment",
  "college-roi": "college return on investment degree payback roi net cost earnings",
  "rental-exit": "rental property sale sell depreciation recapture 1031 landlord exit",
  "stock-cost-basis": "cost basis lot fifo lifo hifo specific identification capital gain stock sale",
  "multi-goal-savings": "multiple savings goals allocate monthly savings priorities",
  "portfolio-rebalance": "rebalance asset allocation drift target weights stocks bonds",
  "tax-payments": "estimated tax quarterly safe harbor underpayment penalty withholding 1040 es",
  "term-vs-permanent": "term life permanent life insurance cash value whole life invest the difference",
  "self-employed-retirement": "sep ira simple ira solo 401k self employed retirement contribution",
  "dividend-tax": "dividend tax qualified ordinary niit dividend yield after tax",
  "marriage-tax": "marriage penalty bonus married filing jointly tax",
  "finance-math": "npv irr xirr wacc annuity perpetuity discount rate payback",
  "bond-treasury": "treasury bill note bond tips t bill yield discount yield inflation breakeven",
  "business-deductions": "business deductions mileage home office section 179 self employed expenses",
  "heloc-vs-loan": "heloc home equity loan cash out refinance compare borrowing",
  "education-credits": "american opportunity credit lifetime learning credit aotc llc education tax credit",
  "life-transitions": "parental leave career change sabbatical single income household",
  "zero-based-budget": "zero based budget envelope every dollar assigned 50 30 20",
  "backdoor-roth": "backdoor roth ira conversion pro rata basis mega backdoor",
  "retirement-advanced": "pension lump sum vs annuity guardrails dynamic withdrawal",
  "retirement-healthcare": "retirement healthcare medicare irmaa aca bridge hsa long term care",
  "estate-transfer": "inherited ira step up basis estate liquidity inheritance",
  "charitable-giving": "charitable donation donor advised fund daf qcd appreciated stock",
  "business-cash-flow": "business cash flow cash conversion cycle runway working capital",
  "business-economics": "break even contribution margin ltv cac unit economics profit",
  valuation: "dcf ddm discounted cash flow dividend discount model multiples valuation",
  "wash-sale": "wash sale 30 days substantially identical disallowed loss",
  "portfolio-risk": "beta alpha correlation value at risk cvar stress test portfolio risk",
  "pslf-tracker": "public service loan forgiveness pslf 120 payments idr forgiveness",
  "home-costs": "home maintenance solar payback commute cost relocation break even",
  "vehicle-powertrain": "ev vs hybrid vs gas total cost of ownership electric car",
  "insurance-checkup": "insurance coverage checkup umbrella life disability cobra ltc",
  "arm-vs-fixed": "arm adjustable rate mortgage fixed rate caps reset",
  "education-aid": "college financial aid fafsa sai unmet need aid gap",
  "debt-consolidation": "debt consolidation loan combine credit cards interest",
  "partial-retirement": "partial retirement phased retirement part time work barista fire",
  "rate-tools": "apr apy converter real return fisher equation loan apr fees historical rates",
  "lifetime-timeline": "lifetime financial timeline net worth by age retirement projection",
};

const SYNONYMS = {
  house: ["home", "housing", "property", "mortgage"],
  home: ["house", "housing", "property", "mortgage"],
  car: ["auto", "vehicle", "transport"],
  auto: ["car", "vehicle", "transport"],
  vehicle: ["car", "auto", "transport"],
  paycheck: ["pay", "salary", "income", "takehome", "withholding"],
  pay: ["paycheck", "salary", "income", "wage"],
  salary: ["pay", "income", "wage", "hourly"],
  wage: ["salary", "pay", "hourly"],
  job: ["salary", "compensation", "offer", "freelance", "contractor"],
  retire: ["retirement", "withdrawal", "rmd", "401k", "ira"],
  retirement: ["retire", "401k", "ira", "pension", "fire", "withdrawal"],
  tax: ["taxes", "irs", "federal", "deduction", "credit"],
  taxes: ["tax", "irs"],
  loan: ["borrow", "debt", "credit", "interest", "payment"],
  debt: ["loan", "credit", "payoff", "balance"],
  mortgage: ["house", "housing", "refinance", "lender"],
  rent: ["rental", "lease", "housing", "landlord"],
  invest: ["investing", "investment", "return", "stock", "portfolio"],
  investing: ["invest", "return", "stock", "portfolio", "dividend", "bond"],
  stock: ["invest", "market", "equity", "portfolio", "dividend"],
  portfolio: ["invest", "stock", "return", "allocation", "monte"],
  child: ["children", "kids", "childcare", "college", "529", "parent"],
  children: ["child", "kids", "childcare", "college", "529"],
  kid: ["child", "children", "childcare", "college"],
  kids: ["child", "children", "childcare", "college"],
  college: ["education", "student", "529", "tuition", "school"],
  student: ["college", "loan", "education", "repayment"],
  health: ["medical", "insurance", "hsa", "fsa", "medicare", "plan"],
  insurance: ["health", "life", "disability", "coverage", "plan"],
  estate: ["inheritance", "gift", "trust", "will"],
  wedding: ["marriage", "event", "budget"],
  vacation: ["trip", "travel", "event", "budget"],
  renovation: ["remodel", "improvement", "event", "budget"],
  pet: ["dog", "cat", "event", "budget"],
  business: ["freelance", "contractor", "selfemployed", "valuation", "profit"],
  freelance: ["freelancer", "contractor", "selfemployed", "1099"],
  contractor: ["freelance", "selfemployed", "1099", "w2"],
  inflation: ["cpi", "purchasing", "real", "price"],
  taxloss: ["harvesting", "wash", "capital", "loss"],
  social: ["socialsecurity", "ssa", "benefit", "medicare"],
  security: ["socialsecurity", "ssa", "benefit"],
  disability: ["insurance", "coverage", "income"],
  valuation: ["business", "worth", "ebitda", "multiple"],
};

// Some plain-language words point into the synonym graph without being a
// synonym key themselves. Keep these explicit: reversing every relationship
// (for example child → college) would make broad family words swamp genuine
// matches.
const EXTRA_SYNONYMS = {
  medical: ["health", "doctor", "hospital"],
  medicine: ["health", "medical"],
  doctor: ["medical", "health", "physician"],
  physician: ["doctor", "medical", "health"],
  paycheck: ["salary", "pay"],
  pregnant: ["baby", "child"],
};

const STOPWORDS = new Set([
  "a",
  "an",
  "and",
  "are",
  "at",
  "be",
  "best",
  "calc",
  "calculator",
  "can",
  "do",
  "for",
  "from",
  "how",
  "i",
  "in",
  "is",
  "it",
  "me",
  "my",
  "of",
  "on",
  "or",
  "the",
  "to",
  "what",
  "with",
]);

function normalize(value) {
  return String(value ?? "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function stem(word) {
  if (word.length > 4 && word.endsWith("ies")) return `${word.slice(0, -3)}y`;
  if (word.length > 4 && word.endsWith("es")) return word.slice(0, -2);
  if (word.length > 3 && word.endsWith("s")) return word.slice(0, -1);
  return word;
}

function words(value) {
  return normalize(value).split(" ").filter(Boolean);
}

function editDistance(left, right, limit = 2) {
  const a = String(left);
  const b = String(right);
  if (Math.abs(a.length - b.length) > limit) return limit + 1;
  let previous = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i += 1) {
    const current = [i];
    let rowMin = current[0];
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      current[j] = Math.min(previous[j] + 1, current[j - 1] + 1, previous[j - 1] + cost);
      rowMin = Math.min(rowMin, current[j]);
    }
    if (rowMin > limit) return limit + 1;
    previous = current;
  }
  return previous[b.length];
}

function closeWord(token, candidate) {
  if (!token || !candidate) return false;
  if (token === candidate) return true;
  if (token.length >= 4 && candidate.startsWith(token)) return true;
  if (candidate.length >= 4 && token.startsWith(candidate)) return true;
  if (token.length < 4) return false;
  const limit = token.length >= 8 ? 2 : 1;
  return editDistance(token, candidate, limit) <= limit;
}

const DOCUMENTS = new WeakMap();

function documentFor(page) {
  if (DOCUMENTS.has(page)) return DOCUMENTS.get(page);
  const category = CATEGORIES.find((entry) => entry.id === page.category)?.name || "";
  const aliases = SEARCH_ALIASES[page.id] || "";
  const titleWordList = words(`${page.title || ""} ${page.navTitle || ""}`);
  const document = {
    title: normalize(`${page.title || ""} ${page.navTitle || ""}`),
    id: normalize(String(page.id || "").replace(/-/g, " ")),
    aliases: normalize(aliases),
    body: normalize(`${page.blurb || ""} ${page.lede || ""} ${page.category || ""} ${category}`),
    category: normalize(category),
    categoryWords: new Set(words(category)),
    titleWords: new Set(titleWordList),
    titleLeadWords: new Set(titleWordList.slice(0, 2)),
    aliasWords: new Set(words(aliases)),
    bodyWords: new Set(words(`${page.blurb || ""} ${page.lede || ""}`)),
  };
  DOCUMENTS.set(page, document);
  return document;
}

function containsPhrase(text, phrase) {
  if (!text || !phrase) return false;
  if (text === phrase) return true;
  return (
    text.startsWith(`${phrase} `) ||
    text.endsWith(` ${phrase}`) ||
    text.includes(` ${phrase} `)
  );
}

function tokenGroups(query) {
  const base = words(query)
    .filter((word) => !STOPWORDS.has(word))
    .map(stem);
  return base.map((word) => {
    const forward = SYNONYMS[word] || SYNONYMS[word.replace(/s$/, "")] || [];
    const synonyms = new Set(
      [...forward, ...(EXTRA_SYNONYMS[word] || [])]
        .map(stem)
        .filter((term) => term && term !== word)
    );
    return { direct: word, synonyms };
  });
}

function scoreTerm(term, document, direct) {
  const weights = direct
    ? { title: 22, alias: 16, body: 8, category: 5, lead: 18, otherTitle: 14 }
    : { title: 13, alias: 9, body: 4, category: 3, lead: 10, otherTitle: 8 };

  if (document.titleWords.has(term)) return weights.title;
  if (document.aliasWords.has(term)) return weights.alias;
  if (document.bodyWords.has(term)) return weights.body;
  if (document.categoryWords.has(term)) return weights.category;

  // A fuzzy hit in the title is much more meaningful than one in a long lede;
  // without that separation a typo can surface a page that merely mentions the
  // right word in passing.
  for (const candidate of document.titleWords) {
    if (closeWord(term, candidate)) {
      return document.titleLeadWords.has(candidate) ? weights.lead : weights.otherTitle;
    }
  }
  // Do not fuzzy-match aliases or long body copy. A two-edit match turns
  // medical → medicare, health → wealth or median and pads the list with
  // unrelated pages; typo tolerance belongs on the page title.
  return 0;
}

function scoreGroup(group, document) {
  let best = scoreTerm(group.direct, document, true);
  for (const term of group.synonyms) {
    best = Math.max(best, scoreTerm(term, document, false));
  }
  return best;
}

/**
 * Rank pages for a free-text query. Results are pages, not lightweight copies,
 * so callers can render the normal title, category and blurb.
 */
export function searchPages(query, pages, limit = 8) {
  const normalized = normalize(query);
  if (!normalized) return [];
  const groupList = tokenGroups(query);
  if (groupList.length === 0) return [];

  const phrase = normalized;
  const scored = [];
  for (const page of pages) {
    if (!page || page.id === "home") continue;
    const document = documentFor(page);
    let score = 0;
    const fullText = `${document.title} ${document.id} ${document.aliases} ${document.body}`;

    if (document.title === phrase || document.id === phrase) score += 120;
    else if (document.title.startsWith(`${phrase} `)) score += 100;
    else if (containsPhrase(document.title, phrase)) score += 75;
    else if (containsPhrase(document.aliases, phrase)) score += 55;
    else if (containsPhrase(document.id, phrase)) score += 45;
    else if (containsPhrase(fullText, phrase)) score += 22;

    let matchedGroups = 0;
    for (const group of groupList) {
      const groupScore = scoreGroup(group, document);
      if (groupScore > 0) matchedGroups += 1;
      score += groupScore;
    }

    if (matchedGroups === 0) continue;
    // A title hit is the strongest signal; keep weak synonym/body matches from
    // being promoted to real results by the completeness bonus below.
    if (score < 6) continue;
    // Reward pages that satisfy every meaningful word in the query.
    if (matchedGroups === groupList.length) score += 8 + groupList.length * 3;
    scored.push({ page, score });
  }

  return scored
    .sort((left, right) => {
      if (right.score !== left.score) return right.score - left.score;
      return String(left.page.title).localeCompare(String(right.page.title));
    })
    .slice(0, Math.max(1, limit))
    .map((entry) => entry.page);
}

export function searchMatchCount(query, pages) {
  return searchPages(query, pages, Number.MAX_SAFE_INTEGER).length;
}
