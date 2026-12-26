"use strict";
(() => {
  const chiave="rivoli-tema";
  const sistema=window.matchMedia("(prefers-color-scheme: dark)");
  let scelta;
  try { scelta=localStorage.getItem(chiave); } catch {}
  function aggiorna() {
    const scuro=scelta==="scuro" || (scelta!=="chiaro" && sistema.matches);
    document.documentElement.dataset.tema=scuro?"scuro":"chiaro";
    document.querySelector('meta[name="theme-color"]').content=scuro?"#111d29":"#fffdf8";
    const b=document.getElementById("theme");
    if(b) {
      b.setAttribute("aria-checked",String(scuro));
      b.title=scuro?"Attiva modalità chiara":"Attiva modalità scura";
    }
  }
  aggiorna();
  sistema.addEventListener("change",aggiorna);
  document.addEventListener("DOMContentLoaded",()=>{
    aggiorna();
    document.getElementById("theme").onclick=()=>{
      scelta=document.documentElement.dataset.tema==="scuro"?"chiaro":"scuro";
      try { localStorage.setItem(chiave,scelta); } catch {}
      aggiorna();
    };
  });
})();
