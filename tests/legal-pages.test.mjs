import test from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {termsDocument} from '../shared/legal-content.js';
import {legalPageHTML} from '../shared/legal-pages.js';
import {mountBrandSpelling} from '../shared/brand-spelling.js';

test('approved terms retain all 25 numbered sections and all supplied paragraphs in order',()=>{
 const dom=new JSDOM(legalPageHTML('terms'));
 const doc=dom.window.document,sections=[...doc.querySelectorAll('.ik-legal-section')];
 assert.equal(sections.length,25);
 assert.equal(doc.querySelectorAll('.ik-legal-contents button').length,25);
 for(const [index,section] of sections.entries()){
  const approved=termsDocument.sections[index];
  assert.equal(section.querySelector('h2').textContent,approved.number+'. '+approved.title);
  const blocks=[...section.querySelectorAll('p,li')];
  assert.equal(blocks.length,approved.blocks.length);
  for(const [n,block] of blocks.entries()){
   const copy=block.cloneNode(true);copy.querySelectorAll('br').forEach(br=>br.replaceWith('\n'));
   assert.equal(copy.textContent,approved.blocks[n].text);
  }
 }
 assert.match(doc.body.textContent,/downtime period above 24 hours/);
 assert.match(doc.body.textContent,/full and absolute ownership/);
 assert.doesNotMatch(doc.body.textContent,/Policy not yet published|awaiting publication|Effective date:/);
 assert.equal(doc.querySelector('a[href="mailto:customercare@ikonectt.com"]').textContent,'customercare@ikonectt.com');
 assert.ok(doc.querySelector('a[href="tel:02013301220"]'));
 dom.window.close();
});

test('privacy page identifies the exact supplied clause without inventing a standalone policy',()=>{
 const dom=new JSDOM(legalPageHTML('privacy'));
 const doc=dom.window.document;
 assert.equal(doc.querySelectorAll('.ik-legal-section').length,1);
 assert.match(doc.querySelector('.ik-legal-source').textContent,/section 18/);
 assert.match(doc.querySelector('.ik-legal-section').textContent,/Nigeria Data Protection Act 2023/);
 assert.ok(doc.querySelector('a[href="#/terms"]'));
 const before=doc.querySelector('.ik-legal-document').textContent;
 const stop=mountBrandSpelling(doc.body);
 assert.equal(doc.querySelector('.ik-legal-document').textContent,before);
 stop();dom.window.close();
});
