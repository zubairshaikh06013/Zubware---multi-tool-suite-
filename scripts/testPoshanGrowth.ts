import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {calculateGrowth,parseTable,tableNames,lmsScore,dateDays,type GrowthTables,type Input} from '../src/lib/poshanGrowth';
const tables=Object.fromEntries(tableNames.map(n=>[n,parseTable(readFileSync('public/resources/poshan-growth/'+n+'anthro.txt','utf8'),n==='wei'||n==='len'?'age':'length')])) as GrowthTables;
assert.deepEqual(tableNames.map(n=>tables[n].size),[3654,3654,1302,1102]);
const dob='2020-01-01';
const date=(d:number)=>new Date(Date.parse(dob+'T00:00:00Z')+d*86400000).toISOString().slice(0,10);
const run=(over:Partial<Input>={})=>calculateGrowth(tables,{sex:'1',dob,measured:date(365),cm:75.7,kg:9.6,position:'l',swelling:'no',...over});
const fixture=run({sex:'2',measured:date(1522),kg:17,cm:105,position:'h'});assert.equal(fixture.scores[1].score?.toFixed(2),'0.24','WHO anthro weight-for-age regression fixture');
const fixture2=run({measured:date(44),cm:50,kg:4,position:'l'});assert.equal(fixture2.scores[0].score?.toFixed(2),(((50/56.4833)-1)/0.03492).toFixed(2),'WHO anthro length-for-age regression fixture');
const neutral=run();console.log('Sample',JSON.stringify(neutral));assert(neutral.scores.every(s=>s.score!==null&&Math.abs(s.score)<1));
assert.equal(run({measured:date(500),position:'h',cm:80}).adjustedCm,80.7);
assert.equal(run({measured:date(731),position:'l',cm:89}).adjustedCm,88.3);
for(const swelling of ['yes','unknown'] as const){const r=run({swelling});assert.equal(r.scores[1].score,null);assert.equal(r.scores[2].score,null);assert.equal(r.bmi,null);}
assert.equal(run({cm:40}).scores[2].score,null);
assert.equal(run({kg:100}).scores[1].score,null);
assert.throws(()=>run({cm:0}));assert.throws(()=>run({measured:'2026-01-01'}));assert.throws(()=>run({measured:date(44),position:'h'}));assert.throws(()=>dateDays('2025-02-30'));
for(const sex of ['1','2'] as const){for(const tableName of ['wei','len'] as const){for(const d of [0,44,365,730,731,1200,1825]){const lms=tables[tableName].get(sex+':'+d)!;assert(Math.abs(lmsScore(lms[1],lms,tableName==='wei'))<1e-12);}}}
console.log('WHO fixtures, median invariance, invalid data, oedema, length/height transitions passed');
import medians from '../src/data/poshanReferenceMedians.json';
for(const row of medians) {
 for (const [sex,cm,kg] of [['1',row.boyCm,row.boyKg],['2',row.girlCm,row.girlKg]] as const) {
  assert.equal(cm,Number(tables.len.get(sex+':'+row.days)![1].toFixed(1)));
  assert.equal(kg,Number(tables.wei.get(sex+':'+row.days)![1].toFixed(1)));
 }
}
const girl=calculateGrowth(tables,{sex:'2',dob:'2023-01-01',measured:'2025-01-01',cm:85,kg:8.5,position:'h',swelling:'no'});
assert.deepEqual(girl.scores.map(x=>x.score?.toFixed(2)),['-0.23','-2.54','-3.45']);
assert.equal(girl.scores[2].tone,'danger');
console.log('Published chart medians and second worked example verified');
