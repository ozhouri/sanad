# Sanad

Sanad turns a contract, a quote or an official letter into a dated list of what
you have to do, with every line tied to the page it came from.

Built for the Nebius AI Builder Hackathon. Uses Nebius Token Factory for every
model call: vision for scanned pages, a text model for extraction, and
embeddings and a model check to prove each claim against the source.

> Status: working, evaluated on three synthetic documents (11 of 11 expected
> records found, all grounded to their page). Nothing here is legal advice, and
> the app says so on every screen.

## What it does

1. **Reads the document.** Text PDFs are parsed directly. Scanned pages, photos
   and right-to-left pages are sent to a vision model, page by page: an Arabic
   text layer comes out of a PDF in visual order, so it cannot be quoted.
2. **Extracts obligations as data, not prose.** Parties, amounts, deadlines,
   penalties, notice periods, renewal terms — each one a structured record with
   the page and the exact sentence it came from.
3. **Proves every record.** Each extracted claim is embedded and matched back
   against the page text: an exact match first, then an embedding shortlist,
   then a one-question model check. A record that survives none of them is
   shown as unverified rather than guessed.
4. **Says what it means, in Darija.** The owner gets the plain-language version
   in Moroccan Arabic, and the same facts stay available in French.
5. **Produces the next actions.** A calendar file with the deadlines, and a
   short reply draft for the items that need an answer.

## Why

Small businesses in Morocco sign French and Arabic paperwork they cannot fully
read, and the expensive part is never the signature — it is the deadline nobody
diarised, the renewal nobody cancelled, the penalty nobody noticed. Sanad does
not give legal advice; it makes the document's own words impossible to miss.

## Scale

The evaluation set is three short documents. The test that matters is a contract
the size of the ones people actually receive, so `samples/contrat-long-100p.pdf`
is a 100-page French supply contract with the same clauses buried among ordinary
ones and annexes. Measured on one run against Token Factory:

| | |
|---|---|
| pages | 100 |
| read in | 49 chunks of pages, six extraction calls in flight at a time |
| extraction | about 105 s |
| grounding | 46 s |
| records | 964, of which 963 grounded to their page |
| tokens | 83,496 in, 117,147 out for extraction; 25,010 in, 822 out and 65,844 embedding tokens for grounding |
| cost | about 5 US cents at catalogue prices |

The Article 2 penalty, the 60-day notice window and the renewal clause are all
found and grounded. The honest problem at this size is not speed or cost: it is
964 records on one screen, most of them ordinary obligations from the annexes.
The interface copes technically and fails as a product. That is the next thing to
fix, and it is written down here rather than hidden.

## Run it

```bash
npm install
export NEBIUS_API_KEY="your Token Factory key"
npm start
```

Then open http://localhost:3210.

## Layout

```
src/pipeline/   extract → ground → summarise → calendar
src/ui/         the browser interface
evals/          a small set of documents with known answers
docs/           design notes and the demo script
```
