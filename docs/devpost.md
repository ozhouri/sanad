# Devpost submission text

Draft. Anything in [SQUARE BRACKETS] is a number or a link that does not exist
yet and must be filled from a real run before this text is submitted. Nothing
here claims a result the code has not produced.

## Project name

Sanad

## Elevator pitch (tagline, one line)

A contract becomes a dated list of what you owe, and every line is tied to the
page it came from.

## Inspiration

A small business in Morocco signs a four-page French contract or receives an
official letter. The owner reads enough to sign. What costs money comes later: a
renewal clause that fires on its own, a 15-day notice window that closes, a late
delivery penalty nobody calculated, an invoice due 30 days after one that was
never sent. The expensive part is never the signature.

Generic chat assistants answer this with a summary, which is exactly the wrong
shape: the date, the amount and the sentence that made the claim true all
disappear into a paragraph. What the owner needs is records they can act on, and
a way to check each one against the paper.

## What it does

1. Reads the document. Text PDFs are parsed directly; pages with no text layer,
   which is most of what a small business actually has, are rendered and read by
   a vision model.
2. Extracts obligations as data: payments, deadlines, delivery windows, notice
   periods, renewal terms, penalties. Each one is a record with an amount, a
   window in days, the page number, and the sentence it came from.
3. Proves each record against its page: an exact quote match first, then an
   embedding shortlist of the sentences on that page, then a one-question model
   check on the best candidate. A record that survives none of the three is kept
   and shown as unverified. It is never dropped and never quietly promoted.
4. Says it in Darija. The owner gets the plain-language version in Moroccan
   Arabic, and the same facts stay available in French.
5. Produces the next actions: a calendar file with the deadlines, and a short
   reply draft for the items that need an answer.

It is not legal advice, and it says so on every screen.

## How we built it

Node.js, one OpenAI-compatible client pointed at Nebius Token Factory, and a
pipeline in four steps: ingest, extract, ground, render.

- `Qwen/Qwen3.8-27B` (vision) transcribes scanned pages.
- `Qwen/Qwen3-30B-A3B-Instruct-2507` does structured extraction against a strict
  JSON schema, so the output is records, not prose. The same model answers the
  yes/no check in the grounding step, because there is no rerank model in the
  catalogue today.
- `Qwen/Qwen3-Embedding-8B` shortlists candidate sentences for that check.

The evaluation set is three synthetic documents with the records a careful human
reader would find: a supply contract, a formal demand letter, and an Arabic
lease amendment. Missing a deadline is the failure that costs money, so the
score is recall of expected records, plus how many of those were grounded to
their page.

## Challenges

Grounding was the hard part. An exact string match breaks on the first reflowed
line, curly quote or Arabic ligature, and a model asked "is this supported?" will
happily say yes to a paraphrase it invented. Three passes with different failure
modes, cheapest first, was the only shape that held.

The second was honesty in the interface. A tool like this is dangerous exactly
when it looks confident, so the unverified badge is part of the product, not a
debug view.

## Accomplishments

- [N]/[N] expected records found across the three sample documents, with [N]
  grounded to their page. Run `node evals/run.js` in the repo to reproduce.
- A scanned page with no text layer goes through vision and lands in the same
  record shape as a text PDF.
- The pipeline can record every model response and replay it, so the evaluation
  set runs without spending credits.

## What we learned

Structured output with a schema does most of the work that prompt engineering
gets blamed for. Once the model must answer with a `quote` and a `page`, the
unsupported answers become visible immediately.

## What's next

- The Darija summary and the reply draft need a native speaker's review before
  anyone relies on the wording.
- Multi-document threads: one invoice that refers to one contract.
- A WhatsApp channel, because that is where the document arrives.

## Built with

node.js, javascript, nebius-token-factory, qwen, pdfjs, json-schema

## Links

- Code: https://github.com/ozhouri/sanad (MIT)
- Demo video: [VIDEO URL]
- Try it: [LIVE URL, or "run locally: npm install && npm start"]

## Prize categories to select

- Main prizes (the overall ranking).
- Do not select the Tavily or Composio bonus prizes: the project uses neither.
