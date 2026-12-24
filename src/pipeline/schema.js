/**
 * The extraction contract. Everything downstream depends on this shape, so it
 * lives in one file and is used both as the JSON schema the model must satisfy
 * and as the shape the interface renders.
 */
export const RECORD_TYPES = [
  'payment',
  'delivery',
  'deadline',
  'notice',
  'renewal',
  'penalty',
  'obligation',
];

export const EXTRACTION_SCHEMA = {
  name: 'sanad_extraction',
  strict: true,
  schema: {
    type: 'object',
    additionalProperties: false,
    required: ['document', 'records'],
    properties: {
      document: {
        type: 'object',
        additionalProperties: false,
        required: ['title', 'kind', 'language', 'parties', 'signedOn'],
        properties: {
          title: { type: 'string' },
          kind: { type: 'string' },
          language: { type: 'string' },
          signedOn: { type: ['string', 'null'] },
          parties: {
            type: 'array',
            items: {
              type: 'object',
              additionalProperties: false,
              required: ['name', 'role'],
              properties: { name: { type: 'string' }, role: { type: 'string' } },
            },
          },
        },
      },
      records: {
        type: 'array',
        items: {
          type: 'object',
          additionalProperties: false,
          required: ['type', 'what', 'amount', 'currency', 'dueOn', 'windowDays', 'quote', 'page'],
          properties: {
            type: { type: 'string', enum: RECORD_TYPES },
            what: { type: 'string' },
            amount: { type: ['number', 'null'] },
            currency: { type: ['string', 'null'] },
            dueOn: { type: ['string', 'null'] },
            windowDays: { type: ['number', 'null'] },
            quote: { type: 'string' },
            page: { type: 'number' },
          },
        },
      },
    },
  },
};
