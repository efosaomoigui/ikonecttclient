import {test} from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import request from 'supertest';
import {Database,audit} from '../src/core/database';
import {Config} from '../src/core/config';
import {createApp} from '../src/bootstrap';
import {hashPassword} from '../src/core/crypto';
import * as C from '../../contracts';
import {Adapters} from '../src/integrations/adapters';
import {NotificationsService} from '../src/notifications/notifications.service';
import {UnsupportedEmailTemplate} from '../src/integrations/smtp';

test('MariaDB non-financial delivery profile', {skip:process.env.TEST_DATABASE_PROVIDER!=='mariadb',timeout:240000},async t=>{
  const url=new URL(process.env.TEST_DATABASE_URL||'');
  assert.equal(url.protocol,'mysql:');assert.ok(url.pathname.endsWith('_test'));
  assert.equal(process.env.DATABASE_URL,process.env.TEST_DATABASE_URL);
  const db=new Database(new Config());let app=await createApp(true);
  await app.init();
  const run=randomUUID().slice(0,8),password='Test-'+randomUUID();
  let token='',staffId='',leadId='',customerId='',ticketId='',articleId='';
  const api=(method:'get'|'post'|'patch',path:string,body?:object,access=token)=>{
    const call=request(app.getHttpServer())[method]('/api/v1'+path);
    if(access)call.set('Authorization','Bearer '+access);
    return body?call.send(body):call;
  };
  try{
    await t.test('health and real staff login use MariaDB transactions and row locks',async()=>{
      await request(app.getHttpServer()).get('/api/v1/health').expect(200);
      const staff=await db.mutate(async tx=>{const row=await tx.user.create({data:{kind:'STAFF',name:'MariaDB QA '+run,email:run+'@example.test',passwordHash:await hashPassword(password),roles:['ADMIN']}});await audit(tx,row.id,'storage.qa','User',row.id);return row;});staffId=staff.id;
      const response=await api('post','/auth/staff/login',{email:run+'@example.test',password},'').expect(200);
      token=response.body.accessToken;assert.deepEqual(response.body.principal.roles,['ADMIN']);
      await api('post','/auth/staff/login',{email:run+'@example.test',password:'wrong'},'').expect(401);
    });
    await t.test('enquiries preserve long messages, references and activity',async()=>{
      const input={name:'MiXeD '+run,email:run+'@example.test',phone:'+2348031234567',kind:'RESIDENTIAL',message:'A long enquiry. '.repeat(100),consent:true,idempotencyKey:randomUUID(),sourcePage:'support/contact',category:'GENERAL',sourceChannel:'WEBSITE'};
      const first=await api('post','/leads',input,'').expect(200);leadId=first.body.id;
      assert.equal((await api('post','/leads',input,'').expect(200)).body.id,leadId);
      await api('post','/leads',{...input,message:'changed'},'').expect(409);
      const concurrent={...input,idempotencyKey:randomUUID()};
      const duplicates=await Promise.all([api('post','/leads',concurrent,'').expect(200),api('post','/leads',concurrent,'').expect(200)]);
      assert.equal(duplicates[0].body.id,duplicates[1].body.id);
      assert.equal(await db.lead.count({where:{idempotencyKey:concurrent.idempotencyKey}}),1);
      const listing=await api('get','/admin/leads?search='+encodeURIComponent('mixed '+run)).expect(200);
      assert.equal(listing.body.items.find((row:any)=>row.id===leadId).message,input.message.trim());
      await api('patch','/admin/leads/'+leadId,{status:'CONTACTED',assignedToId:staffId,internalNote:'Follow up'}).expect(200);
      assert.ok((await api('get','/admin/leads/'+leadId).expect(200)).body.activity.length>=2);
    });
    await t.test('JSON roles preserve assignee filters and last-administrator protection',async()=>{
      const list=await api('get','/admin/leads/assignees').expect(200);assert.ok(list.body.some((row:any)=>row.id===staffId));
      assert.ok(await db.user.count({where:{...db.roleFilter(['ADMIN'])}}));
      const otherAdmins=await db.user.findMany({where:{id:{not:staffId},enabled:true,...db.roleFilter(['ADMIN'])},select:{id:true}});
      try{
        await db.user.updateMany({where:{id:{in:otherAdmins.map(row=>row.id)}},data:{enabled:false}});
        await api('patch','/admin/staff/'+staffId,{enabled:false}).expect(400);
      }finally{await db.user.updateMany({where:{id:{in:otherAdmins.map(row=>row.id)}},data:{enabled:true}});}
      const created=await api('post','/admin/staff',{name:'Support '+run,email:'support-'+run+'@example.test',password,roles:['SUPPORT']}).expect(200);
      assert.deepEqual(created.body.roles,['SUPPORT']);
      const session=await api('post','/auth/staff/login',{email:created.body.email,password},'').expect(200);
      await api('post','/auth/change-password',{currentPassword:password,password:password+'new'},session.body.accessToken).expect(200);
      const renewed=await api('post','/auth/staff/login',{email:created.body.email,password:password+'new'},'').expect(200);
      await api('get','/admin/staff',undefined,renewed.body.accessToken).expect(403);
      const record=await db.user.findUniqueOrThrow({where:{id:created.body.id}});assert.deepEqual(record.roles,['SUPPORT']);
    });
    await t.test('customer creation, support messages, assignment and encrypted outbox persist',async()=>{
      const customer=await api('post','/admin/customers',{accountNumber:'MDB-'+run,kind:'RESIDENTIAL',name:'QA customer '+run,email:'customer-'+run+'@example.test',phone:'+2348031234567'}).expect(200);customerId=customer.body.customer.id;
      const ticket=await api('post','/admin/tickets',{customerId,subject:'Connection enquiry '+run,message:'Please help with my connection.'}).expect(200);ticketId=ticket.body.id;
      await api('patch','/admin/tickets/'+ticketId,{assignedToId:staffId,status:'IN_PROGRESS'}).expect(200);
      await api('post','/admin/tickets/'+ticketId+'/messages',{message:'We are reviewing your enquiry.'}).expect(200);
      assert.ok((await api('get','/admin/tickets/'+ticketId).expect(200)).body.messages.length>=2);
      const outbox=await db.notification.findFirstOrThrow({where:{customerId}});assert.ok(!outbox.encryptedPayload.includes('token'));
      await db.$transaction(async tx=>{assert.ok(await db.nextNotification(tx));});
    });
    await t.test('knowledge JSON keywords and published guidance retain current answers',async()=>{
      const article=await api('post','/admin/knowledge',{key:'maria-'+run,category:'Support',question:'MariaDB connection help '+run,answer:'Restart your router once and check the cable connections.',keywords:['maria'+run],published:true}).expect(200);articleId=article.body.id;
      assert.deepEqual(article.body.keywords,['maria'+run]);
      const response=await api('post','/assistant/guidance',{message:'maria'+run},'').expect(200);assert.match(response.body.answer,/router/i);
      await api('patch','/admin/knowledge/'+articleId,{published:false}).expect(200);
    });
    await t.test('plan features and coverage aliases retain list-shaped API responses',async()=>{
      const created=await api('post','/admin/plans',{code:'maria-'+run,name:'Maria plan '+run,kind:'RESIDENTIAL',priceMinor:100000,speedMbps:50,features:['First benefit','Second benefit'],published:true}).expect(200);
      assert.deepEqual((await api('get','/plans/'+created.body.id).expect(200)).body.features,['First benefit','Second benefit']);
      await api('patch','/admin/plans/'+created.body.id,{features:[]}).expect(200);
      assert.deepEqual((await api('get','/plans/'+created.body.id).expect(200)).body.features,[]);
      const area=await api('post','/admin/service-areas',{name:'Maria area '+run,scope:'AREA',aliases:['alias-'+run]}).expect(200);
      const found=await api('get','/coverage/service-areas?search=alias-'+run).expect(200);
      assert.ok(found.body.items.some((row:any)=>row.id===area.body.id));
      assert.deepEqual(found.body.items.find((row:any)=>row.id===area.body.id).aliases,['alias-'+run]);
    });
    await t.test('simultaneous outbox workers claim different rows and preserve leases',async()=>{
      let release!:()=>void,locked!:()=>void;
      const hold=new Promise<void>(resolve=>{release=resolve;}),ready=new Promise<void>(resolve=>{locked=resolve;});
      let firstId:string|null=null;
      const first=db.$transaction(async tx=>{firstId=await db.nextNotification(tx);locked();await hold;return firstId;});
      try{await ready;const second=await db.$transaction(tx=>db.nextNotification(tx));assert.ok(firstId);assert.ok(second);assert.notEqual(second,firstId);}
      finally{release();await first;}
    });
    await t.test('promotions retain JSON artwork and publishing through existing endpoints',async()=>{
      const input=C.PromotionInput.parse({title:'Maria QA '+run,imageAlt:'Sample',imageData:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l9sAAAAASUVORK5CYII=',published:true});
      await api('patch','/admin/promotion',input).expect(200);
      assert.equal((await api('get','/promotions/active').expect(200)).body.promotion.title,input.title);
      await api('patch','/admin/promotion',{...input,published:false}).expect(200);
    });
    await t.test('financial operations remain explicitly unavailable and audit is append-only',async()=>{
      for(const path of ['/admin/orders','/admin/payments/'+randomUUID()+'/verify','/admin/wallet-top-ups/'+randomUUID()+'/verify','/admin/customers/'+customerId+'/wallet/adjustments'])await api('post',path,{}).expect(503);
      await assert.rejects(db.wallet.create({data:{customerId}}),/not enabled/);
      await assert.rejects(db.$executeRaw`INSERT INTO Wallet (id,customerId,postedMinor,reservedMinor) VALUES (${randomUUID()},${customerId},0,0)`);
      const row=await db.auditLog.findFirstOrThrow({where:{actorId:staffId}});
      await assert.rejects(db.auditLog.update({where:{id:row.id},data:{action:'tampered'}}));
      await assert.rejects(db.auditLog.delete({where:{id:row.id}}));
      assert.equal((await db.auditLog.findUniqueOrThrow({where:{id:row.id}})).action,row.action);
    });
    await t.test('rollback leaves neither a partial enquiry nor its audit record',async()=>{
      const id=randomUUID();await assert.rejects(db.mutate(async tx=>{await tx.lead.create({data:{id,name:'rollback',email:'rollback@example.test',phone:'+2348031234567',kind:'RESIDENTIAL',message:'rollback',consent:true}});await audit(tx,staffId,'storage.rollback','Lead',id);throw Error('cancel');}),/cancel/);
      assert.equal(await db.lead.count({where:{id}}),0);assert.equal(await db.auditLog.count({where:{entityId:id}}),0);
    });
    await t.test('application restart preserves enquiries and administrator access',async()=>{
      await app.close();app=await createApp(true);await app.init();
      assert.equal((await api('get','/admin/leads/'+leadId).expect(200)).body.id,leadId);
      assert.equal((await api('get','/admin/tickets/'+ticketId).expect(200)).body.id,ticketId);
      assert.equal((await api('get','/capabilities').expect(200)).body.localFinancialOperations,'disabled');
    });
    await t.test('fault reports queue one encrypted website notice only after the request commits',async()=>{
      const changes={EMAIL_ADAPTER:'smtp',SMTP_HOST:'smtp.example.test',SMTP_USER:'enquiries@example.test',SMTP_PASSWORD:'isolated-test-credential',SMTP_FROM:'enquiries@example.test',WEBSITE_ENQUIRY_TO:'enquiries-'+run+'@example.test',WEBSITE_ENQUIRY_CC:'customercare@example.test'};
      const previous=Object.fromEntries(Object.keys(changes).map(key=>[key,process.env[key]]));
      await app.close();Object.assign(process.env,changes);app=await createApp(true);await app.init();
      try{
        const delivered:any[]=[];Object.defineProperty(app.get(Adapters),'email',{value:{send:async(input:any)=>{if(input.template!=='WEBSITE_ENQUIRY'||input.destination!==changes.WEBSITE_ENQUIRY_TO)throw new UnsupportedEmailTemplate('Not enabled');delivered.push(input);return{simulated:false,provider:'SMTP',data:{reference:'isolated-test-delivery'}};}}});
        const input={name:'Fault QA '+run,email:'qa@example.test',phone:'+2348031234567',kind:'RESIDENTIAL',category:'FAULT',sourceChannel:'WEBSITE',sourcePage:'support/fault',message:'Isolated fault submission verification',consent:true,idempotencyKey:randomUUID()};
        const first=await api('post','/leads',input,'').expect(200);assert.equal((await api('post','/leads',input,'').expect(200)).body.id,first.body.id);
        const notices=await db.notification.findMany({where:{template:'WEBSITE_ENQUIRY',destination:changes.WEBSITE_ENQUIRY_TO}});assert.equal(notices.length,1);assert.ok(!notices[0].encryptedPayload.includes(input.message));
        const worker=app.get(NotificationsService);for(let i=0;i<100&&!(await db.notification.findUniqueOrThrow({where:{id:notices[0].id}})).status.includes('SENT');i++){if(!(await worker.dispatchOne()).processed)break;}
        assert.equal(delivered.length,1);assert.equal(delivered[0].payload.reference,first.body.id);assert.equal(delivered[0].destination,changes.WEBSITE_ENQUIRY_TO);
        assert.equal((await db.notification.findUniqueOrThrow({where:{id:notices[0].id}})).status,'SENT');
      }finally{for(const [key,value]of Object.entries(previous))if(value===undefined)delete process.env[key];else process.env[key]=value;}
    });
  } finally {
    await db.user.updateMany({where:{OR:[{email:run+'@example.test'},{email:'support-'+run+'@example.test'}]},data:{enabled:false}});
    await app.close();await db.$disconnect();
  }
});
