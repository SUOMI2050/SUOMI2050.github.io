import nodemailer from 'nodemailer';
const labels={'sign-in':'Kirjautumiskoodisi','email-verification':'Sähköpostiosoitteen vahvistuskoodi','forget-password':'Salasanan palautuskoodi','change-email':'Uuden sähköpostiosoitteen vahvistuskoodi'};
export function renderMail({email,code,type,expires},from){
  const subject=labels[type];if(!subject||!/^\d{6}$/.test(code))throw Error('Invalid OTP');
  const expiry=new Intl.DateTimeFormat('fi-FI',{timeZone:'Europe/Helsinki',hour:'2-digit',minute:'2-digit'}).format(new Date(expires));
  return {from:{name:'SUOMI 2050',address:from},to:email,subject:`SUOMI 2050 – ${subject}`,text:`${subject}\n\n${code}\n\nSyötä koodi SUOMI 2050 -sivustolle ennen klo ${expiry} (Suomen aikaa). Älä jaa koodia muille.\n\nJos et pyytänyt koodia, voit jättää tämän viestin huomiotta.\n\nSUOMI 2050\nhttps://suomi2050.fi/`,html:`<!doctype html><html lang="fi"><body style="font:16px/1.6 Arial,sans-serif;color:#142e26"><h2>SUOMI 2050</h2><h1>${subject}</h1><p style="font-size:30px;font-weight:bold;letter-spacing:5px;background:#eef5f0;padding:16px">${code}</p><p>Syötä koodi SUOMI 2050 -sivustolle ennen klo ${expiry} (Suomen aikaa). Älä jaa koodia muille.</p><p>Jos et pyytänyt koodia, voit jättää tämän viestin huomiotta.</p><p>SUOMI 2050<br><a href="https://suomi2050.fi/">suomi2050.fi</a></p></body></html>`};
}
let transport;
function mailTransport(env){
  const port=Number(env.SMTP_PORT||465);
  if(![465,587].includes(port)||!env.SMTP_HOST||!env.SMTP_USER||!env.SMTP_PASSWORD||!env.SMTP_FROM)throw Error('SMTP not configured');
  transport??=nodemailer.createTransport({host:env.SMTP_HOST,port,secure:port===465,requireTLS:port===587,auth:{user:env.SMTP_USER,pass:env.SMTP_PASSWORD},connectionTimeout:3500,greetingTimeout:3500,socketTimeout:6000,tls:{minVersion:'TLSv1.2'},logger:false,debug:false});
  return transport;
}
async function sendMessage(message,env){
  const result=await mailTransport(env).sendMail(message);
  if(!result.accepted?.length||result.rejected?.length)throw Error('SMTP rejected recipient');
}
export async function sendOtp(event,env=process.env){return sendMessage(renderMail(event,env.SMTP_FROM),env);}
export async function sendTestMail(email,env=process.env){return sendMessage({from:{name:"SUOMI 2050",address:env.SMTP_FROM},to:email,subject:"SUOMI 2050 – Sähköpostin testiviesti",text:"Tämä on SUOMI 2050 -työtilan sähköpostiyhteyden testiviesti. Kirjautumiskoodien lähettäjää ei ole vielä muutettu."},env);}
export async function deliverOnce(sql,event,send=sendOtp){
  const claimed=await sql`INSERT INTO suomi2050_private.mail_deliveries(event_id,status) VALUES (${event.eventId}::uuid,'pending') ON CONFLICT(event_id) DO NOTHING RETURNING event_id`;
  if(!claimed.length){const [row]=await sql`SELECT status FROM suomi2050_private.mail_deliveries WHERE event_id=${event.eventId}::uuid`;return row?.status==='sent'?'duplicate':'pending';}
  try{await send(event);}catch{await sql`DELETE FROM suomi2050_private.mail_deliveries WHERE event_id=${event.eventId}::uuid AND status='pending'`;throw Error('Mail delivery failed');}
  await sql`UPDATE suomi2050_private.mail_deliveries SET status='sent',updated_at=now() WHERE event_id=${event.eventId}::uuid`;
  return 'sent';
}
