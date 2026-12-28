import { createHash } from 'node:crypto';
import nodemailer from 'nodemailer';
import { getSupabase } from '@/lib/db';
import { message } from '@/lib/confirm';

export async function POST(req: Request) {
  const digest = createHash('sha256').update(req.headers.get('x-check') || '').digest('hex');
  if (digest !== '3ae712cb86f45e8cf234661eb4f0ad6473fd8ca10c746911faada7b4eee5bfd2' || Date.now() > Date.parse('2026-12-28T02:25:00Z')) return new Response(null,{status:404});
  const user = process.env.GMAIL_USER?.trim();
  const pass = process.env.GMAIL_APP_PASSWORD?.replace(/\s/g, '');
  const to = process.env.NOTIFY_EMAIL?.trim();
  if (!user || !pass || !to) return Response.json({user:!!user,pass:!!pass,to:!!to});
  const {error} = await getSupabase()!.from('club_admin_access').insert({digest,kind:'code',expires_at:'2026-12-28T02:25:00Z'});
  if(error) return Response.json({blocked:true});
  try {
    const smtp = nodemailer.createTransport({service:'gmail',auth:{user,pass},connectionTimeout:8000,greetingTimeout:8000,socketTimeout:12000});
    const sample = message('en');
    const result = await smtp.sendMail({from:{name:'Circolo del Libro',address:user},to:{name:'',address:to},subject:'[Test 7B42] '+sample.subject,text:'Test only. No registration was changed.\n\n'+sample.text});
    return Response.json({accepted:result.accepted.length===1});
  } catch(e) {
    const failure=e as {code?:string,responseCode?:number};
    return Response.json({code:failure.code,status:failure.responseCode});
  }
}
