import test from 'node:test';
import assert from 'node:assert/strict';
import {checkPublicServices} from '../scripts/check-public-services.mjs';
const plans=[{id:'home',name:'Published home plan',kind:'RESIDENTIAL'},{id:'office',name:'Published business plan',kind:'BUSINESS'}];
const response=value=>({ok:true,status:200,json:async()=>value});
function fetcher({plansFail=false,detailFail=false}={}){return async url=>{
 if(url.pathname.endsWith('/health'))return response({status:'ok',database:'connected'});
 if(url.pathname==='/api/v1/plans')return plansFail?{ok:false,status:503}:response({items:plans,total:plans.length});
 return response(detailFail?{...plans[0],id:'wrong'}:plans.find(plan=>url.pathname.endsWith('/'+plan.id)));
};}
test('release service check verifies both audiences and detail routes',async()=>{
 const result=await checkPublicServices('https://preview.test',{fetcher:fetcher()});
 assert.equal(result.plans,2);assert.equal(result.residential,1);assert.equal(result.business,1);assert.equal(result.planDetails,'verified');
});
test('healthy backend cannot hide a failing plans endpoint',async()=>{
 await assert.rejects(()=>checkPublicServices('https://preview.test',{fetcher:fetcher({plansFail:true})}),/plans.*HTTP 503/);
});
test('release service check rejects broken plan detail responses',async()=>{
 await assert.rejects(()=>checkPublicServices('https://preview.test',{fetcher:fetcher({detailFail:true})}),/details do not match/);
});
