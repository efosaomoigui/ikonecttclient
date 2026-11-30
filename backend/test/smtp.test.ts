import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Config} from '../src/core/config';
import {SmtpMessagingProvider,UncertainEmailDelivery,websiteNotice} from '../src/integrations/smtp';
const config={values:{SMTP_FROM:'enquiries@example.test',WEBSITE_ENQUIRY_TO:'enquiries@example.test',WEBSITE_ENQUIRY_CC:'customercare@example.test'}} as Config;
const input={idempotencyKey:'notification-1',destination:'enquiries@example.test',template:'WEBSITE_ENQUIRY',payload:{reference:'ccdfdcaa-b272-4324-87cd-87bdb21f0a0e',category:'FAULT',name:'Test Customer',email:'customer@example.test',phone:'+2348031234567',message:'Connection is not working.'}};
test('website alerts use both configured mailboxes, visible CC and customer Reply-To',async()=>{
 const messages:any[]=[];const transport={verify:async()=>true,sendMail:async(message:any)=>{messages.push(message);return{messageId:message.messageId,accepted:['enquiries@example.test','customercare@example.test'],rejected:[]};}} as any;
 const provider=new SmtpMessagingProvider(config,transport);await provider.send(input);await provider.send(input);
 assert.equal(messages[0].to,'enquiries@example.test');assert.equal(messages[0].cc,'customercare@example.test');assert.equal(messages[0].replyTo,'customer@example.test');
 assert.equal(messages[0].from.address,'enquiries@example.test');assert.match(messages[0].subject,/fault report/);assert.match(messages[0].text,/Connection is not working/);assert.equal(messages[0].messageId,messages[1].messageId);
 assert.equal(messages[0].disableUrlAccess,true);assert.equal(messages[0].disableFileAccess,true);
 await assert.rejects(provider.send({...input,destination:'attacker@example.test'}));
});
test('invalid payloads cannot inject headers and partial/uncertain acceptance requires review',async()=>{
 assert.throws(()=>websiteNotice({...input.payload,email:'victim@example.test\r\nBcc: other@example.test'}));
 const partial=new SmtpMessagingProvider(config,{verify:async()=>true,sendMail:async()=>({messageId:'x',accepted:['enquiries@example.test'],rejected:['customercare@example.test']})} as any);
 await assert.rejects(partial.send(input),UncertainEmailDelivery);
 const uncertain=new SmtpMessagingProvider(config,{verify:async()=>true,sendMail:async()=>{throw Object.assign(Error('socket closed'),{command:'DATA'});}} as any);
 await assert.rejects(uncertain.send(input),UncertainEmailDelivery);
});
