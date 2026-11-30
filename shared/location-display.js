const acronyms=new Set(['GRA','VGC','CBD','FCT','LGA','CBN','NNPC','NPA','NNL','NICON']);
const roman=/^(?:I|II|III|IV|V|VI|VII|VIII|IX|X)$/;
/** Presentation only: retain original API names and IDs for identity and reconciliation. */
export function locationDisplayName(value){
 let index=0;
 return String(value||'').normalize('NFC').trim().replace(/\s+/g,' ').replace(/\p{L}[\p{L}\p{M}]*/gu,word=>{
  const upper=word.toLocaleUpperCase('en-NG'),lower=word.toLocaleLowerCase('en-NG');
  if(acronyms.has(upper)||roman.test(upper)){index++;return upper;}
  if(index++>0&&['and','of','the','at'].includes(lower))return lower;
  return lower.charAt(0).toLocaleUpperCase('en-NG')+lower.slice(1);
 });
}
