/* Pure rules shared by the scheduled quarterly book picker and its test interface. */
export const QP_MIN_NOMINATIONS = 3;

function normalize(value){
  return String(value||'').normalize('NFKC').trim().replace(/\s+/g,' ').toLocaleLowerCase('tr');
}

// The same book cannot be used to pad the minimum number of candidates.
export function distinctActiveNominations(nominations){
  const keys = new Set();
  return nominations.filter(n=>{
    if(n.status!=='active' || !normalize(n.bookTitle)) return false;
    const key = normalize(n.bookTitle)+'|'+normalize(n.bookAuthor);
    if(keys.has(key)) return false;
    keys.add(key);
    return true;
  });
}
export function quarterlySelectionAction(phase, count){
  if(phase==='nominating') return count>=QP_MIN_NOMINATIONS?'objecting':'reopen';
  if(phase==='objecting') return count>=QP_MIN_NOMINATIONS?'voting':'reopen';
  return null;
}
// Input is already randomly shuffled. Use play-in matches and randomly allocated byes
// instead of discarding books when the candidate count is not a power of two.
export function planQuarterlyBracket(candidates){
  if(candidates.length<QP_MIN_NOMINATIONS) return null;
  let bracketSize=1;
  while(bracketSize<candidates.length) bracketSize*=2;
  const pairCount=candidates.length-bracketSize/2;
  const pairEntries=candidates.slice(0,pairCount*2);
  const matches=[];
  for(let i=0;i<pairEntries.length;i+=2) matches.push([pairEntries[i],pairEntries[i+1]]);
  return {bracketSize,totalRounds:Math.log2(bracketSize),matches,byes:candidates.slice(pairCount*2)};
}
export function advanceQuarterlyBracket(winners,byes=[]){
  return [...winners,...byes];
}
export function quarterlyAdminActionAllowed(action,phase){
  return (action==='cancel' && phase==='reading') || (action==='restart' && phase==='cancelled');
}
