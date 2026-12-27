<p align="center"><img src="docs/banner.jpg" alt="Banknote-style engraving of a worker with a suitcase, titled PayTrue" width="820"></p>

# PayTrue

**PayTrue compares the ad, the contract and the fee receipt for a job abroad, and shows what the worker really takes home.**

[![Live demo](https://img.shields.io/badge/live_demo-paytrue-17694a)](https://paytrue-six.vercel.app)
![Next.js](https://img.shields.io/badge/Next.js-16-15232b?logo=nextdotjs)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript&logoColor=white)
![Muse Spark](https://img.shields.io/badge/Muse_Spark-1.3-b92d1b?logo=meta)

- **[Live demo](https://paytrue-six.vercel.app)**: runs in the browser, no account, fictional sample papers included
- **[Demo video](https://youtu.be/EOR1EEHrd0g)** (1 min 28 s)
- **[Devpost submission](https://devpost.com/software/z-g09ric)**: write-up and gallery
- Built for **AI for Humanity** (Global Innovation League, Devpost, December 2026)
- Category: AI for Social Good, AI agent

## The problem

An ad says $1,200 a month with free housing and meals. The contract says $780, then takes $330 back for the dormitory, meals, an agency fee and insurance. The worker gets $450. The receipt adds a $4,800 loan at 3% a month. On the ad's pay the loan is gone in month 5. On the contract it takes until month 23 of 24.

No single paper shows this. You only see it by reading all three together, often in a language that is not your own.

## What it does

The page opens with three fictional sample papers. Press one button and the pay figure drops from $1,200 to $450 as each deduction is found.

| The papers | What is left | The debt |
|---|---|---|
| ![Three papers side by side](docs/01-papers.jpg) | ![Pay drops to 450 dollars](docs/02-take-home.jpg) | ![Debt chart](docs/03-debt.jpg) |

1. Open the demo, or add photos or text of your own papers.
2. Pick the language for the questions.
3. Press **Check these papers** and follow the agent's steps.
4. See which lines were used, highlighted on each paper.
5. Move the living cost slider to match real spending.
6. Read where the papers disagree and which ILO forced labour indicators have a matching line.
7. Copy the questions for the agency.

## How it works

```mermaid
flowchart LR
  P[Photos or text] --> T[Photos turned into text]
  T --> A[Agent: Muse Spark 1.3 with 10 tools]
  A -->|claim + quote| C{Checks in code}
  C -->|rejected, with reason| A
  C -->|accepted| F[Facts]
  F --> S[Month by month debt calculation]
  S --> U[Page]
  F --> U
```

The agent picks its own tool calls for up to 16 rounds ([lib/agent.ts](lib/agent.ts)). Code then checks each claim ([lib/quote.ts](lib/quote.ts)): the quote must exist word for word in the named document, the amount must be inside that quote, and an indicator must be one of the ILO's 11. The debt calculation ([lib/sim.ts](lib/sim.ts)) contains no AI and only uses facts that passed.

## Run it

Needs Node.js 22.18 or newer and a [Meta Model API](https://dev.meta.ai/docs/quickstart) key.

```bash
git clone https://github.com/AIVIETNAM-AIO-felixdoit/paytrue
cd paytrue
npm install
echo "MODEL_API_KEY=your_key" > .env.local
npm run dev
```

`MODEL_NAME` is optional and defaults to `muse-spark-1.3`.

## Tests and results

`npm test` runs 12 tests. They cover invented quotes, wrong numbers, quotes credited to the wrong paper, double counted deductions, pay conversion and the debt maths. All pass.

Two live runs on the sample papers took 32 and 35 seconds. The first ended at $450 and month 23, matching a separate script, with 3 contradictions and 7 of 11 indicators. One tilted photo of a typed job offer was also read correctly. This is a small check, not an evaluation.

## What is real and what is not

The agent, photo reading, checks and debt calculation run for real. The sample papers, companies and lender are fictional. If the live check fails, the page offers a recording of an earlier real run and labels it as a recording.

## Limits

- **It can miss things.** The checks prove that a line exists, not that the agent understood it.
- **It is not legal advice.** An indicator is a reason to ask questions, not proof of forced labour.
- **Languages are untested by native speakers.** The questions come in nine languages and need review.
- **Papers go to Meta's model.** PayTrue does not store them, but names and ID numbers should be covered first.
- **It has not been tried with real workers or real contracts.**

## What's next

1. Test with migrant support groups, using real contracts with names removed.
2. Native speaker review of the questions.
3. Compare contracts with the wage and fee rules of the destination country.
4. Read questions aloud.

## Credits

[Next.js](https://nextjs.org), [React](https://react.dev), [Motion](https://motion.dev), [Tailwind CSS](https://tailwindcss.com) and the [OpenAI Node SDK](https://github.com/openai/openai-node) (used as the client for Meta's API). Fonts: Bricolage Grotesque and Courier Prime. The 11 indicators come from the International Labour Organization's Indicators of Forced Labour.
