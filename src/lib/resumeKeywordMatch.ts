/** Match complete skill names, preserving punctuation in Node.js, CI/CD, C++, etc. */
export function hasResumeKeyword(text: string, keyword: string): boolean {
  const normalized = keyword.normalize('NFKC').trim();
  if (!normalized) return false;
  const escaped = normalized.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+');
  return new RegExp(`(?<![\\p{L}\\p{N}_+#])${escaped}(?![\\p{L}\\p{N}_+#])`, 'iu').test(text.normalize('NFKC'));
}

export function resumeWordCount(text: string): number {
  return text.trim().split(/\s+/u).filter(Boolean).length;
}

/** User-selected requirements work for any job category, not just the built-in software vocabulary. */
export function matchSelectedKeywords(resume:string, input:string) {
  const terms:string[]=[]; const seen=new Set<string>();
  for(const term of input.split(/[,\r\n]+/).map(s=>s.trim()).filter(Boolean)){
    const normalized=term.normalize('NFKC').toLowerCase().replace(/\s+/g,' ');
    if(!seen.has(normalized)){seen.add(normalized);terms.push(term);}
    if(terms.length>=50)break;
  }
  const matched=terms.filter(t=>hasResumeKeyword(resume,t));
  const missing=terms.filter(t=>!hasResumeKeyword(resume,t));
  return {terms,matched,missing,coverage:terms.length?Math.round(matched.length/terms.length*100):null};
}
