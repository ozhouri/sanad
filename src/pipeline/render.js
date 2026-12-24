/**
 * The three artifacts the owner actually needs: what it means in Darija, the
 * dates in a calendar, and a reply for the items that ask for one.
 */
import { CONFIG } from '../config.js';
import { chat } from '../nebius.js';

const DARIJA_PROMPT = [
  'You explain business documents to a Moroccan small-business owner.',
  'Write in Moroccan Arabic (Darija) as it is written in messages, not in Modern Standard Arabic.',
  'Use the records you are given and nothing else. Do not add obligations that are not in the records.',
  'For each item say what it is, when it is due, and what happens if it is missed — but only if the records say it.',
  'Keep it short: one line per item, then one line about the most urgent date.',
  'Never give legal advice and never say the document is safe or valid. End with the sentence:',
  '"هادشي ملخص ديال الوثيقة، ماشي استشارة قانونية."',
].join('\n');

const REPLY_PROMPT = [
  'You draft a short business reply in the language of the original document (French for French, Arabic for Arabic).',
  'It answers only the items listed as needing a reply, in the order they appear.',
  'Be plain and neutral, no legal claims, no promises about payment dates the records do not support.',
  'Leave a blank line for anything the owner must fill in. Return only the letter, no commentary.',
].join('\n');

export async function darijaSummary(document, records) {
  const verified = records.filter((r) => r.verified);
  const { content } = await chat({
    model: CONFIG.models.extract,
    maxTokens: 900,
    temperature: 0.2,
    messages: [
      { role: 'system', content: DARIJA_PROMPT },
      {
        role: 'user',
        content: JSON.stringify({ document: document.kind, records: verified }, null, 1),
      },
    ],
  });
  return content.trim();
}

export async function replyDraft(document, records) {
  const needingReply = records.filter((r) => r.verified && (r.type === 'notice' || r.type === 'renewal'));
  if (needingReply.length === 0) return '';
  const { content } = await chat({
    model: CONFIG.models.extract,
    maxTokens: 700,
    temperature: 0.2,
    messages: [
      { role: 'system', content: REPLY_PROMPT },
      { role: 'user', content: JSON.stringify({ document: document.kind, records: needingReply }, null, 1) },
    ],
  });
  return content.trim();
}

const pad = (n) => String(n).padStart(2, '0');

function icsDate(date) {
  return `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}`;
}

function escapeIcs(text) {
  return String(text).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
}

/** A calendar file with one all-day event per dated record. */
export function calendarFile(document, records) {
  const dated = records.filter((r) => r.verified && r.dueOn);
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Sanad//EN',
    'CALSCALE:GREGORIAN',
  ];
  for (const record of dated) {
    const date = new Date(record.dueOn);
    if (Number.isNaN(date.getTime())) continue;
    const next = new Date(date.getTime() + 24 * 60 * 60 * 1000);
    lines.push(
      'BEGIN:VEVENT',
      `UID:${record.type}-${icsDate(date)}-${Math.abs(hash(record.quote))}@sanad`,
      `DTSTAMP:${icsDate(new Date())}T000000Z`,
      `DTSTART;VALUE=DATE:${icsDate(date)}`,
      `DTEND;VALUE=DATE:${icsDate(next)}`,
      `SUMMARY:${escapeIcs(`${label(record.type)}: ${record.what}`.slice(0, 120))}`,
      `DESCRIPTION:${escapeIcs(`${record.quote}\n\n${document.title} — page ${record.page}`)}`,
      'BEGIN:VALARM',
      'TRIGGER:-P7D',
      'ACTION:DISPLAY',
      'DESCRIPTION:One week left',
      'END:VALARM',
      'END:VEVENT',
    );
  }
  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

function hash(s) {
  let h = 0;
  for (let i = 0; i < String(s).length; i += 1) {
    h = (h << 5) - h + String(s).charCodeAt(i);
    h |= 0;
  }
  return h;
}

export function label(type) {
  return {
    payment: 'Payment',
    delivery: 'Delivery',
    deadline: 'Deadline',
    notice: 'Notice',
    renewal: 'Renewal',
    penalty: 'Penalty',
    obligation: 'Obligation',
  }[type] || 'Item';
}
