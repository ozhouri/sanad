# Devpost submission text

Draft. Anything in [SQUARE BRACKETS] is a link that does not exist yet and must
be filled before this text is submitted. Nothing here claims a result the code
has not produced.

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

The Arabic document taught us the sharpest lesson. Its PDF has a text layer, so
the first version of the pipeline read it as text, and every quote came out
reversed: word order and letters both, because that is how right-to-left text
sits in a PDF content stream. The text was there and unusable. An RTL page is
now treated like a scan and read by the vision model, which returns it in
logical order. That single change is the difference between an Arabic document
that can be quoted and one that cannot.

The second was honesty in the interface. A tool like this is dangerous exactly
when it looks confident, so the unverified badge is part of the product, not a
debug view.

## Accomplishments

- 11 of 11 expected records found across the three sample documents, and all 11
  grounded to their page, on the last run and on three consecutive runs before
  it. Run `node evals/run.js` in the repo to reproduce.
- The first extraction run scored 2 of 11. The model was reading the documents
  correctly and labelling everything "obligation": a delivery window, a payment
  term and a renewal clause all came back with the same type. Writing the type
  definitions into the prompt, one line each, took it to 11 of 11. The lesson is
  not "prompt harder"; it is that a schema without definitions is a suggestion.
- A scanned page with no text layer goes through vision and lands in the same
  record shape as a text PDF.
- The pipeline can record every model response and replay it, so the evaluation
  set runs without spending credits.

## What we learned

Structured output with a schema does most of the work that prompt engineering
gets blamed for. Once the model must answer with a `quote` and a `page`, the
unsupported answers become visible immediately.

The unverified badge is the part we are proudest of and the part we could not
show off. On every sample in the repository, every record grounded, so the badge
never appears. We tried to produce a document that fails honestly: a scan
degraded until the page could not be read gave us no records at all rather than
a confident wrong one, and a two-page document where a record could be attributed
to the wrong page was attributed correctly every time. The badge stays in the
product for the case where nothing proves a claim, and we would rather report
that we could not demonstrate it than stage one.

## Scale: a hundred pages

The samples are short. The test that matters is a contract the size people
actually receive, so `samples/contrat-long-100p.pdf` is a 100-page French supply
contract: definitions, delivery, penalties, payment, term and renewal,
confidentiality, liability, force majeure, termination, jurisdiction, and pages
of annexes with the clauses we care about buried on pages 1 to 8.

The first run at 28 pages failed, and that failure is the most useful thing we
found. The model's answer hit the output limit and the JSON came back cut in
half, so the document produced nothing at all. That is the failure mode of every
tool that puts a whole contract in one prompt. It is fixed three ways: pages are
read in chunks, the chunks run concurrently, and a truncated answer is salvaged
at its last complete record instead of being thrown away. Chunk results are
cached, so a run that dies halfway resumes rather than paying twice.

Measured on the 100-page contract, one run, catalogue prices:

| | |
|---|---|
| time | extraction about 105 s, grounding 46 s, parse under 1 s: under three minutes |
| tokens | extraction 83,496 in / 117,147 out; grounding 25,010 in / 822 out / 65,844 embedding |
| cost | under 5 US cents |
| records | 964, of which 963 grounded to their page |
| the three clauses | Article 2 penalty, the 60-day notice window and the renewal clause all found and grounded |

The honest part: 964 records is a wall, and a wall is not a product. The
interface now orders by what costs money and what is due soonest, keeps the
ordinary annex obligations behind a count, and puts the clauses a shop owner
would act on at the top. The pipeline was never the problem at this size; the
first screen was.

## Known limitation

On some runs the demand letter's 184,000 MAD lands as the amount on the deadline
record instead of as its own payment record. The figure is found, quoted and
grounded either way; the label varies between runs. We would rather name it than
have a judge find it.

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
