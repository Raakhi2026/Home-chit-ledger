(function(){
'use strict';
const APP_URL='https://raakhi2026.github.io/Home-chit-ledger/';
function ready(fn){if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',fn);else fn()}
function closeModal(){document.getElementById('modal')?.close()}
function showError(e){alert(e?.message||String(e))}
async function claimInvites(){if(!window.sb||!window.cloudUser)return 0;const {data,error}=await window.sb.rpc('claim_my_invitations');if(error)throw error;return data||0}
async function sendMagic(email){
 email=String(email||'').trim().toLowerCase();
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))throw new Error('Enter a valid email address.');
 const {error}=await window.sb.auth.signInWithOtp({email,options:{shouldCreateUser:true,emailRedirectTo:APP_URL}});
 if(error)throw error;
 alert('Secure login link sent. Open the email on this phone and tap the link.');
}
window.inviteCollaborator=async function(){
 try{
  const email=prompt('Email address to invite'); if(!email)return;
  const choice=prompt('Role: 1 Administrator, 2 Collaborator, 3 Viewer','1');
  const role=choice==='2'?'collaborator':choice==='3'?'viewer':'administrator';
  const {data,error}=await window.sb.rpc('create_ledger_invitation',{target_ledger:S.data.settings.supabaseLedgerId,target_email:email.trim(),target_role:role});
  if(error)throw error;
  const link=APP_URL+'?invite='+encodeURIComponent(data.invitation_id);
  const text=`You are invited to Home Chit Ledger as ${role}. Open ${link}, enter ${email.trim()}, and request a secure login link.`;
  if(navigator.share)await navigator.share({title:'Home Chit Ledger invitation',text});
  else {await navigator.clipboard.writeText(text);alert('Invitation created and copied. Share it through WhatsApp or email.');}
 }catch(e){showError(e)}
};
window.authDialog=function(){
 const signed=!!window.cloudUser, role=S.data.settings.supabaseRole||'';
 const body=document.getElementById('modalBody');
 body.innerHTML=signed?`<div class="row between"><div><span class="step-pill">CLOUD SYNC</span><h2>Account & sharing</h2></div><button data-close class="icon-btn">×</button></div><div class="card"><b>${esc(cloudUser.email)}</b><p class="muted">${cloudStatusLabel()} · ${esc(role||'No shared ledger')}</p></div>${S.data.settings.supabaseLedgerId?`<div class="row wrap"><button id="syncNow" class="primary">Sync now</button><button id="pullNow">Refresh</button>${['owner','administrator'].includes(role)?'<button id="inviteUser">Invite person</button>':''}<button id="signOut">Sign out</button></div>`:'<button id="createShared" class="primary wide">Create shared ledger & upload local data</button>'}`:`<div class="row between"><div><span class="step-pill">PASSWORDLESS LOGIN</span><h2>Sign in securely</h2></div><button data-close class="icon-btn">×</button></div><p class="muted">No password required. Enter the invited email address and open the link sent to that inbox.</p><form id="magicForm"><label>Email</label><input name="email" type="email" autocomplete="email" required><button class="primary wide">Send secure login link</button></form>`;
 document.getElementById('modal').showModal();
 document.querySelectorAll('[data-close]').forEach(b=>b.onclick=closeModal);
 document.getElementById('magicForm')?.addEventListener('submit',async e=>{e.preventDefault();try{await sendMagic(new FormData(e.target).get('email'))}catch(x){showError(x)}});
 document.getElementById('createShared')?.addEventListener('click',()=>createSharedLedger().catch(showError));
 document.getElementById('syncNow')?.addEventListener('click',()=>pushCloud(true).then(()=>alert('Sync completed.')).catch(showError));
 document.getElementById('pullNow')?.addEventListener('click',()=>pullCloud().then(()=>alert('Cloud data refreshed.')).catch(showError));
 document.getElementById('inviteUser')?.addEventListener('click',window.inviteCollaborator);
 document.getElementById('signOut')?.addEventListener('click',()=>window.sb.auth.signOut());
};
ready(()=>{
 const wait=setInterval(()=>{
  if(!window.sb)return;
  clearInterval(wait);
  const original=window.cloudStart;
  window.cloudStart=async function(){try{await claimInvites()}catch(e){console.warn('Invitation claim',e)}return original.apply(this,arguments)};
  window.sb.auth.getSession().then(async({data})=>{if(data.session){try{const n=await claimInvites();if(n>0){S.data.settings.supabaseLedgerId='';localStorage.setItem(DBKEY,JSON.stringify(S.data));await window.cloudStart();alert('Invitation accepted. Shared ledger is ready.')}}catch(e){console.warn(e)}}});
 },200);
});
})();
