import {pathToFileURL} from 'node:url';

export async function checkPublicServices(site,{fetcher=fetch}={}){
 const origin=new URL(site);
 if(!['http:','https:'].includes(origin.protocol)||origin.username||origin.password)throw Error('Use an HTTP(S) site origin');
 const get=async path=>{
  let response;
  try{response=await fetcher(new URL(path,origin),{cache:'no-store',signal:AbortSignal.timeout(15000)});}
  catch(error){throw Error(origin.origin+path+': '+error.message+(error.cause?.code?' ('+error.cause.code+')':''));}
  if(!response.ok)throw Error(path+' returned HTTP '+response.status);
  return response.json();
 };
 const health=await get('/api/v1/health');
 if(health.status!=='ok'||health.database!=='connected')throw Error('Backend database is not connected');
 const plans=[];let total;
 for(let page=0;page<20;page++){
  const result=await get('/api/v1/plans?offset='+plans.length+'&limit=100');
  if(!Array.isArray(result.items)||!Number.isInteger(result.total)||result.total<1)throw Error('Published plans are missing or invalid');
  if(total!==undefined&&total!==result.total)throw Error('Plan catalogue changed during verification; run the check again');
  total=result.total;plans.push(...result.items);
  if(plans.length>=total)break;
  if(!result.items.length)throw Error('Plan catalogue pagination is incomplete');
 }
 if(plans.length!==total)throw Error('Plan catalogue pagination is incomplete');
 const ids=new Set();
 for(const plan of plans){
  if(typeof plan.id!=='string'||!plan.id||typeof plan.name!=='string'||!plan.name.trim()||!['RESIDENTIAL','BUSINESS'].includes(plan.kind)||ids.has(plan.id))throw Error('Published plan records are invalid');
  ids.add(plan.id);
 }
 const audiences={residential:0,business:0};
 for(const kind of ['RESIDENTIAL','BUSINESS']){
  const matches=plans.filter(plan=>plan.kind===kind);
  if(!matches.length)throw Error('No '+kind.toLowerCase()+' plans are available');
  audiences[kind.toLowerCase()]=matches.length;
  const detail=await get('/api/v1/plans/'+encodeURIComponent(matches[0].id));
  if(detail.id!==matches[0].id||detail.name!==matches[0].name||detail.kind!==kind)throw Error('Plan details do not match the published catalogue');
 }
 return {origin:origin.origin,backend:'connected',plans:plans.length,...audiences,planDetails:'verified'};
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{for(const origin of process.argv.slice(2).length?process.argv.slice(2):['http://127.0.0.1:3000'])console.log(JSON.stringify(await checkPublicServices(origin)));}
 catch(error){console.error(error.message);process.exitCode=1;}
}
