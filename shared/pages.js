import {locationDisplayName} from './location-display.js';
import {legalPageHTML} from './legal-pages.js';
import {contactSupportPageHTML} from '../option-e/contact-support.js';
import {plansFor,getPlan,planName,priceLabel,planOptions,detailRoute,planRoute,catalogueStatus} from './catalogue.js';
import {websiteData,officialPortal} from './public-data.js';
import {catalogueHTML,detailHTML,comparisonHTML,pricingNoteHTML} from './plan-ui.js';
import { company, categories, faqs, coverageStates, approvedAnswer } from './content.js';
import {escapeHTML as esc,formHTML,fieldHTML,addressFields,contactFields} from './forms.js';
import {aboutPageHTML,contactDetailsHTML} from './company-pages.js';
export const link=(route,label,secondary=false)=>`<a class="ik-button${secondary?' ik-button-secondary':''}" href="${route.startsWith('my-ikonectt')?officialPortal:'#/'+esc(route)}"${route.startsWith('my-ikonectt')?' target="_blank" rel="noopener noreferrer"':''}>${label}</a>`;
const actions=(...items)=>`<div class="ik-actions">${items.join('')}</div>`;
const section=(title,body,tint=false)=>`<section class="ik-section${tint?' ik-tint':''}"><div class="ik-wrap">${title?`<h2>${title}</h2>`:''}${body}</div></section>`;
const notice=text=>`<p class="ik-notice">${text}</p>`;
const photo=(purpose)=>`<div class="ik-image-slot" data-slot="${({'Residential lifestyle':'residential','Business collaboration':'business','Workplace connectivity':'solution','Company and people':'about'})[purpose]}" role="img" aria-label="Reserved photography: ${purpose}"><span>Photography reserved<br>Phase 2 · ${purpose}</span></div>`;
const editorial=(title,copy,purpose,buttons='')=>section('',`<div class="ik-editorial"><div><h2>${title}</h2><p class="ik-muted">${copy}</p>${buttons}</div>${photo(purpose)}</div>`);
const tile=(title,copy,route,cta='View Plans')=>`<article class="ik-panel"><h3>${title}</h3><p>${copy}</p>${link(route,cta)}</article>`;
const grid=(...items)=>`<div class="ik-grid">${items.join('')}</div>`;
const faqHTML=(items)=>items.map(([category,q,a])=>`<details class="ik-faq" data-category="${esc(category)}"><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('');
const cta=(title,copy,route,label)=>section(title,`<p class="ik-muted">${copy}</p>${actions(link(route,label))}`,true);
const selectedPlan=state=>{const plan=getPlan(state.plan);return plan?.audience===state.audience?plan:null;};
const journey=(route,state)=>planRoute(route,selectedPlan(state),state.audience);
const approvedCopy=key=>{
  const answer=approvedAnswer(key);
  return answer?'<p>'+esc(answer)+'</p>':'<p role="status">'+(websiteData.knowledge==='loading'?'Loading approved service information…':'Service information is currently unavailable. Contact customercare@ikonectt.com.')+'</p>';
};
const troubleshootingArticles={
 'no-internet':['No internet connection','router-no-internet'],
 slow:['Slow connection','speed-test'],
 wifi:['Devices and Wi-Fi passwords','device-wifi'],
 router:['Router powered on without internet','router-no-internet'],
 disconnections:['Intermittent disconnections','disconnections'],
 optical:['ONU/ONT and loss of optical signal','optical-signal'],
 outages:['Possible network outage','router-no-internet'],
 damage:['Equipment damage','equipment-damage'],
 payment:['Subscriptions, payments and renewal','subscription-renewal'],
};
const residentialCatalogue=()=>catalogueHTML('residential')+actions(link('residential/compare','Compare Plans',true),link('coverage?audience=residential','Check Coverage'),link('residential/installation','Installation Enquiry',true));
const planField=audience=>field('plan','Selected plan',{optional:true,options:planOptions(audience),help:'Choose a plan if you have one in mind.'});

const field=(name,label,extra={})=>({name,label,...extra});
const comments=field('comments','Additional information',{type:'textarea',optional:true});
const account=field('account','Customer account reference',{optional:true,help:'Do not share passwords or one-time codes.'});
const supportFields=[account,...contactFields,field('address','Service address'),field('category','Fault category',{options:['No internet connection','Slow connection','Wi-Fi','Router','Other']}),field('description','What is happening?',{type:'textarea',help:'Include when the problem started, affected devices and router lights.'}),field('preferred','Preferred contact method',{options:['Email','Phone']})];
export function supportSearchHTML(query={},promptOnly=false) {
  return `<div class="ik-help-search" role="search">${fieldHTML(field('search','Search help',{optional:true}),{search:query.search||''},'help')}${fieldHTML(field('category','Help category',{optional:true,noBlank:true,options:[['','All topics'],...categories]}),{category:query.category||''},'help')}</div><p id="ik-search-count" class="ik-muted" role="status" aria-live="polite"></p><div id="ik-search-results">${faqs.length?(promptOnly?'':faqHTML(faqs)):`<p>${websiteData.knowledge==='error'?'Help articles could not be loaded. Email customercare@ikonectt.com.':'Loading approved help articles…'}</p>`}</div>`;
}
export function renderPage(path,{state,query,template}) {
  switch(path) {
  case 'residential': return editorial('Broadband for your household.','Connect your devices for work, learning, streaming and everyday browsing.','Residential lifestyle',actions(link('residential/plans','View Residential Plans')))+section('How you use your connection',grid(tile('Work from home','Compare plan speeds for video calls and daily tasks.','residential/plans'),tile('Connect the household','Choose a plan for the devices and activities in your home.','residential/compare','Compare Plans')),true)+section('Getting connected',`${approvedCopy('installation-process')}${actions(link('residential/installation','Installation Enquiry'),link('support/faqs?category=coverage','Installation FAQs',true))}`,true);
  case 'residential/plans':return section('Residential service plans',residentialCatalogue());
  case 'residential/plans/demo-1':case 'residential/plans/demo-2':{const choices=plansFor('residential'),id=query.get('plan'),plan=id?getPlan(id):choices[path.endsWith('2')?1:0];if(!plan||plan.audience!=='residential')return section('Plan information',notice(catalogueStatus.message||'The selected plan is not currently published.')+actions(link('residential/plans','View Residential Plans')));return section('',detailHTML(plan));}
  case 'residential/compare':{const items=plansFor('residential'),first=items.find(p=>p.id===query.get('first'))||items[0],second=items.find(p=>p.id===query.get('second'))||items[2]||items[1]||items[0];if(!first||!second)return section('Compare plans',notice(catalogueStatus.message||'Plan comparison is currently unavailable.'));return section('Choose two plans',`<div class="ik-form">${fieldHTML(field('first','First plan',{noBlank:true,options:planOptions('residential')}),{first:first.id},'compare')}${fieldHTML(field('second','Second plan',{noBlank:true,options:planOptions('residential')}),{second:second.id},'compare')}</div><div id="ik-comparison">${comparisonHTML(first.id,second.id)}</div>${actions(link('residential/plans','View All Residential Plans',true))}`);}
  case 'residential/installation':return section('New installation process',approvedCopy('installation-process'))+section('Installation details',formHTML('installation',[...contactFields,...addressFields.slice(1,3),field('district','Area or estate'),field('street','Street address'),planField('residential'),comments],'Review Enquiry',{...state.address,plan:state.plan||''}));
  case 'business':return editorial('Plan your business connection.','Tell us about your workplace, team and online activities so we can discuss suitable options.','Business collaboration',actions(link('business/plans','View Business Plans'),link('business/solutions','Business Solutions',true)))+section('Find the right starting point',businessSegments(),true)+cta('Discuss your connection','Share your location, number of users and service requirements.','business/quote','Request a Quote');
  case 'business/solutions':return section('Choose your business needs',businessSegments()+grid(tile('Workplace connectivity','Discuss one office, several locations or a connection you are planning to replace.','business/solutions/connectivity','View Connectivity Options')))+section('Compare business plans',`<p>View published speeds and prices before preparing your enquiry.</p>${actions(link('business/plans','View Business Plans'))}`,true);
  case 'business/solutions/connectivity':case 'business/solutions/sme':case 'business/solutions/enterprise':return businessSolutionPage(path);
  case 'business/plans':return section('Business service plans',`${catalogueHTML('business')}${actions(link('business/quote','Request a Quote'),link('business/solutions','Business Solutions',true),link('coverage?audience=business','Check Coverage',true))}`);
  case 'business/quote':return section('Your business requirements',formHTML('quote',[field('company','Company name',{autocomplete:'organization'}),field('name','Contact name',{autocomplete:'name'}),field('email','Business email',{type:'email',autocomplete:'email'}),contactFields[2],field('location','Business location'),field('businessType','Business type'),field('interest','Service interest',{options:['Business connectivity','SME requirements','Enterprise requirements','Help choosing a service']}),planField('business'),field('requirements','Connectivity requirements',{type:'textarea'}),field('comments','Additional comments',{type:'textarea',optional:true})],'Review Quote Request',{plan:state.plan||''}));
  case 'coverage':case 'coverage/results':return coverageSearchPage(state,template);
  case 'coverage/verification':return section('Request an address review',formHTML('verification',[...contactFields,...addressFields,planField(state.audience),field('landmark','Nearest landmark',{optional:true}),comments],'Review Verification Request',{country:'Nigeria',...state.address,plan:state.plan||''}));
  case 'support':return section('Search help',supportSearchHTML({},true))+section('Help by topic',grid(...categories.map(([key,label])=>tile(label,'',`support/faqs?category=${key}`,'View Answers'))),true)+section('Help with your service',grid(tile('Connection problem','Follow a few router, Wi-Fi and device checks.','support/troubleshooting','Start Troubleshooting'),tile('Report a fault','Describe the issue and the checks you have tried.','support/fault','Review Fault Report'),tile('Service or account enquiry','Ask about installation, renewals, account access or a service change.','support/service-request','Review Service Request'),tile('Contact customer care','Find our email and phone number for your support enquiry.','support/contact','Contact Support')));
  case 'support/faqs':return section('Search questions and answers',supportSearchHTML({category:categories.some(([key])=>key===query.get('category'))?query.get('category'):'',search:query.get('search')||''}))+section('Need more help?',actions(link('support/troubleshooting','Troubleshooting'),link('support/contact','Contact Support',true)));
  case 'support/troubleshooting':return troubleshootingPage(query);
  case 'support/fault':return section('Your fault report',formHTML('fault',supportFields,'Review Fault Report',{address:Object.values(state.address||{}).filter(Boolean).join(', ')}));
  case 'support/service-request':return section('How can we help?',formHTML('service',[account,...contactFields,field('category','Request category',{options:['Installation assistance','Account access assistance','Plan or renewal question','Service change enquiry','Complaint','Other request']}),field('address','Service address',{optional:true}),field('description','Request details',{type:'textarea'}),field('preferred','Preferred contact method',{options:['Email','Phone']})],'Review Service Request'));
  case 'support/contact':{const form=formHTML('support',[...contactFields,account,field('category','Issue category',{options:categories.map(([,label])=>label)}),field('message','Your message',{type:'textarea'})],'Review Support Request');return template==='e'?contactSupportPageHTML(form):section('Contact options',contactDetailsHTML()+form);}
  case 'about':
   if(template==='e')return aboutPageHTML();
   return editorial('About Ikonectt.',company.description,'Company and people')+section('Built around different needs.','<p class="ik-muted">From households and estates to offices and organisations, Ikonectt supports different connectivity requirements.</p>',true)+cta('Find the right connection.','Explore home and business broadband options.','contact','Contact');
  case 'contact':return section('Contact details',contactDetailsHTML())+section('Help with a specific request',grid(tile('Home installation','Ask about connecting your home.','residential/installation','Installation Enquiry'),tile('Business connectivity','Share your workplace requirements.','business/quote','Request a Quote'),tile('Existing connection','Find answers or report a service problem.','support','Help Centre')))+section('General enquiry',formHTML('contact',[contactFields[0],contactFields[1],{...contactFields[2],optional:true},field('type','Enquiry type',{options:['General enquiry','Residential enquiry','Business enquiry','Customer support']}),field('message','Your message',{type:'textarea'})],'Review Message'),true);
  case 'privacy':case 'terms':return legalPageHTML(path);
  case 'my-ikonectt/sign-in':return section('Sign in',notice('Account sign-in is not connected here. Contact customer care for account assistance. Do not enter your password.')+formHTML('sign-in',[field('account','Account number',{autocomplete:'username',help:'Account lookup is not connected here.'}),field('password','Password',{type:'password',autocomplete:'current-password'})],'Review Sign In')+actions(link('my-ikonectt/forgot-password','Forgot Password',true),link('support/contact','Contact Support',true),link('my-ikonectt/preview','Account Information',true))+'<p class="ik-notice">Customer onboarding is staff-managed. There is no public registration.</p>');
  case 'my-ikonectt/forgot-password':return section('Recover access',formHTML('recovery',[field('account','Account number',{autocomplete:'username'})],'Review Recovery')+actions(link('my-ikonectt/sign-in','Back to Sign In',true),link('support/contact','Contact Support',true)));
  case 'my-ikonectt/preview':return section('Account information',notice('You are not signed in. No private customer information is loaded or shown.')+grid(tile('Your services','Service information requires authenticated access.','my-ikonectt/sign-in','Account Access'),tile('Payments and renewals','Payments and renewals are not processed here. Contact customer care for assistance.','support/contact','Ask for Help'),tile('Support requests','Public help remains available without login.','support','Help Centre')));
  default:return section('Page not found','<p>The requested page could not be found.</p>'+actions(link('home','Return Home'),link('support','Help Centre',true)));
  }
}
function businessSegments(){return grid(tile('Small businesses','Plan connectivity for your team and daily business activities.','business/solutions/sme','View Small Business Options'),tile('Enterprise organisations','Discuss multiple sites, larger teams or specific technical requirements.','business/solutions/enterprise','View Enterprise Options'));}
function businessSolutionPage(path){
 const kind=path.split('/').at(-1);
 const options={
  sme:{title:'Broadband for a small team.',intro:'Tell us how many people and devices use your connection, and what your working day involves.',caption:'Small business enquiry details',rows:[['People and devices','Number of users, computers, phones and other connected equipment'],['Daily activities','Video calls, online sales, cloud tools and other essential tasks'],['Your location','Office address and whether you are moving or replacing an existing connection']]},
  enterprise:{title:'Plan connectivity across your organisation.',intro:'Bring together the requirements for your sites, teams and applications before discussing a connection.',caption:'Enterprise enquiry details',rows:[['Sites and users','Number of sites, their full addresses and expected users at each'],['Applications','Business systems and activities that depend on connectivity'],['Service requirements','Required capacity, resilience and support arrangements for discussion; these are not confirmed service commitments']]},
  connectivity:{title:'Review your workplace connection.',intro:'Discuss a new office connection or explain what you need to change about your current service.',caption:'Workplace enquiry details',rows:[['Location','Full address and whether this is a new or existing workplace'],['Current connection','Your existing setup and any problems or limitations'],['Required changes','Expected users, online activities and when you need the connection']]}
 };
 const item=options[kind];
 return editorial(item.title,item.intro,'Workplace connectivity')+section('What to include in your enquiry',`<div class="ik-table-wrap"><table class="ik-table"><caption>${item.caption}</caption><tbody>${item.rows.map(([label,value])=>`<tr><th scope="row">${label}</th><td>${value}</td></tr>`).join('')}</tbody></table></div><p>Availability, equipment, installation costs and service terms must be confirmed for your location.</p>${actions(link('business/quote','Request a Quote'),link('business/plans','View Business Plans',true))}`);
}
export function coverageResultsHTML(state,compact=false){
  const rows=state.coverageAreas||[];
  if(compact&&!state.coverageLoading&&!state.coverageError&&state.coverageQuery&&rows.length){
    return `<p role="status" class="e-coverage-count">${rows.length} matching service area${rows.length===1?'':'s'}</p><p class="e-coverage-note">Service is listed in these areas. Exact-address feasibility requires confirmation.</p><ul class="e-coverage-matches">${rows.map(row=>`<li><a class="e-coverage-match" href="#/residential/installation?area=${encodeURIComponent(row.name)}"><span class="e-coverage-match-copy"><small>${esc(row.scope==='ESTATE'?'Estate':row.scope==='SITE'?'Site':'Area entry')}</small><strong>${esc(locationDisplayName(row.name))}</strong><span class="e-coverage-match-action">Enquire about this location</span></span><span class="e-coverage-match-arrow" aria-hidden="true">&#8594;</span></a>${row.notice&&row.notice!=='Service availability is indicated for this area. Your exact address requires feasibility confirmation.'?`<p class="e-coverage-match-note">${esc(row.notice)}</p>`:''}</li>`).join('')}</ul>${rows.some(row=>row.scope==='AREA')?'<p class="e-coverage-note">An area listing does not confirm service to every street or property.</p>':''}`;
  }
  const result=state.coverageLoading?'<p role="status">Searching service areas…</p>':state.coverageError?`<p role="alert">${esc(state.coverageError)}</p>`:state.coverageQuery?rows.length?`<p role="status">${rows.length} matching service area${rows.length===1?'':'s'}. Exact address feasibility still requires confirmation.</p><div class="ik-grid">${rows.map(row=>`<article class="ik-panel"><span class="ik-badge">${esc(row.scope==='ESTATE'?'Estate':row.scope==='SITE'?'Site':'Area entry')}</span><h3>${esc(locationDisplayName(row.name))}</h3><p>${esc(row.notice||'Service availability is indicated for this area. Your exact address requires feasibility confirmation.')}</p>${row.scope==='AREA'?'<p>This entry does not confirm that every street or property in the wider area is served.</p>':''}${actions(link('residential/installation','Enquire About This Address'))}</article>`).join('')}</div>`:'<p role="status">Coverage has not been confirmed for that location. A missing record does not mean service is unavailable.</p>'+actions(link('coverage/verification','Request an Address Review'),link('support/contact','Contact Customer Care',true)):'';
  return result||'<p>Enter an estate or area name to search.</p>';
}
function coverageSearchPage(state,template){
  const form=formHTML('coverage-search',[field('location','Estate, street or area')],'Search Coverage',{location:state.coverageQuery||state.address?.street||''},'','Search the listed service areas. A match indicates area presence; exact-address feasibility must be confirmed.');
  const results='<div data-coverage-results aria-live="polite" aria-busy="'+Boolean(state.coverageLoading)+'">'+coverageResultsHTML(state,template==='e')+'</div>';
  if(template==='e')return section('Find your estate or area','<div class="e-coverage-layout"><div class="e-coverage-search">'+form+'</div><section class="e-coverage-answer" aria-labelledby="coverage-results-heading"><h3 id="coverage-results-heading">Coverage information</h3>'+results+'</section></div>');
  return section('Find your estate or area',form)+section('Coverage information',results);
}
function coverageResult(state){
  if(!state.coverage) return section('No coverage result to show',notice('Start a new address check to review the next steps. Results are cleared when the page is refreshed.')+actions(link(journey('coverage',state),'Check Coverage'),link(journey(state.audience+'/plans',state),state.audience==='business'?'Explore Business Plans':'Explore Residential Plans',true)));
  const result=Object.hasOwn(coverageStates,state.coverage)?coverageStates[state.coverage]:coverageStates.unknown;
  return section('',`<div class="ik-result"><span class="ik-badge">Coverage requires confirmation</span><h2>${result.title}</h2><p>${result.text}</p><p class="ik-notice">Address entered: ${esc(addressFields.map(field=>state.address[field.name]).filter(Boolean).join(', '))}</p>${actions(link(journey(state.audience==='business'&&state.coverage==='available'?'business/quote':result.route,state),state.audience==='business'&&state.coverage==='available'?'Request a Quote':result.action),link(journey(state.audience+'/plans',state),state.audience==='business'?'Explore Business Plans':'Explore Residential Plans',true),link(journey('coverage',state),'Check Another Address',true))}</div>`);
}
function troubleshootingPage(query){
  const topic=query.get('topic'),guide=Object.hasOwn(troubleshootingArticles,topic)?troubleshootingArticles[topic]:null;
  if(!guide)return section('Choose a topic',notice('Choose the problem you are experiencing. These guides do not run tests on your connection.')+grid(...Object.entries(troubleshootingArticles).map(([key,[title]])=>tile(title,'',`support/troubleshooting?topic=${key}`,'Start Guide'))));
  return section(guide[0],approvedCopy(guide[1])+actions(link('support/fault','Report a Fault'),link('my-ikonectt/sign-in','Open My Ikonectt',true),link('support/contact','Contact Support',true),link('support/troubleshooting','All Guides',true)));
}
export function filterFAQs(search='',category='') {
  const value=search.toLocaleLowerCase().trim();
  return faqs.filter(([key,q,a])=>(!category||key===category)&&(!value||(q+' '+a).toLocaleLowerCase().includes(value)));
}
export function renderFAQResults(items){return items.length?faqHTML(items):'<p class="ik-notice">No matching answers. Try another search or <a href="#/support/contact">contact support</a>.</p>';}
