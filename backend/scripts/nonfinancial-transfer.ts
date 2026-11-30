import 'dotenv/config';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {Prisma} from '@prisma/client';
import {Database,audit} from '../src/core/database';
import {Config} from '../src/core/config';

const models=['Plan','CoverageLocation','CoveragePlan','Customer','User','ExternalReference','Lead','LeadActivity','Ticket','TicketMessage','ServiceArea','KnowledgeArticle','AssistantSettings','WebsitePromotion','AuditLog'];
const delegate=(name:string)=>name[0].toLowerCase()+name.slice(1);
async function main(){
 const [mode,file]=process.argv.slice(2);if(!['export','import'].includes(mode)||!file)throw Error('Use export|import with a protected JSON file');
 const config=new Config(),db=new Database(config);
 try{
  if(mode==='export'){
   if(config.values.DATABASE_PROVIDER!=='postgresql')throw Error('Export requires the existing PostgreSQL source');
   const tables=await db.snapshot(async tx=>{const data:Record<string,any[]>={};for(const model of models)data[model]=await (tx as any)[delegate(model)].findMany();return data;});
   // Sessions/reset links are not transferable, and credentials encrypted with a local key must not be copied.
   for(const settings of tables.AssistantSettings)Object.assign(settings,{encryptedCredential:null,enabled:false,lastTestStatus:'UNTESTED'});
   const payload={version:1,profile:'nonfinancial',createdAt:new Date().toISOString(),tables};
   writeFileSync(file,JSON.stringify(payload,(_,value)=>typeof value==='bigint'?value.toString():value),{flag:'wx',mode:0o600});
   console.log(JSON.stringify({exported:true,counts:Object.fromEntries(models.map(model=>[model,tables[model].length]))}));
  }else{
   if(config.values.DATABASE_PROVIDER!=='mariadb'||config.values.LOCAL_FINANCIAL_OPERATIONS!=='disabled')throw Error('Import requires the MariaDB non-financial profile');
   const content=readFileSync(file,'utf8'),manifest=JSON.parse(content),fingerprint=createHash('sha256').update(content).digest('hex');
   if(manifest.version!==1||manifest.profile!=='nonfinancial'||!manifest.tables||Object.keys(manifest.tables).sort().join()!==[...models].sort().join())throw Error('Invalid transfer manifest');
   if(await db.auditLog.findFirst({where:{action:'storage.import_completed',entityId:fingerprint}})){console.log('This verified import already completed; credentials and records were left unchanged');return;}
   await db.mutate(async tx=>{
    for(const model of models)if(await (tx as any)[delegate(model)].count())throw Error('Import requires an empty target; existing records were not overwritten');
    for(const model of models){
     const definition=Prisma.dmmf.datamodel.models.find(value=>value.name===model)!;
     const fields=new Map(definition.fields.filter(field=>field.kind!=='object').map(field=>[field.name,field]));
     let rows=manifest.tables[model];if(!Array.isArray(rows))throw Error('Invalid table in manifest');
     if(model==='CoverageLocation'){
      const remaining=[...rows],ordered:any[]=[],seen=new Set<string>();
      while(remaining.length){const index=remaining.findIndex(row=>!row.parentId||seen.has(row.parentId));if(index<0)throw Error('Invalid coverage parent tree');const [row]=remaining.splice(index,1);ordered.push(row);seen.add(row.id);}rows=ordered;
     }
     for(const row of rows){
      const data:Record<string,unknown>={};
      for(const [key,value]of Object.entries(row)){const field=fields.get(key);if(!field)throw Error('Unknown transfer field');data[key]=value===null?null:field.type==='DateTime'?new Date(value as string):field.type==='BigInt'?BigInt(value as string):value;}
      await (tx as any)[delegate(model)].create({data});
     }
    }
    await audit(tx,null,'storage.import_completed','StorageImport',fingerprint,{profile:'nonfinancial',counts:Object.fromEntries(models.map(model=>[model,manifest.tables[model].length]))});
   });
   const counts=Object.fromEntries(await Promise.all(models.map(async model=>[model,await(db as any)[delegate(model)].count()])));
   for(const model of models)if(counts[model]!==manifest.tables[model].length+(model==='AuditLog'?1:0))throw Error('Post-import count mismatch');
   console.log(JSON.stringify({imported:true,counts,credentials:'preserved; not printed'}));
  }
 }finally{await db.$disconnect();}
}
main().catch(()=>{console.error('Non-financial transfer failed; source and existing target records have not been overwritten. Review the protected configuration and manifest.');process.exitCode=1;});
