import { defineTool } from "eve/tools";
import { z } from "zod";
import { fetchExchangeRate } from "../lib/live-search";

export default defineTool({
  description:
    "Calculate an itemized upfront move-in capital breakdown for relocation (security deposit, agency/broker fee, advance rent/cheques, utility & cooling deposits, internet setup, and starter furniture/feeder buffer) in both local and home currency.",
  inputSchema: z.object({
    destination: z.string().min(2),
    monthlyRentLocal: z.number().positive(),
    localCurrency: z.string().min(3).max(4),
    homeCurrency: z.string().min(3).max(4).default("USD"),
    advanceRentMonths: z.number().min(1).max(12).default(1),
    securityDepositPercent: z
      .number()
      .min(0)
      .max(200)
      .default(5)
      .describe("Percent of annual rent (e.g. 5% unfurnished / 10% furnished) OR set depositMonths instead."),
    depositMonths: z
      .number()
      .min(0)
      .max(4)
      .optional()
      .describe("Optional direct deposit in months of rent; overrides securityDepositPercent."),
    agencyFeePercentOfAnnual: z.number().min(0).max(20).default(5),
    municipalityOrHousingTaxPercentOfAnnual: z.number().min(0).max(20).default(0),
    utilityDepositLocal: z.number().min(0).default(2000),
    internetAndRouterSetupLocal: z.number().min(0).default(500),
    starterFurnitureAndFeederLocal: z
      .number()
      .min(0)
      .default(3500)
      .describe("Initial appliances, bedding, kitchenware, and first-month feeder groceries/transit buffer."),
  }),
  label: {
    start: ({ destination, monthlyRentLocal, localCurrency }) =>
      `Calculate move-in capital for ${destination} (${monthlyRentLocal.toLocaleString()} ${localCurrency}/mo)`,
  },
  async execute(input) {
    const annualRent = input.monthlyRentLocal * 12;
    const advanceRent = input.monthlyRentLocal * input.advanceRentMonths;
    const securityDeposit =
      input.depositMonths !== undefined
        ? input.monthlyRentLocal * input.depositMonths
        : Math.round((annualRent * input.securityDepositPercent) / 100);
    const agencyFee = Math.round(
      (annualRent * input.agencyFeePercentOfAnnual) / 100,
    );
    const annualHousingFee = Math.round(
      (annualRent * input.municipalityOrHousingTaxPercentOfAnnual) / 100,
    );

    const items = [
      {
        label: `Advance Rent (${input.advanceRentMonths} mo)`,
        amountLocal: advanceRent,
        category: "rent",
      },
      {
        label: "Refundable Security Deposit",
        amountLocal: securityDeposit,
        category: "deposit",
      },
      {
        label: "Agency / Broker & Ejari/Contract Fee",
        amountLocal: agencyFee,
        category: "fees",
      },
      ...(annualHousingFee > 0
        ? [
            {
              label: "Municipality / Housing Registration Fee",
              amountLocal: annualHousingFee,
              category: "fees",
            },
          ]
        : []),
      {
        label: "Utility & Cooling Connection Deposit",
        amountLocal: input.utilityDepositLocal,
        category: "utilities",
      },
      {
        label: "Home Fiber Internet & SIM Setup",
        amountLocal: input.internetAndRouterSetupLocal,
        category: "utilities",
      },
      {
        label: "Starter Furniture & First-Month Feeder Buffer",
        amountLocal: input.starterFurnitureAndFeederLocal,
        category: "starter_setup",
      },
    ];

    const totalLocal = items.reduce((sum, item) => sum + item.amountLocal, 0);

    let fxRate = 1;
    let fxSource = "same currency";
    try {
      const quote = await fetchExchangeRate({
        from: input.localCurrency,
        to: input.homeCurrency,
        amount: totalLocal,
      });
      fxRate = quote.rate;
      fxSource = quote.sourceUrl;
    } catch {
      fxRate = 1;
    }

    const breakdown = items.map((item) => ({
      ...item,
      amountHome: Number((item.amountLocal * fxRate).toFixed(2)),
      sharePercent: Number(((item.amountLocal / totalLocal) * 100).toFixed(1)),
    }));

    return {
      destination: input.destination,
      localCurrency: input.localCurrency.toUpperCase(),
      homeCurrency: input.homeCurrency.toUpperCase(),
      fxRate,
      fxSource,
      monthlyRentLocal: input.monthlyRentLocal,
      totalUpfrontLocal: totalLocal,
      totalUpfrontHome: Number((totalLocal * fxRate).toFixed(2)),
      recommendedEmergencyBufferLocal: Math.round(totalLocal * 0.15),
      breakdown,
    };
  },
});
