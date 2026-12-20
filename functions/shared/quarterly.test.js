import test from 'node:test';
import assert from 'node:assert/strict';
import { distinctActiveNominations,quarterlySelectionAction,planQuarterlyBracket,advanceQuarterlyBracket,quarterlyAdminActionAllowed } from './quarterly.js';

const books=n=>Array.from({length:n},(_,i)=>({id:String(i),bookTitle:'Kitap '+i,bookAuthor:'Yazar',status:'active'}));

test('zero, one or two distinct proposals always reopen nominations',()=>{
  for(let n=0;n<3;n++){
    assert.equal(quarterlySelectionAction('nominating',n),'reopen');
    assert.equal(quarterlySelectionAction('objecting',n),'reopen');
    assert.equal(planQuarterlyBracket(books(n)),null);
  }
  assert.equal(quarterlySelectionAction('nominating',3),'objecting');
  assert.equal(quarterlySelectionAction('objecting',3),'voting');
});
test('objected titles and normalized duplicates do not count toward the minimum',()=>{
  const input=[...books(2),{bookTitle:'  KİTAP  0  ',bookAuthor:'YAZAR',status:'active'},{bookTitle:'Another',status:'objected'},{bookTitle:' ',status:'active'}];
  assert.deepEqual(distinctActiveNominations(input),input.slice(0,2));
  assert.equal(quarterlySelectionAction('objecting',distinctActiveNominations(input).length),'reopen');
});
test('three books all take part: a first-round match and a randomly allocated bye',()=>{
  const input=books(3);
  const plan=planQuarterlyBracket(input);
  assert.equal(plan.totalRounds,2);
  assert.equal(plan.matches.length,1);
  assert.equal(plan.byes.length,1);
  assert.equal(advanceQuarterlyBracket([plan.matches[0][0]],plan.byes).length,2);
  assert.deepEqual([...plan.matches.flat(),...plan.byes],input);
});
test('for every size 3–65 all candidates are included and exactly one winner remains',()=>{
  for(let n=3;n<=65;n++){
    const input=books(n), plan=planQuarterlyBracket(input);
    assert.deepEqual([...plan.matches.flat(),...plan.byes],input);
    let remaining=advanceQuarterlyBracket(plan.matches.map(pair=>pair[0]),plan.byes);
    assert.equal(remaining.length,plan.bracketSize/2);
    for(let round=2;round<=plan.totalRounds;round++){
      assert.equal(remaining.length%2,0);
      remaining=remaining.filter((_,i)=>i%2===0);
    }
    assert.equal(remaining.length,1);
  }
});
test('cancel and restart are distinct and cannot restart a live reading/voting phase',()=>{
  for(const phase of ['nominating','objecting','voting','reading','cancelled',undefined]){
    assert.equal(quarterlyAdminActionAllowed('cancel',phase),phase==='reading');
    assert.equal(quarterlyAdminActionAllowed('restart',phase),phase==='cancelled');
  }
  assert.equal(quarterlyAdminActionAllowed('unknown','cancelled'),false);
});
