// Anmeldung und gemeinsame Datenbank über Firebase. Stellt app.js dieselbe Schnittstelle bereit wie die Testversion.
import {initializeApp} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js';
import {initializeAuth,indexedDBLocalPersistence,browserLocalPersistence,onAuthStateChanged,createUserWithEmailAndPassword,signInWithEmailAndPassword,sendPasswordResetEmail,signOut,deleteUser,reauthenticateWithCredential,EmailAuthProvider} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js';
import {initializeFirestore,persistentLocalCache,persistentMultipleTabManager,collection,doc,getDoc,setDoc,deleteDoc,onSnapshot,terminate,clearIndexedDbPersistence} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
import {firebaseConfig} from './firebase-config.js';

const app=initializeApp(firebaseConfig),auth=initializeAuth(app,{persistence:[indexedDBLocalPersistence,browserLocalPersistence]}); // bleibt auf dem Gerät angemeldet, bis man sich abmeldet
auth.languageCode='de';
const db=initializeFirestore(app,{localCache:persistentLocalCache({tabManager:persistentMultipleTabManager()})});
const $=s=>document.querySelector(s),box=$('#app');
const keep={get(){try{return localStorage.getItem('crew.code')}catch{return null}},set(v){try{v?localStorage.setItem('crew.code',v):localStorage.removeItem('crew.code')}catch{}}};

// Wer auf diesem Gerät schon einmal drin war, muss beim Öffnen nicht auf die Prüfung warten
const known={get(u){try{const [id,c]=(localStorage.getItem('crew.known')||'').split('|');return id===u?c:null}catch{return null}},set(u,c){try{u?localStorage.setItem('crew.known',u+'|'+c):localStorage.removeItem('crew.known')}catch{}}};

// Einladungslink: …/#einladung-CODE
const m=location.hash.match(/^#einladung-([\w]+)$/);
if(m){keep.set(m[1]);history.replaceState(null,'',location.pathname)}

const TEXT={'auth/email-already-in-use':'Mit dieser E-Mail gibt es schon ein Konto. Melde dich an.','auth/invalid-email':'Die E-Mail-Adresse stimmt nicht.','auth/weak-password':'Nimm ein Passwort mit mindestens 8 Zeichen.','auth/password-does-not-meet-requirements':'Nimm ein Passwort mit mindestens 8 Zeichen.','auth/invalid-credential':'E-Mail oder Passwort stimmt nicht.','auth/wrong-password':'E-Mail oder Passwort stimmt nicht.','auth/user-not-found':'E-Mail oder Passwort stimmt nicht.','auth/too-many-requests':'Zu viele Versuche. Warte ein paar Minuten.','auth/network-request-failed':'Keine Verbindung. Prüf dein Internet.'};
const say=e=>typeof e==='string'?e:TEXT[e?.code]||'Das hat nicht geklappt. Bitte noch einmal versuchen.';
let code=null,started=false,working=false;

function screen(mode,msg=''){
  const join=mode==='join';
  box.innerHTML=`<form id="auth" novalidate><section class="intro"><div class="row">${[0,1,2,3,4,5,6].map(i=>face(i,40)).join('')}</div><h1>${join?'Du bist eingeladen':'Willkommen zurück'}</h1></section><div class="pad">
  <p>${join?'Leg dir ein Konto an, dann bist du in der Gruppe. Das machst du nur einmal, danach bleibst du angemeldet.':'Melde dich an. Danach bleibst du auf diesem Gerät angemeldet.'}</p>
  <label class="field">E-Mail<input id="a-mail" name="email" type="email" autocomplete="username" inputmode="email"></label>
  <label class="field">Passwort<input id="a-pass" name="password" type="password" autocomplete="${join?'new-password':'current-password'}" ${join?'placeholder="Mindestens 8 Zeichen"':''}></label>
  <p class="err" role="alert"></p><button class="btn">${join?'Konto anlegen':'Anmelden'}</button>
  ${join?'<button type="button" class="link" id="a-login">Ich habe schon ein Konto</button>':`<button type="button" class="link" id="a-reset">Passwort vergessen</button>${keep.get()?'<button type="button" class="link" id="a-join">Neues Konto anlegen</button>':'<p class="sub">Noch kein Konto? Lass dir den Einladungslink von jemandem aus der Gruppe schicken.</p>'}`}</div></form>`;
  const err=$('#auth .err');err.textContent=msg;
  $('#auth').addEventListener('submit',async e=>{e.preventDefault();const f=Object.fromEntries(new FormData(e.target)),b=$('#auth .btn'),mail=f.email.trim();err.textContent='';
    if(!mail||!f.password)return err.textContent='Gib E-Mail und Passwort ein.';if(join&&f.password.length<8)return err.textContent=TEXT['auth/weak-password'];
    b.disabled=true;try{await(join?createUserWithEmailAndPassword:signInWithEmailAndPassword)(auth,mail,f.password)}catch(x){console.error(x.code||x);err.textContent=say(x);b.disabled=false}});
  $('#a-login')?.addEventListener('click',()=>screen('login'));$('#a-join')?.addEventListener('click',()=>screen('join'));
  $('#a-reset')?.addEventListener('click',async()=>{const v=$('#a-mail').value.trim();if(!v)return err.textContent='Trag oben zuerst deine E-Mail ein.';try{await sendPasswordResetEmail(auth,v);err.textContent='Falls es ein Konto gibt, kommt gleich eine E-Mail. Schau auch im Spam nach.'}catch(x){err.textContent=say(x)}});
}
// Zugang hat nur, wer mit gültigem Einladungscode beigetreten ist. Geprüft wird das auf dem Server.
async function access(u){
  const k=known.get(u.uid);
  if(k){code=k;keep.set(null);getDoc(doc(db,'access',u.uid)).then(s=>{if(!s.exists()&&!s.metadata.fromCache&&!working){known.set(null);location.reload()}}).catch(()=>{});return true}
  const ref=doc(db,'access',u.uid),s=await getDoc(ref);
  if(s.exists()){code=s.data().code;known.set(u.uid,code);keep.set(null);return true}
  const c=keep.get();if(!c)return false;
  await setDoc(ref,{code:c,at:Date.now()});code=c;known.set(u.uid,c);keep.set(null);return true;
}
function start(u){
  if(started)return;started=true;
  const wrap={
    collection:c=>({onSnapshot:(f,e)=>onSnapshot(collection(db,c),{includeMetadataChanges:true},f,e)}),
    // nicht auf den Server warten: ohne Netz merkt sich Firestore die Änderung und schickt sie später
    doc:p=>({set:async d=>{setDoc(doc(db,p),d).catch(fail)},delete:async()=>{deleteDoc(doc(db,p)).catch(fail)}})
  };
  const fail=e=>{console.error(e.code||e);CREW.onError?.(e)};
  const CREW=window.CREW={
    inviteLink:()=>location.origin+location.pathname+'#einladung-'+code,
    async signOut(){known.set(null);await signOut(auth);try{await terminate(db);await clearIndexedDbPersistence(db)}catch{}location.replace(location.pathname)},
    async deleteAccount(pw,wipe){try{await reauthenticateWithCredential(auth.currentUser,EmailAuthProvider.credential(auth.currentUser.email,pw))}catch(x){throw say(x)}
      working=true;known.set(null);wipe();await new Promise(r=>setTimeout(r,1500));await deleteDoc(doc(db,'access',auth.currentUser.uid));await deleteUser(auth.currentUser);keep.set(null);location.replace(location.pathname)},
    readReceipt,findPlace
  };
  window.claude={use:async n=>n==='db'?wrap:n==='user'?{id:async()=>u.uid}:null};
  const s=document.createElement('script');s.src='app.js';document.body.append(s);
}
onAuthStateChanged(auth,async u=>{
  if(working||started&&u)return;
  if(!u){if(started)return location.reload();return screen(keep.get()?'join':'login')}
  box.innerHTML='<p class="wait">Therapie wird geladen</p>';
  try{if(await access(u))return start(u);await signOut(auth);screen('login','Du bist noch nicht in der Gruppe. Öffne zuerst den Einladungslink.')}
  catch(e){console.error(e.code||e);if(e.code==='permission-denied'){keep.set(null);await signOut(auth);screen('login','Der Einladungslink gilt nicht mehr. Lass dir einen neuen schicken.')}
    else box.innerHTML='<div class="pad"><p class="wait">Keine Verbindung. Prüf dein Internet und lade die Seite neu.</p></div>'}
});

/* Kassenzettel: Texterkennung direkt auf dem Handy, das Foto wird nirgends hochgeladen */
const price=/(\d{1,4})\s?[.,]\s?(\d{2})(?!\d)/g,amounts=l=>[...l.matchAll(price)].map(x=>Number(x[1]+'.'+x[2]));
export function parseReceipt(text){
  const L=text.split('\n').map(x=>x.trim()).filter(Boolean),bad=/zwischen|mwst|ust|netto|steuer|r[üu]ckgeld|gegeben|rabatt|punkte/i;
  let at=-1,sum=null;for(const re of [/zu zahlen/i,/su[mn]{1,3}e/i,/gesamt|total/i,/betrag|eur/i]){at=L.findIndex(l=>re.test(l)&&!bad.test(l)&&amounts(l).length);if(at>=0){sum=amounts(L[at]).at(-1);break}}
  const pos=(at<0?L:L.slice(0,at)).map(l=>{const a=amounts(l);if(!a.length||bad.test(l))return null;const n=l.slice(0,l.search(price)).replace(/[^\p{L}\d %&.-]/gu,' ').replace(/\s+/g,' ').trim();return n.length>2&&/\p{L}{3}/u.test(n)?{name:n,preis:a.at(-1)}:null}).filter(Boolean);
  return {laden:(L.find(l=>/\p{L}{3}/u.test(l))||'').replace(/[^\p{L}\d &.-]/gu,'').trim().slice(0,40),summe:sum,positionen:pos};
}
async function readReceipt(blob){
  if(!window.Tesseract)await new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/tesseract.js@7.0.0/dist/tesseract.min.js';s.onload=ok;s.onerror=no;document.head.append(s)});
  const w=await Tesseract.createWorker('deu');try{return parseReceipt((await w.recognize(blob)).data.text)}finally{w.terminate()}
}
// Unbekannte Orte über OpenStreetMap suchen, nur der Ortsname wird übertragen
async function findPlace(p){const r=await fetch('https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=de&q='+encodeURIComponent(p)),j=await r.json();return j[0]?[Number(j[0].lat),Number(j[0].lon)]:null}
