/* Coinrizon demo accounts.
   Play money only: accounts live in this browser's localStorage. There is no backend,
   no email sending, no payment provider and no real money anywhere in this build. */
(function(){
'use strict';
var AKEY='cz_accounts_v1', SKEY='cz_session_v1';
var SEED={email:'admin@coinrizon.demo', name:'Demo Admin', role:'admin', pass:'admin123'};

/* demo-only password digest: keeps the raw password out of localStorage, nothing more */
function hash(p){
  var h=5381,i; p=String(p);
  for(i=0;i<p.length;i++){ h=((h<<5)+h)^p.charCodeAt(i); h=h>>>0; }
  return 'd'+h.toString(16)+'.'+p.length;
}
function readAll(){
  var d=null;
  try{ d=JSON.parse(localStorage.getItem(AKEY)); }catch(e){}
  if(!d||!d.users) d={users:{}};
  if(!d.users[SEED.email]){
    d.users[SEED.email]={email:SEED.email,name:SEED.name,role:'admin',pass:hash(SEED.pass),contact:'demo',created:0};
  }
  return d;
}
function writeAll(d){ try{ localStorage.setItem(AKEY, JSON.stringify(d)); }catch(e){} }

function setSession(email){ try{ localStorage.setItem(SKEY, JSON.stringify({email:email,at:Date.now()})); }catch(e){} }

function session(){
  var s=null; try{ s=JSON.parse(localStorage.getItem(SKEY)); }catch(e){}
  if(!s||!s.email) return null;
  var u=readAll().users[s.email];
  if(!u) return null;
  return {email:u.email,name:u.name,role:u.role};
}
function user(email){ return readAll().users[String(email||'').trim().toLowerCase()]||null; }
function users(){
  var all=readAll(), out=[];
  Object.keys(all.users).forEach(function(k){
    var u=all.users[k];
    out.push({email:u.email,name:u.name,role:u.role,created:u.created||0});
  });
  out.sort(function(a,b){ return a.created-b.created; });
  return out;
}
function register(o){
  o=o||{};
  var email=String(o.email||'').trim().toLowerCase();
  var pass=String(o.password||'');
  var tg=String(o.telegram||'').trim(), wa=String(o.whatsapp||'').trim();
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return {ok:false,error:'Enter a valid email address.'};
  if(pass.length<6) return {ok:false,error:'Use at least 6 characters for the password.'};
  if(!tg&&!wa) return {ok:false,error:'Add a Telegram or WhatsApp contact, one of the two.'};
  var all=readAll();
  if(all.users[email]) return {ok:false,error:'That email already has an account. Log in instead.'};
  var handle='@'+(tg||wa).replace(/^@/,'');
  all.users[email]={email:email,name:handle,role:'user',pass:hash(pass),contact:tg||wa,created:Date.now(),promo:String(o.promo||'').trim()};
  writeAll(all);
  setSession(email);
  return {ok:true,user:{email:email,name:handle,role:'user'}};
}
function login(email,pass){
  email=String(email||'').trim().toLowerCase();
  if(!email||!pass) return {ok:false,error:'Enter your email and password.'};
  var u=user(email);
  if(!u) return {ok:false,error:'No account with that email. Register first.'};
  if(u.pass!==hash(pass)) return {ok:false,error:'Wrong password for that email. Try again.'};
  setSession(email);
  return {ok:true,user:{email:u.email,name:u.name,role:u.role}};
}
function verify(email,pass){ var u=user(email); return !!(u&&u.pass===hash(pass)); }
function resetPassword(email,pass){
  var all=readAll(), e=String(email||'').trim().toLowerCase(), u=all.users[e];
  if(!u||String(pass||'').length<6) return false;
  u.pass=hash(pass); writeAll(all); return true;
}
function logout(){ try{ localStorage.removeItem(SKEY); }catch(e){} }

window.CZ={session:session,user:user,users:users,register:register,login:login,verify:verify,resetPassword:resetPassword,logout:logout,hash:hash};
})();
