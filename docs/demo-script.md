# Sanad — demo script

Target: **2 minutes 50 seconds**, hard ceiling 3:00 (the rules cut judges off at three).
Format: screen recording of the app running locally, English voice-over, no camera, no face.
Every claim spoken here is one the code actually makes. Nothing is described as legal advice.

---

## 0:00 — 0:18 · The problem

**Screen:** a plain desktop. Then the sample contract PDF opens in a viewer, and the
camera scrolls slowly past Article 2, Article 5, Article 8.

**Voice:**
> "This is four pages of French. A shop owner in Casablanca signs it, because the
> price is right and the delivery is what he asked for. What costs him money is
> three weeks later: a renewal clause, a sixty-day notice window, a penalty he
> never read. Article 2 puts that penalty at half a percent a day, capped at ten
> percent of the order. On the order in this story, a hundred and eighty-four
> thousand dirhams, the cap is eighteen thousand four hundred dirhams, for a
> clause he never read. A summary would not have saved him either, because a
> summary loses the date."

---

## 0:18 — 0:40 · What Sanad does instead

**Screen:** Sanad at `localhost:3210`. Drag `contrat-fourniture.pdf` onto the drop zone.

**Voice:**
> "Sanad reads the document and returns obligations as records: what, how much,
> when, and the sentence it came from. Not prose. Records, because a record can
> be checked, and because a record can become a date in a calendar."

**Screen:** the run completes. Stats line: pages, records, grounded, unverified, seconds.

**Voice:**
> "One page, five obligations, and every one of them grounded — we will come back
> to what grounded means."

---

## 0:40 — 1:15 · Records, and the proof behind each one

**Screen:** scroll the record list. Hover the delivery record, then the penalty.

**Voice:**
> "Delivery in fifteen days, with a penalty of half a percent per day, capped at
> ten percent. Payment at thirty days. A twelve-month term, renewed silently
> unless someone gives sixty days' notice."

**Screen:** click into one record so the quote and page number are visible.

**Voice:**
> "Each record carries the sentence it came from and the page it was on. That is
> the difference between this and a chat window: you can check it in five seconds,
> in the document you already have."

---

## 1:15 — 1:45 · How the grounding works

**Screen:** a small diagram card in the app, or the README section, showing the
three steps. Keep it on screen while speaking.

**Voice:**
> "Three passes. First an exact quote match. Then, if the text was reflowed or the
> apostrophes differ, embeddings find the five closest sentences on that page.
> Then the model is asked one question: does this sentence actually state this
> claim? If nothing proves it, the record stays — marked unverified. It is never
> dropped, and it is never quietly promoted."

---

## 1:45 — 2:10 · Scanned paper

**Screen:** drag `lettre-mise-en-demeure.pdf` — an image-only PDF with no text layer.

**Voice:**
> "Most of what a small business receives is a scan or a phone photo. This letter
> has no text layer at all. The vision model on Nebius Token Factory reads the
> page, and the rest of the pipeline is unchanged."

**Screen:** results appear: the ten working-day deadline, the 184,000 MAD order,
the penalty clause.

**Voice:**
> "Ten working days to deliver, a hundred and eighty-four thousand dirhams at
> stake, and the penalty that applies if they do not."

---

## 2:10 — 2:30 · Darija, and the two artifacts

**Screen:** the Darija panel. Read the first line aloud slowly enough to be heard,
then move to the calendar link and the reply draft.

**Voice:**
> "The owner gets the same facts in Darija, in the language he actually reads.
> Then the two things he needs next: a calendar file with every dated obligation
> and a reminder a week before each one, and a reply draft in the document's own
> language for the items that ask for an answer."

**Screen:** open the `.ics` in a calendar view so the events are visible.

---

## 2:30 — 2:50 · Close

**Screen:** back to the top of the app, then the repository page.

**Voice:**
> "Four model roles on Nebius Token Factory: vision for scans, a small model for
> structured extraction, embeddings to find the sentence, and the same model again
> to confirm it. The code is public, MIT licensed, and runs with one command.
> Sanad does not tell you whether a document is fair or safe. It makes the
> document's own words impossible to miss."

---

## Production notes

- Record at 1440×900 or larger, browser zoom 110% so the quotes are legible.
- No music, no logo sting, no stock footage. The only audio is the voice-over; a
  plain screen recording reads as more credible for a developer-tool submission.
- **If the cut runs long, cut the second half of beat 4** — the "three passes"
  explanation. Keep the scan, keep the Darija panel, keep the unverified badge:
  the badge can carry the grounding story on its own.
- If a model call is slow, do not speed up the footage past the point where the
  numbers are readable; cut instead.
- The unverified badge must appear at least once on screen, even if it means
  using a document with a deliberately altered quote. Honesty about the failure
  case is the strongest part of the story.
- Anything shown must come from a real run. No mock-ups, no hand-edited JSON.
