/* ============================================================
   MAPAS.JS — vários mapas no mesmo aparelho.

   Só cabia um: montar o mapa de um cliente apagava o seu, sem aviso, e
   o cliente ainda herdava os seus eventos marcados. Agora o mapa aberto
   continua nas mesmas chaves de sempre (nada muda para o resto do app)
   e os outros ficam guardados inteiros em `agx_mapas`, cada um com as
   suas revoluções, eventos, anotações e lugares de retorno.

   Trocar é: guardar o aberto na lista, trazer o escolhido para as chaves
   de sempre e reabrir a página. Se faltar memória no meio, volta tudo ao
   que era.
   ============================================================ */
const MP_CHAVE='agx_mapas';
/* o que pertence a UM mapa; o resto (pesos, termos, aparência) é do aparelho */
const mpDono=k=>/^(agx_natal|agx_rs|ag_events|ag_eval|agx_pvval|agx_sinB|agx_fuso|agx_sexo_nativo)$/.test(k)||/^agx_(rv_|revloc_|autorrelato)/.test(k);

function mpLista(){return guardaLer(MP_CHAVE,[],Array.isArray).filter(x=>x&&x.id&&x.dados&&typeof x.dados.agx_natal==='string');}
function mpChaves(){const o=[];for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(mpDono(k))o.push(k);}return o;}
function mpColher(){const d={};mpChaves().forEach(k=>{d[k]=localStorage.getItem(k);});return d;}
/* a mesma pessoa? nascimento no mesmo minuto e lugar a menos de uns 2 km */
function mpMesmo(a,b){
  if(!a||!b||!a.birth||!b.birth||a.birth.slice(0,16)!==b.birth.slice(0,16))return false;
  const p=a.place,q=b.place; return !p||!q||(Math.abs(p.lat-q.lat)<.02&&Math.abs(p.lon-q.lon)<.02);
}
function mpFicha(dados){
  const n=JSON.parse(dados.agx_natal);
  return {id:'m'+Date.now().toString(36)+Math.floor(Math.random()*1296).toString(36),nome:n.name||'Sem nome',birth:n.birth,place:n.place||null,dados};
}
/* troca o conjunto aberto por outro; se algo não couber, desfaz */
function mpEscreve(dados,lista){
  const antes=mpColher(), antesL=localStorage.getItem(MP_CHAVE);
  const por=(d,l)=>{ mpChaves().forEach(k=>localStorage.removeItem(k));
    localStorage.removeItem(MP_CHAVE);
    Object.entries(d).forEach(([k,v])=>localStorage.setItem(k,v));
    if(l)localStorage.setItem(MP_CHAVE,l); };
  try{ por(dados,lista.length?JSON.stringify(lista):null); return true; }
  catch(e){ try{por(antes,antesL);}catch(x){} guardaAviso('Não coube na memória do navegador. Nada foi trocado: baixe uma cópia e apague um mapa que não usa mais.'); return false; }
}
/* antes de um mapa NOVO entrar: o aberto vai para a lista, com tudo o que é dele */
function mpGuardarAberto(novo){
  if(!STATE.natal||!STATE.natal.text)return true;
  if(mpMesmo(STATE.natal,novo))return true;                  // é o mesmo, corrigido: segue aberto
  const L=mpLista(), d=mpColher();
  if(!d.agx_natal||d.agx_natal==='null')return true;
  L.push(mpFicha(d));
  if(!mpEscreve({},L))return false;
  EVENTS.length=0;                                          // os eventos marcados eram do outro
  mpLimparSessao();
  return true;
}
/* o que os módulos leram para a memória também era do outro mapa */
function mpLimparSessao(){
  try{ SINB=null; }catch(e){}
  try{ PV_VAL={}; }catch(e){}
  try{ Object.keys(EVAL).forEach(k=>delete EVAL[k]); }catch(e){}
  try{ PV_EVT_CACHE=null; rsAnoInvalidar(); }catch(e){}
}
function mpAbrir(id){
  if(!guardaPode())return;
  const L=mpLista(), i=L.findIndex(x=>x.id===id); if(i<0)return;
  const alvo=L.splice(i,1)[0], d=mpColher();
  if(d.agx_natal&&d.agx_natal!=='null')L.push(mpFicha(d));
  if(!mpEscreve(alvo.dados,L))return;
  try{history.replaceState({aba:document.body.dataset.tab,troca:1},'');}catch(e){}
  location.reload();
}
let MP_APAGA=null;
function mpApagar(id){
  const L=mpLista().filter(x=>x.id!==id);
  if(L.length)guardaGravar(MP_CHAVE,JSON.stringify(L)); else localStorage.removeItem(MP_CHAVE);
  MP_APAGA=null; mpDesenha();
}

/* ---------- o nome no alto da tela, e a lista que ele abre ---------- */
function mpQuando(n){
  const t=new Date(n.birth); if(isNaN(t))return '';
  const tz=n.place&&n.place.tz; let d; try{d=t.toLocaleDateString('pt-BR',{timeZone:tz||'UTC',day:'numeric',month:'short',year:'numeric'}).replace(/\./g,'').replace(/ de /g,' ');}catch(e){d=n.birth.slice(0,10);}
  let h=''; try{h=t.toLocaleTimeString('pt-BR',{timeZone:tz||'UTC',hour:'2-digit',minute:'2-digit'});}catch(e){}
  return d+(h?', '+h:'');
}
function mpBotao(){
  const n=(typeof NATAL!=='undefined'&&NATAL)?NATAL.meta.name:'';
  document.querySelectorAll('[data-mapas]').forEach(b=>{ b.hidden=!n; b.setAttribute('aria-expanded','false');
    b.innerHTML='<i aria-hidden="true">'+esc((n||' ').trim().charAt(0).toUpperCase())+'</i><b>'+esc(n)+'</b><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10l5 5 5-5"/></svg>'; });
  document.body.classList.toggle('com-mapa',!!n);
}
function mpDesenha(){
  const el=$('mp-lista'), pg=$('mp-pag'); if(!el)return;
  const at=STATE.natal, L=mpLista().sort((a,b)=>a.nome.localeCompare(b.nome,'pt-BR'));
  const linha=(n,id,on)=>'<li'+(on?' class="on"':'')+'>'
    +(MP_APAGA===id&&id?'<div class="mp-conf"><span>Apagar o mapa de '+esc(n.name)+', com as anotações?</span><button class="btn" data-mpsim="'+id+'">Apagar</button><button class="lk" data-mpnao>Manter</button></div>'
      :'<button class="mp-i"'+(on?' aria-current="true"':' data-mpabrir="'+id+'"')+'><b>'+esc(n.name)+'</b><em>'+mpQuando(n)+(on?', aberto agora':'')+'</em></button>'
        +(on?'':'<button class="mp-x" data-mpapagar="'+id+'" aria-label="apagar o mapa de '+esc(n.name)+'">×</button>'))+'</li>';
  el.innerHTML='<ul>'+(at?linha(at,'',true):'')+L.map(x=>linha({name:x.nome,birth:x.birth,place:x.place},x.id,false)).join('')+'</ul>'
    +'<div class="mp-a"><button class="btn primary" data-mpnovo>Novo mapa</button><button class="btn" data-mpir="sin">Comparar dois mapas</button><button class="lk" data-mpir="dados">Corrigir este mapa, ou baixar uma cópia</button></div>'
    +'<p class="hj-nota">Tudo fica só neste aparelho.</p>';
  /* com mapa aberto, a página abre pela lista; sem mapa, pelo formulário */
  if(pg){ pg.innerHTML=at?el.firstChild.outerHTML:''; $('mp-pg').hidden=!at;
    $('dd-t').innerHTML=at?'Mapas e cópias <span>Tudo fica só neste aparelho.</span>':'Monte o mapa <span>Data, hora e cidade. O cálculo é feito aqui no navegador: nada sai dele.</span>'; }
}
function mpFolha(v){
  const s=$('mp-folha'); if(!s)return;
  if(v){MP_APAGA=null;mpDesenha();}
  s.hidden=!v; document.body.classList.toggle('sheet-open',v);
  document.querySelectorAll('[data-mapas]').forEach(b=>b.setAttribute('aria-expanded',String(!!v)));
  if(v){const f=s.querySelector('.mp-i');if(f)f.focus();}
}
function bindMapas(){
  document.addEventListener('click',e=>{ const c=s=>e.target.closest&&e.target.closest(s); let b;
    if(c('[data-mapas]')){mpFolha(true);return;}
    if(c('[data-mpfecha]')){mpFolha(false);return;}
    if((b=c('[data-mpabrir]'))){mpAbrir(b.dataset.mpabrir);return;}
    if((b=c('[data-mpapagar]'))){MP_APAGA=b.dataset.mpapagar;mpDesenha();return;}
    if((b=c('[data-mpsim]'))){mpApagar(b.dataset.mpsim);return;}
    if(c('[data-mpnao]')){MP_APAGA=null;mpDesenha();return;}
    if(c('[data-mpnovo]')){mpFolha(false);irPara('dados');const f=$('en-nome');if(f){f.scrollIntoView({block:'center'});f.focus({preventScroll:true});}return;}
    if((b=c('[data-mpir]'))){mpFolha(false);irPara(b.dataset.mpir);if(b.dataset.mpir==='dados'){const d=$('cor-dob');if(d){d.open=true;d.scrollIntoView({block:'center'});}}}
  });
  document.addEventListener('keydown',e=>{if(e.key==='Escape')mpFolha(false);});
}
