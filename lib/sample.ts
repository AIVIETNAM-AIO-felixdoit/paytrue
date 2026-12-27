import type { Doc } from "./types.ts";

/** Fictional papers written for the demo. The agency, employer and lender do not exist. */
export const SAMPLE: Doc[] = [
  {
    id: "ad", kind: "ad", title: "Job ad",
    text: `WORK ABROAD! ELECTRONICS FACTORY
Harbor Star Electronics is hiring 40 workers
USD 1,200 per month
Free housing and free meals
8 hours a day, 5 days a week
Fly in 3 weeks. No experience needed.
Bright Path Recruitment`,
  },
  {
    id: "contract", kind: "contract", title: "Employment contract",
    text: `EMPLOYMENT CONTRACT
Between Harbor Star Electronics (the Employer) and the Worker

1. Term. This contract runs for 24 months from arrival.
2. Wage. The Employer shall pay a basic wage of USD 780 per month.
3. Hours. The Worker shall work 12 hours per day, 6 days per week. Overtime is included in the basic wage.
4. Deductions. The following are deducted from the wage every month:
   (a) dormitory, USD 120
   (b) meals, USD 90
   (c) agency service fee, USD 85
   (d) insurance and administration, USD 35
5. Deposit. Wages for the first 2 months are held by the Employer and returned at the end of the contract.
6. Documents. The Employer shall keep the Worker's passport for safekeeping during the term.
7. Early exit. A Worker who leaves before the end of the term shall pay USD 2,500.
8. Leave from the dormitory after 9 p.m. requires written permission from the supervisor.`,
  },
  {
    id: "receipt", kind: "receipt", title: "Agency fee receipt",
    text: `BRIGHT PATH RECRUITMENT
Receipt no. 00417

Placement fee: USD 4,800
Paid by loan from Bright Path Credit
Interest: 3% per month
First payment due 30 days after departure
Fee is not refundable`,
  },
];
