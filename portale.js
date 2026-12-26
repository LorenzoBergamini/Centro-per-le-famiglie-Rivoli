"use strict";
const $ = id => document.getElementById(id);
const icona = id => '<svg class="icon" aria-hidden="true"><use href="#'+id+'"/></svg>';
const giorno = (d=new Date()) => new Intl.DateTimeFormat("sv-SE",{
  timeZone:"Europe/Rome",year:"numeric",month:"2-digit",day:"2-digit"
}).format(d);
const data = (iso,breve=false) => new Date(iso+"T12:00:00Z").toLocaleDateString("it-IT",{
  day:"numeric",month:breve?"short":"long",year:"numeric",timeZone:"UTC"
});
function scadenza(s) {
  const fine=s.date.at(-1);
  if (!fine) return null;
  const d=new Date(fine+"T12:00:00Z");
  d.setUTCDate(d.getUTCDate()-1);
  return d.toISOString().slice(0,10);
}
// Per ripristinare le scadenze del calendario, impostare simulazione a false.
const simulazione=true;
const aperteDemo=new Set(["consulenza","cammino","studio","curiosi","creativita","pet","soccorso","danza","mind","giochiamo","massaggio"]);
const statiDemo=new Map(programma.flatMap(a=>a.sedi.map(s=>[s,aperteDemo.has(a.id)?"aperto":"chiuso"])));
// La chiusura scatta a mezzanotte italiana del giorno dell'ultimo incontro.
function statoCalendario(s,oggi=giorno()) {
  const limite=scadenza(s);
  return limite===null ? "incerto" : oggi<=limite ? "aperto" : "chiuso";
}
function stato(s,oggi=giorno()) {
  return simulazione ? statiDemo.get(s) : statoCalendario(s,oggi);
}
function riepilogo(sedi,oggi=giorno()) {
  const stati=sedi.map(s=>stato(s,oggi));
  return stati.includes("aperto")?"aperto":stati.includes("incerto")?"incerto":"chiuso";
}
const statoBreve={aperto:"Iscrizioni aperte",incerto:"Date da verificare",chiuso:"Iscrizioni chiuse"};
function leggibile(str) {
  return str.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g," ").trim();
}
function illustrazione(a) {
  return '<div class="art '+a.tema+'"><svg viewBox="0 0 200 130" aria-hidden="true"><use href="disegni.svg#'+a.tema+'"/></svg></div>';
}
const modal=$("modal"),inside=$("inside"),town=$("town"),query=$("q");
let filtro="Tutte", corrente=null, ultimoGiorno=giorno();
const comuni = [...new Set(programma.flatMap(a=>a.sedi.map(s=>s.comune)))].sort();
for(const comune of comuni) town.add(new Option(comune,comune));
const filtri=["Tutte","Iscrizioni aperte","Iscrizioni chiuse","Bambini","Ragazzi","Genitori","Adulti"];
$("filters").innerHTML=filtri.map(f=>'<button type="button" aria-label="'+f+'" aria-pressed="'+(f===filtro)+'">'+f.replace("Iscrizioni ",'<span>Iscrizioni </span>')+'</button>').join("");
$("filters").onclick=e=>{
  const b=e.target.closest("button");
  if(!b)return;
  filtro=b.textContent;
  mostra();
};
function mostra() {
  const parole=leggibile(query.value).split(" ");
  const risultati=[];
  for(const a of programma) {
    const sedi=a.sedi.filter(s=>!town.value||s.comune===town.value);
    if(!sedi.length)continue;
    const esito=riepilogo(sedi);
    if(filtro!=="Tutte" && filtro!==statoBreve[esito] && filtro!==a.gruppo)continue;
    const testo=leggibile([a.titolo,a.eta,a.intro,a.testo,a.gruppo,...sedi.flatMap(s=>[s.comune,s.luogo,s.nota])].join(" "));
    if(!parole.every(p=>testo.includes(p)))continue;
    risultati.push({a,sedi,esito});
  }
  const ordine={aperto:0,incerto:1,chiuso:2};
  risultati.sort((x,y)=>ordine[x.esito]-ordine[y.esito]);
  for(const b of $("filters").children)b.setAttribute("aria-pressed",b.textContent===filtro);
  $("count").textContent=risultati.length+" attività";
  $("none").hidden=!!risultati.length;
  $("cards").innerHTML=risultati.map(({a,sedi,esito})=>{
    const date=sedi.flatMap(s=>s.date).sort();
    const quando=date.length ? (date.length>1?"Ultimo incontro · ":"")+data(date.at(-1),true)
      :a.id==="studio"?"Incontri mensili":"Ogni settimana";
    return `<button type="button" class="card" data-id="${a.id}" aria-haspopup="dialog">
      ${illustrazione(a)}
      <span class="body">
        <span class="pair"><span class="age">${a.eta}</span><span class="status ${esito}">${statoBreve[esito]}</span></span>
        <span class="title">${a.titolo}</span>
        <span class="introtext">${a.intro}</span>
        <span class="facts"><span>${icona("pin")}${sedi.map(s=>s.comune).join(" · ")}</span>
        <span>${icona("date")}${quando}</span></span>
        <span class="open">Scopri l’attività ${icona("next")}</span>
      </span></button>`;
  }).join("");
}
query.oninput=town.onchange=mostra;
$("reset").onclick=()=>{query.value=town.value="";filtro="Tutte";mostra();query.focus()};
$("cards").onclick=e=>{
  const card=e.target.closest("[data-id]");
  if(card) dettaglio(programma.find(a=>a.id===card.dataset.id));
};
function pannello(titolo,html,azioni="",art="") {
  inside.innerHTML=`<div class="topbar"><button class="x" aria-label="Chiudi">${icona("close")}</button></div>
    ${art}<div class="content"><h2 tabindex="-1" id="modalTitle">${titolo}</h2>${html}</div>
    ${azioni?'<div class="actions">'+azioni+"</div>":""}`;
  inside.querySelector(".x").onclick=()=>modal.close();
  if(!modal.open)modal.showModal();
  modal.scrollTop=0;
  $("modalTitle").focus({preventScroll:true});
}
modal.onclose=()=>{inside.replaceChildren();corrente=null};
modal.onclick=e=>{
  if(e.target!==modal)return;
  const r=modal.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close();
};
const demo="Questa è una simulazione. Usa soltanto dati inventati. Il modulo non invia né salva i dati e non riserva posti.";
$("infoBtn").onclick=()=>{
  pannello("Come funziona",`<p class="notice">${demo} I posti disponibili e le liste d’attesa non sono gestiti.</p>
    <h3>Scegli un’attività</h3><p>Puoi cercare per parola, comune o destinatari. Le età si riferiscono ai bambini o ai ragazzi anche per le attività dedicate ai genitori.</p>
    <h3>Calendario e iscrizioni</h3><p>Le date sono quelle della guida del Centro. Per la prova, 11 attività hanno le iscrizioni aperte e 11 chiuse, indipendentemente dal calendario.</p>
    <p>Per le iscrizioni reali è previsto l’accesso anche a percorso iniziato, fino al giorno prima dell’ultimo incontro nella sede scelta.</p>
    <h3>Contatti del Centro</h3><p>011 9501470<br>centrofamiglie@ovestsolidale.to.it</p>`);
};
function termine(s) {
  if(simulazione)return statoBreve[stato(s)]+" · Demo";
  const limite=scadenza(s);
  if(!limite)return "Data finale non indicata. Verifica con il Centro.";
  const articolo=/^(1|8|11) /.test(data(limite))?"l’":"il ";
  return (stato(s)==="chiuso"?"Iscrizioni chiuse ":"Iscriviti entro ")+articolo+data(limite);
}
function calendario(s) {
  const giorni=s.date.map(d=>'<li><time datetime="'+d+'">'+data(d,true)+'</time></li>').join("");
  return `<section class="venue"><h4>${s.comune}</h4>
    <div class="line">${icona("pin")}<span>${s.luogo}</span></div>
    <div class="line">${icona("date")}${s.ora}</div>
    ${giorni?'<ul class="dates">'+giorni+'</ul>':""}
    ${s.nota?"<p>"+s.nota+"</p>":""}
    <b class="${stato(s)}">${termine(s)}</b></section>`;
}
function preferite(a) {
  return [...a.sedi].sort((x,y)=>Number(y.comune===town.value)-Number(x.comune===town.value));
}
function dettaglio(a) {
  corrente={a,view:"scheda"};
  const sedi=preferite(a);
  const statoAttuale=riepilogo(sedi);
  const azioni=statoAttuale==="chiuso"?'<b>Iscrizioni chiuse · Demo</b>':
    '<span>'+(statoAttuale==="aperto"?"Partecipazione gratuita":"Solo prova · Date da verificare")+'</span><button class="primary" id="go">Iscriviti '+icona("next")+'</button>';
  pannello(a.titolo,`<b class="target">${a.eta} · Attività gratuita</b><p>${a.testo}</p>
    <h3>${sedi.length>1?"Sedi e calendario":"Sede e calendario"}</h3>
    ${sedi.map(calendario).join("")}`,azioni,illustrazione(a));
  if($("go"))$("go").onclick=()=>modulo(a);
}
// L'area di residenza è indipendente dalle sedi dell'attività scelta.
const territori=new Set(["rivoli","grugliasco","collegno","rosta","villarbasse"]);
const ammesso=valore=>territori.has(valore.trim().toLocaleLowerCase("it-IT"));
const avviso=$("territorio");
function verificaComune(input) {
  const comune=input.value.trim();
  if(!comune || ammesso(comune))return true;
  input.setAttribute("aria-invalid","true");
  if(!avviso.open && modal.open)avviso.showModal();
  return false;
}
$("chiudiAvviso").onclick=$("correggi").onclick=()=>avviso.close();
avviso.onclose=()=>{
  const input=$("residenza");
  if(input && modal.open && location.hash!=="#centro-locale"){
    input.focus();
    input.select();
  }
};
const titoloPagina=document.title;
function paginaCentro() {
  const locale=location.hash==="#centro-locale";
  const input=$("residenza");
  if(locale && avviso.open && input) {
    // Solo testo locale. Nessun campo del modulo finisce nell'URL o nello storage.
    $("nomeTerritorio").textContent="di "+input.value.trim();
  } else {
    $("nomeTerritorio").textContent="del tuo territorio";
  }
  if(avviso.open)avviso.close();
  if(modal.open)modal.close();
  $("catalogo").hidden=locale;
  $("centroLocale").hidden=!locale;
  document.title=locale?"Centro per le Famiglie del tuo territorio | Demo":titoloPagina;
  if(locale)$("centroTitolo").focus({preventScroll:true});
  window.scrollTo(0,0);
}
window.addEventListener("hashchange",paginaCentro);
if(window.location?.hash==="#centro-locale")paginaCentro();

function modulo(a) {
  const sedi=preferite(a);
  if(riepilogo(sedi)==="chiuso")return dettaglio(a);
  corrente={a,view:"modulo"};
  const preferita=town.value&&sedi[0].comune===town.value&&stato(sedi[0])!=="chiuso";
  const opzioni=sedi.map((s,i)=>`<option value="${i}" ${stato(s)==="chiuso"?"disabled":""} ${!i&&(preferita||sedi.length===1)?"selected":""}>${s.comune}${stato(s)==="chiuso"?" · Iscrizioni chiuse":""}</option>`).join("");
  pannello("Iscriviti",`<h3>${a.titolo}</h3><p class="notice">${demo} Posti e liste d’attesa non sono simulati.</p>
    <form id="signup" autocomplete="off">
      <label>Sede dell’attività<select required id="place">${sedi.length>1?'<option value="">Scegli il comune</option>':""}${opzioni}</select></label>
      <p id="venueInfo" aria-live="polite"></p>
      <div class="split"><label>Nome<input required maxlength="60" pattern=".*\\S.*" placeholder="Anna"></label>
      <label>Cognome<input required maxlength="60" pattern=".*\\S.*" placeholder="Esempio"></label></div>
      <label>Email di prova<input type="email" required maxlength="100" placeholder="anna@example.org" spellcheck="false"></label>
      <label>Telefono di prova<input type="tel" required pattern=".*[0-9].*" title="Inserisci un numero di telefono" maxlength="24" placeholder="000 000 0000"></label>
      <label>Comune di residenza<input id="residenza" required maxlength="80" pattern=".*\\S.*" placeholder="Nome del comune"></label>
      <div class="agree">
        <input type="checkbox" id="privacy" required aria-labelledby="privacyText">
        <span id="privacyText"><label for="privacy">Ho preso visione dell’</label><a class="pdf" href="informativa-privacy-demo.pdf" download>informativa sulla privacy (PDF)</a>.</span>
      </div>
    </form>`,'<button id="back" class="plain">Indietro</button><button type="submit" form="signup" class="primary">Simula iscrizione</button>');
  $("back").onclick=()=>dettaglio(a);
  const field=$("place");
  const aggiorna=()=>{
    const s=sedi[field.value];
    $("venueInfo").textContent=s?s.luogo+" · "+s.ora+". "+termine(s):"";
  };
  field.onchange=aggiorna;
  aggiorna();
  const residenza=$("residenza");
  residenza.oninput=()=>residenza.removeAttribute("aria-invalid");
  residenza.onchange=()=>verificaComune(residenza);
  residenza.onkeydown=e=>{
    if(e.key==="Enter"&&!e.isComposing&&!verificaComune(residenza))e.preventDefault();
  };
  $("signup").onsubmit=e=>{
    e.preventDefault();
    if(!verificaComune(residenza)||!residenza.value.trim())return;
    const s=sedi[field.value];
    if(!s||stato(s)==="chiuso")return dettaglio(a);
    e.target.reset();
    corrente=null;
    pannello("Simulazione completata",`<h3>${a.titolo} · ${s.comune}</h3><p>Non è stata effettuata alcuna iscrizione. Nessun dato del modulo è stato inviato o salvato.</p>`,
    '<button class="primary" id="done">Torna alle attività</button>');
    $("done").onclick=()=>modal.close();
  };
}
function aggiornaGiorno() {
  if(simulazione||giorno()===ultimoGiorno)return;
  ultimoGiorno=giorno();
  mostra();
  if(corrente&&modal.open)dettaglio(corrente.a);
}
document.addEventListener("visibilitychange",aggiornaGiorno);
window.addEventListener("pageshow",aggiornaGiorno);
window.addEventListener("pagehide",()=>{if(modal.open)modal.close();inside.replaceChildren()});
setInterval(aggiornaGiorno,30000);
mostra();
