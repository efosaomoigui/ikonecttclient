import {termsDocument} from './legal-content.js';
import {escapeHTML as esc} from './forms.js';

function inline(text){
 return esc(text).replace(/https:\/\/portal\.ikonectt\.com/g,'<a href="https://portal.ikonectt.com" target="_blank" rel="noopener noreferrer">https://portal.ikonectt.com</a>')
  .replace(/customercare@ikonectt\.com/g,'<a href="mailto:customercare@ikonectt.com">customercare@ikonectt.com</a>')
  .replace(/02013301220/g,'<a href="tel:02013301220">02013301220</a>').replace(/\n/g,'<br>');
}
function blocksHTML(blocks){
 let output='',listing=false;
 for(const block of blocks){
  if(block.list&&!listing){output+='<ul>';listing=true;}
  if(!block.list&&listing){output+='</ul>';listing=false;}
  output+=block.list?`<li>${inline(block.text)}</li>`:`<p>${inline(block.text)}</p>`;
 }
 return output+(listing?'</ul>':'');
}
export function legalPageHTML(path){
 const privacy=path==='privacy';
 const sections=privacy?termsDocument.sections.filter(section=>section.number===18):termsDocument.sections;
 const contents=privacy?'':`<nav class="ik-legal-contents" aria-label="Terms contents"><h2>On this page</h2><ol>${sections.map(section=>`<li><button type="button" data-legal-section="${section.number}">${esc(section.title)}</button></li>`).join('')}</ol></nav>`;
 const note=privacy?'<p class="ik-legal-source">The following privacy provisions are reproduced from section 18 of iKonectt’s Terms and Conditions of Use.</p>':'';
 return `<section class="ik-section ik-legal-page"><div class="ik-wrap"><div class="ik-legal-layout">${contents}<article class="ik-legal-document" aria-label="${privacy?'Privacy and Data Protection':'Terms and Conditions of Use'}">${note}${sections.map(section=>`<section class="ik-legal-section" id="legal-section-${section.number}" aria-labelledby="legal-heading-${section.number}"><h2 id="legal-heading-${section.number}">${privacy?'':section.number+'. '}${esc(section.title)}</h2>${blocksHTML(section.blocks)}</section>`).join('')}${privacy?'<p class="ik-legal-related"><a href="#/terms">Read the full Terms and Conditions of Use</a></p>':''}</article></div></div></section>`;
}
