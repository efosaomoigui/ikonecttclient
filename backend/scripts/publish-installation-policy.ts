import 'dotenv/config';
import {Database,audit} from '../src/core/database';
import {Config} from '../src/core/config';
import {clientKnowledge} from '../src/assistant/client-knowledge';
async function main(){const db=new Database(new Config());try{
 await db.mutate(async tx=>{for(const key of ['installation-process','installation-requirements']){
  const article=clientKnowledge.find(row=>row.key===key)!;
  const existing=await tx.knowledgeArticle.findUnique({where:{key}});
  if(existing?.answer===article.answer&&existing.published)continue;
  const row=await tx.knowledgeArticle.upsert({where:{key},create:article,update:{answer:article.answer,published:true}});
  await audit(tx,null,'knowledge.client_feedback_published','KnowledgeArticle',row.id,{key,source:'client-feedback-2026-11-30'});
 }});console.log('Approved installation, free first-month and equipment-ownership terms published');
 }finally{await db.$disconnect();}}
main().catch(()=>{console.error('Installation policy update failed');process.exitCode=1;});
