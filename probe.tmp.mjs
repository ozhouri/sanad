import { runDocument } from './src/pipeline/run.js';
const r = await runDocument('./samples/' + process.argv[2], { withSummary: false });
console.log('pages', JSON.stringify(r.pages.map(p=>[p.page,p.readBy,p.chars])));
for (const x of r.records) console.log(`${x.verified ? 'OK  ' : 'BAD '}${x.type}|p${x.page}|a=${x.amount}|win=${x.windowDays}|${(x.quote||'').slice(0,60)}`);
