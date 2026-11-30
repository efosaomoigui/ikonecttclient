import nodemailer,{Transporter} from 'nodemailer';
import {createHash} from 'node:crypto';
import {z} from 'zod';
import {Config} from '../core/config';
import type {MessagingProvider} from './adapters';

export class UncertainEmailDelivery extends Error {}
export class UnsupportedEmailTemplate extends Error {}
const notice=z.object({reference:z.string().uuid(),category:z.string().max(50),name:z.string().max(240),email:z.string().email(),phone:z.string().max(30),message:z.string().max(5000),planName:z.string().max(250).nullable().optional()});

export function websiteNotice(payload:Record<string,unknown>){
  const data=notice.parse(payload);
  return {subject:`Ikonectt ${data.category==='FAULT'?'fault report':'website enquiry'} — ${data.reference}`,replyTo:data.email,text:[
    data.category==='FAULT'?'A fault report has been recorded on the website.':'A website enquiry has been recorded.',
    '',`Reference: ${data.reference}`,`Category: ${data.category}`,`Name: ${data.name}`,`Email: ${data.email}`,`Phone: ${data.phone}`,
    ...(data.planName?[`Plan: ${data.planName}`]:[]),'','Message:',data.message,'','This request is saved in Admin/CRM. Email delivery does not determine whether the request is recorded.',
  ].join('\n')};
}

export class SmtpMessagingProvider implements MessagingProvider {
  private readonly transport:Pick<Transporter,'sendMail'|'verify'>;
  constructor(private readonly config:Config,transport?:Pick<Transporter,'sendMail'|'verify'>){
    const values=config.values;
    this.transport=transport||nodemailer.createTransport({host:values.SMTP_HOST,port:values.SMTP_PORT,secure:values.SMTP_SECURE==='true',requireTLS:true,
      auth:{user:values.SMTP_USER,pass:values.SMTP_PASSWORD},tls:{rejectUnauthorized:true,minVersion:'TLSv1.2'},
      connectionTimeout:10000,greetingTimeout:10000,socketTimeout:15000,disableFileAccess:true,disableUrlAccess:true,logger:false,debug:false});
  }
  verify(){return this.transport.verify();}
  async send(input:Parameters<MessagingProvider['send']>[0]):ReturnType<MessagingProvider['send']>{
    if(input.template!=='WEBSITE_ENQUIRY')throw new UnsupportedEmailTemplate('Email template is not enabled for this deployment');
    const values=this.config.values;
    if(input.destination!==values.WEBSITE_ENQUIRY_TO)throw new UnsupportedEmailTemplate('Website notification destination does not match server configuration');
    const content=websiteNotice(input.payload);
    const reference=createHash('sha256').update(input.idempotencyKey).digest('hex');
    let result;
    try{result=await this.transport.sendMail({from:{name:'Ikonectt Website',address:values.SMTP_FROM!},to:values.WEBSITE_ENQUIRY_TO,cc:values.WEBSITE_ENQUIRY_CC,
      ...content,messageId:`<website-${reference}@${values.SMTP_FROM!.split('@')[1]}>`,disableFileAccess:true,disableUrlAccess:true});}
    catch(error:any){
      // SMTP cannot provide exactly-once delivery. Do not blindly retry an ambiguous DATA outcome.
      if(['DATA','.'].includes(error?.command))throw new UncertainEmailDelivery('SMTP outcome requires manual review');
      throw error;
    }
    const accepted=new Set((result.accepted||[]).map((value:any)=>(typeof value==='string'?value:value.address).toLowerCase()));
    if(result.rejected?.length||result.pending?.length||![values.WEBSITE_ENQUIRY_TO!,values.WEBSITE_ENQUIRY_CC!].every(value=>accepted.has(value.toLowerCase())))throw new UncertainEmailDelivery('SMTP did not confirm all configured recipients');
    return {data:{reference:result.messageId},provider:'SMTP',simulated:false};
  }
}
