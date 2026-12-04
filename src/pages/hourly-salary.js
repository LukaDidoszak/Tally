import { money, num, pct } from "../lib/format.js";

function toNumber(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function nonNegative(value) {
  return Math.max(0, toNumber(value));
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export default {
  id: "hourly-salary",
  navTitle: "Hourly ↔ salary",
  title: "Hourly & Salary Calculator",
  category: "planning",
  icon: "clock",
  blurb: "Turn an hourly wage into a salary, or a salary back into an hourly rate.",
  lede: "An hourly wage and a salary are not directly comparable until you agree on hours, weeks and overtime. Enter either one to see the annual, monthly and weekly equivalent, plus what paid overtime adds.",

  fields: [
    {
      key: "mode",
      label: "What do you know?",
      type: "select",
      value: "hourly",
      cast: "string",
      options: [
        { value: "hourly", label: "I know the hourly rate" },
        { value: "salary", label: "I know the annual salary" },
      ],
      group: "Your pay",
    },
    {
      key: "hourlyRate",
      label: "Hourly rate",
      type: "money",
      value: 25,
      min: 0,
      step: 0.5,
      hint: "Regular pay, before overtime and taxes.",
      group: "Your pay",
    },
    {
      key: "annualSalary",
      label: "Annual salary",
      type: "money",
      value: 60000,
      min: 0,
      step: 1000,
      hint: "Gross salary, before taxes and deductions.",
      group: "Your pay",
    },
    {
      key: "hoursPerWeek",
      label: "Paid hours per week",
      type: "number",
      value: 40,
      min: 0,
      max: 100,
      step: 1,
      suffix: "hrs",
      hint: "Regular hours. A full-time year is usually 40 hours × 52 weeks.",
      group: "Your schedule",
      slider: { min: 0, max: 60, step: 1 },
    },
    {
      key: "weeksPerYear",
      label: "Paid weeks per year",
      type: "number",
      value: 52,
      min: 1,
      max: 52,
      step: 1,
      suffix: "wks",
      hint: "Use 50 if you take two unpaid weeks off.",
      group: "Your schedule",
    },
    {
      key: "overtimeHours",
      label: "Overtime hours per week",
      type: "number",
      value: 5,
      min: 0,
      max: 40,
      step: 1,
      suffix: "hrs",
      hint: "Hours paid at the overtime rate. Use 0 if you are exempt or do not work overtime.",
      group: "Overtime",
    },
    {
      key: "overtimeMultiplier",
      label: "Overtime multiplier",
      type: "number",
      value: 1.5,
      min: 1,
      max: 3,
      step: 0.1,
      suffix: "×",
      hint: "The FLSA default is 1.5× for hours over 40 in a workweek, but some employers pay more.",
      group: "Overtime",
    },
  ],

  compute(v) {
    const mode = v.mode === "salary" ? "salary" : "hourly";
    const rate = nonNegative(v.hourlyRate);
    const salary = nonNegative(v.annualSalary);
    const hours = Math.min(100, nonNegative(v.hoursPerWeek));
    const rawWeeks = nonNegative(v.weeksPerYear);
    const weeks = Math.min(52, rawWeeks);
    const overtimeHours = Math.min(40, nonNegative(v.overtimeHours));
    const rawMultiplier = toNumber(v.overtimeMultiplier);
    const multiplier = Math.min(3, Math.max(1, rawMultiplier));

    const regularHours = hours * weeks;
    const overtimeAnnualHours = overtimeHours * weeks;
    const baseHourly = mode === "salary" ? (regularHours > 0 ? salary / regularHours : 0) : rate;

    const regularPay = mode === "salary" ? salary : rate * regularHours;
    const overtimePay = baseHourly * multiplier * overtimeAnnualHours;
    const annual = regularPay + overtimePay;
    const monthly = annual / 12;
    const biweekly = annual / 26;
    const weekly = weeks > 0 ? annual / weeks : 0;
    const daily = baseHourly * 8;
    const effectiveHourly =
      regularHours + overtimeAnnualHours > 0
        ? annual / (regularHours + overtimeAnnualHours)
        : 0;
    const warnings = [];
    if (hours <= 0) {
      warnings.push("Enter paid hours per week above zero to calculate an annual equivalent.");
    }
    if (rawWeeks <= 0) {
      warnings.push("Enter at least one paid week per year.");
    } else if (rawWeeks > 52) {
      warnings.push("A year has 52 weeks; paid weeks are capped at 52 here.");
    }
    if (mode === "hourly" && rate <= 0) {
      warnings.push("Add an hourly rate above $0 to see earnings.");
    }
    if (mode === "salary" && salary <= 0) {
      warnings.push("Add an annual salary above $0 to see an hourly equivalent.");
    }
    if (rawMultiplier < 1) {
      warnings.push("An overtime multiplier below 1 would pay less than the regular rate; this page uses 1×.");
    }
    if (overtimeHours > hours && hours > 0) {
      warnings.push(
        `Overtime hours (${num(overtimeHours)}) exceed regular hours (${num(hours)}). Check the weekly split before using this estimate.`
      );
    }

    const hero =
      mode === "salary"
        ? {
            label: "Equivalent hourly rate",
            value: money(baseHourly, 2),
            note:
              regularHours > 0
                ? `${money(salary)} a year over ${num(regularHours)} regular paid hours (${
                    overtimeAnnualHours > 0
                      ? `plus ${num(overtimeAnnualHours)} overtime hours at ${num(multiplier, 1)}×`
                      : "no overtime"
                  }).`
                : "Add paid hours per week and paid weeks per year to calculate an hourly equivalent.",
          }
        : {
            label: "Estimated annual pay",
            value: money(annual),
            note:
              annual > 0
                ? `${money(monthly)} a month at ${money(rate, 2)} an hour${
                    overtimePay > 0 ? `, including ${money(overtimePay)} of overtime` : ""
                  }.`
                : "Add an hourly rate, paid hours and paid weeks to see annual pay.",
          };

    const rows = [
      {
        label: mode === "salary" ? "Base hourly equivalent" : "Regular hourly rate",
        value: money(baseHourly, 2),
      },
      {
        label: "Overtime hourly rate",
        value: money(baseHourly * multiplier, 2),
      },
      { label: "Regular paid hours per year", value: num(regularHours) },
      { label: "Overtime hours per year", value: num(overtimeAnnualHours) },
      { label: "Regular pay", value: money(regularPay) },
      { label: "Overtime pay", value: money(overtimePay) },
      { label: "Annual pay", value: money(annual), total: true },
      { label: "Monthly pay", value: money(monthly) },
      { label: "Biweekly pay", value: money(biweekly) },
      { label: "Weekly pay", value: money(weekly) },
      { label: "Per 8-hour day", value: money(daily) },
      { label: "Effective hourly rate", value: money(effectiveHourly, 2) },
    ];

    const cumulative = MONTHS.map((_, index) => monthly * (index + 1));

    return {
      hero,
      kpis: [
        {
          label: mode === "salary" ? "Base hourly" : "Hourly rate",
          value: money(baseHourly, 2),
          note: "Regular time only",
        },
        { label: "Annual pay", value: money(annual), note: "Including overtime" },
        { label: "Monthly pay", value: money(monthly), note: "Average across the year" },
        {
          label: "Overtime pay",
          value: money(overtimePay),
          note: `${num(overtimeHours)} hrs/week at ${num(multiplier, 1)}×`,
        },
      ],
      rows,
      breakdownTitle: "Pay at a glance",
      warnings,
      charts: [
        {
          type: "bar",
          title: "Regular pay vs. overtime",
          subtitle: "Overtime is paid at the multiplier you entered for the overtime hours only.",
          labels: ["Regular pay", "Overtime pay"],
          fmt: "money",
          series: [{ name: "Annual pay", values: [regularPay, overtimePay] }],
        },
        {
          type: "line",
          title: "Cumulative pay through the year",
          subtitle: "An even monthly average. Actual paychecks vary with the calendar and overtime.",
          labels: MONTHS,
          fmt: "money",
          series: [{ name: "Paid so far", values: cumulative, fill: true }],
        },
      ],
      table: {
        title: "Pay by period",
        columns: ["Period", "Amount", "How it is calculated"],
        rows: [
          ["Hour", money(baseHourly, 2), "Regular rate"],
          ["Overtime hour", money(baseHourly * multiplier, 2), `${num(multiplier, 1)}× the regular rate`],
          ["8-hour day", money(daily), "8 × regular rate"],
          ["Week", money(weekly), "All annual pay ÷ paid weeks"],
          ["Two weeks", money(biweekly), "All annual pay ÷ 26"],
          ["Month", money(monthly), "All annual pay ÷ 12"],
          ["Year", money(annual), "Regular pay + overtime pay"],
        ],
      },
      links: [
        {
          label: "Estimate take-home pay",
          description: "Apply the 2026 federal and state tax rules to this gross pay.",
          href: "#/federal-tax",
        },
        {
          label: "Build a monthly budget",
          description: "Turn the monthly figure into a plan for needs, wants and savings.",
          href: "#/budget",
        },
      ],
      notes: [
        "A full-time year is conventionally 2,080 hours: 40 hours a week for 52 weeks. It is a convention, not a legal definition, and it ignores holidays, vacation and sick leave unless you reduce paid weeks.",
        "Overtime rules depend on federal, state and local law and on whether you are exempt. Salaried does not automatically mean exempt, and some states use a daily overtime threshold. This page assumes 1.5× for the overtime hours you enter.",
        "The salary mode adds overtime as if it were paid at the equivalent hourly rate. Exempt employees usually receive no overtime, so set overtime hours to 0 for a pure salary comparison.",
        "Paid weeks should reflect unpaid time off. Starting from 52 weeks and subtracting unpaid vacation gives a more realistic annual figure for hourly workers.",
        "Figures are gross pay. Federal and state income tax, FICA, retirement contributions, health premiums and other deductions are not subtracted here.",
        "Bonuses, commissions, tips, shift differentials and holiday premiums are not modeled. Add them separately or fold them into an effective hourly rate.",
        "An hourly worker's income is not guaranteed: hours can be cut, and unpaid gaps between jobs count against the annual total.",
      ],
    };
  },
};
