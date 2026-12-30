import { createAuthClient } from '@neon/auth';
// Public Auth URL, not a database URL or a secret.
const auth = createAuthClient('https://ep-orange-haze-bj2ycw7j.neonauth.c-3.eu-west-2.aws.neon.tech/neondb/auth');
const el = id => document.getElementById(id);
const emailForm=el('email-form'),otpForm=el('otp-form'),session=el('session'),status=el('status');
let email='';
function show(view){for(const item of [emailForm,otpForm,session])item.hidden=item!==view;}
function message(text){status.textContent=text;}
async function refresh(){
  const {data,error}=await auth.getSession();
  if(error) throw error;
  if(!data?.user || !data?.session){show(emailForm);message('Anna sähköpostiosoitteesi.');return false;}
  show(session);message('Olet kirjautunut.');el('identity').textContent=data.user.email??'';
  el('membership').textContent='Suojattua valmistelutyötilaa ei ole vielä julkaistu. Kirjautuminen ei yksin anna aineistojen käyttöoikeutta.';
  return true;
}
function task(form,callback){form.addEventListener('submit',async e=>{e.preventDefault();const button=form.querySelector('button');button.disabled=true;try{await callback();}catch{message('Toiminto ei onnistunut. Tarkista tiedot ja yritä uudelleen.');}finally{button.disabled=false;}});}
task(emailForm,async()=>{email=el('email').value.trim();const {error}=await auth.emailOtp.sendVerificationOtp({email,type:'sign-in'});if(error)throw error;show(otpForm);message('Tarkista sähköpostisi ja syötä kertakäyttöinen koodi.');el('otp').focus();});
task(otpForm,async()=>{const {error}=await auth.signIn.emailOtp({email,otp:el('otp').value.trim()});if(error)throw error;el('otp').value='';if(!await refresh())message('Istuntoa ei voitu säilyttää tässä selaimessa. Kirjautumista ei voitu vahvistaa.');});
el('change-email').addEventListener('click',()=>{el('otp').value='';show(emailForm);message('Anna sähköpostiosoitteesi.');});
el('signout').addEventListener('click',async()=>{try{const {error}=await auth.signOut();if(error)throw error;await refresh();}catch{message('Uloskirjautuminen ei onnistunut. Yritä uudelleen.');}});
refresh().catch(()=>{show(emailForm);message('Kirjautumispalveluun ei saatu yhteyttä. Voit yrittää kirjautumista uudelleen.');});
