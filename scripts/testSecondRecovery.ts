import assert from 'node:assert/strict';
import { parseNameEntries, removeExactDuplicateEntries, uniformIndex, removeEntryAt, wheelTargetAngle, wheelIndexAtPointer } from '../src/lib/nameDraw';
import {matchSelectedKeywords} from '../src/lib/resumeKeywordMatch';
assert.deepEqual(parseNameEntries(' Asha\r\n\nAsha\n Ben '),['Asha','Asha','Ben']);
assert.deepEqual(removeExactDuplicateEntries(['Asha','Asha','Ben']),['Asha','Ben']);
assert.deepEqual(removeEntryAt(['Asha','Asha','Ben'],1),['Asha','Ben']);
let source=[0xffffffff,2]; assert.equal(uniformIndex(3,()=>source.shift()!),2,'Reject biased tail, then pick evenly');
for(let count=2;count<150;count++)for(let idx=0;idx<count;idx++)for(const start of [0,1.3,6.22]){
 assert.equal(wheelIndexAtPointer(wheelTargetAngle(start,idx,count),count),idx, `pointer lands on index ${idx}/${count}`);
}
const match=matchSelectedKeywords('Fictional sample: customer service and inventory.','customer service, Inventory, cash handling, Excel, CUSTOMER SERVICE');
assert.equal(match.terms.length,4);assert.equal(match.coverage,50);
assert.deepEqual(match.missing,['cash handling','Excel']);
assert.equal(matchSelectedKeywords('JavaScript experience','Java').coverage,0);
assert.equal(matchSelectedKeywords('anything','').coverage,null);
console.log('Second recovery: rejection sampling, duplicate handling, wheel pointer alignment for 33k cases, custom requirement coverage.');
