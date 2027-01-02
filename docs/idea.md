# Why this, and why on Token Factory

## The problem

A Moroccan small business signs a four-page French contract or receives an
official letter. The owner reads enough to sign. What actually costs money is
later: a renewal clause that fires, a 15-day notice window that closes, a
penalty that applies to late delivery, a payment due 30 days after an invoice
that was never sent.

## The gap in existing tools

Generic chat assistants summarise. A summary is exactly the wrong shape: it
loses the date, the amount, and the sentence that made it true. What is needed
is extraction into records, each one traceable to a page, plus a plain-language
version for the person who signs.

## What Token Factory gives us, concretely

- **Vision models** (`image2text`, e.g. `Qwen/Qwen3.8-27B`, `nvidia/Nemotron-3.5-Super-VL`)
  read scanned pages and phone photos, which is most of what a small business
  actually has.
- **A cheap text model** (`Qwen/Qwen3-30B-A3B-Instruct-2507`) does structured
  extraction with a JSON schema, so the output is records, not paragraphs.
- **`Qwen/Qwen3-Embedding-8B`** shortlists the sentences on a page that could
  be the source of a claim, and the extraction model then answers one yes/no
  question about the best candidate. There is no rerank model in the catalogue
  today, so the check pass uses the extraction model. Either way a claim ends up
  with a citation or is marked unverified.
- All of it over one OpenAI-compatible endpoint, which keeps the code small.

## Judging criteria, honestly

- Technological implementation: three model roles (vision, structured
  extraction, embedding) doing distinct jobs, not one model wrapped in a chat
  box.
- Presentation: the demo shows a real document going in and dated obligations
  coming out, with the source sentence highlighted.
- Potential impact: a specific audience with a specific, recurring, expensive
  problem.
- Quality of the idea: the output is a calendar and a reply draft, not a
  summary — the artifact the owner actually needs.
