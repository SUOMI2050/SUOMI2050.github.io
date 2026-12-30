import { createAuthClient } from '@neon/auth';
import { bindAuthNav } from './nav.mjs';
// Public Auth URL, not a database URL or a secret.
const auth = createAuthClient('https://ep-patient-dew-bhr5oj3y.neonauth.c-10.eu-central-1.aws.neon.tech/neondb/auth');
const nav = document.getElementById('auth-nav');
if(nav) bindAuthNav(nav,auth);
if(document.getElementById('email-form')){
const el = id => document.getElementById(id);
const emailForm=el('email-form'),otpForm=el('otp-form'),session=el('session'),status=el('status');
let email='';
function show(view){for(const item of [emailForm,otpForm,session])item.hidden=item!==view;}
function message(text){status.textContent=text;}
function describeError(error, stage){
  const code=String(error?.code??'').toUpperCase(), detail=String(error?.message??'').toLowerCase();
  const http=Number(error?.status??error?.statusCode??0);
  if(http===429||code.includes('RATE_LIMIT')||detail.includes('too many requests'))return 'Liian monta kirjautumisyritystä. Odota muutama minuutti ja yritä uudelleen.';
  if(code==='INVALID_ORIGIN'||detail.includes('invalid origin')||detail.includes('missing or null origin'))return 'Neon ei hyväksy sivuston verkko-osoitetta. Ylläpitäjän tulee tarkistaa Authin luotetut verkkotunnukset.';
  if(code.includes('OTP')||detail.includes('invalid otp')||detail.includes('expired')) return 'Kirjautumiskoodi on virheellinen tai vanhentunut. Pyydä tarvittaessa uusi koodi.';
  if(error instanceof TypeError||detail.includes('failed to fetch')||detail.includes('load failed')||detail.includes('network'))return 'Kirjautumispalveluun ei saatu yhteyttä. Tarkista verkkoyhteys ja selaimen asetukset.';
  if(stage==='send')return 'Kirjautumiskoodia ei voitu lähettää. Tarkista sähköpostiosoite ja yritä myöhemmin uudelleen.';
  return 'Kirjautumista ei voitu vahvistaa. Tarkista sähköposti ja koodi.';
}
async function refresh(){
  const {data,error}=await auth.getSession();
  if(error) throw error;
  if(!data?.user || !data?.session){show(emailForm);message('Anna sähköpostiosoitteesi.');return false;}
  show(session);message('Olet kirjautunut.');el('identity').textContent=data.user.email??'';
  el('membership').textContent='Suojattua valmistelutyötilaa ei ole vielä julkaistu. Kirjautuminen ei yksin anna aineistojen käyttöoikeutta.';
  return true;
}
function task(form,callback){form.addEventListener('submit',async e=>{e.preventDefault();const button=form.querySelector('button');button.disabled=true;try{await callback();}catch(error){message(describeError(error,form===emailForm?'send':'verify'));}finally{button.disabled=false;}});}
task(emailForm,async()=>{email=el('email').value.trim();const {error}=await auth.emailOtp.sendVerificationOtp({email,type:'sign-in'});if(error)throw error;show(otpForm);message('Tarkista sähköpostisi ja syötä kertakäyttöinen koodi.');el('otp').focus();});
task(otpForm,async()=>{const {error}=await auth.signIn.emailOtp({email,otp:el('otp').value.trim()});if(error)throw error;el('otp').value='';if(!await refresh())message('Istuntoa ei voitu säilyttää tässä selaimessa. Kirjautumista ei voitu vahvistaa.');});
el('change-email').addEventListener('click',()=>{el('otp').value='';show(emailForm);message('Anna sähköpostiosoitteesi.');});
el('signout').addEventListener('click',async()=>{try{const {error}=await auth.signOut();if(error)throw error;await refresh();}catch{message('Uloskirjautuminen ei onnistunut. Yritä uudelleen.');}});
refresh().catch(()=>{show(emailForm);message('Kirjautumispalveluun ei saatu yhteyttä. Voit yrittää kirjautumista uudelleen.');});
}
