/* ============================================================
   MAIN.JS — navegação, boot, ligação dos controles
   ============================================================ */
/* ---- navegação: sidebar (desktop), bottom nav (mobile) e folha ⋯ ---- */
function irPara(p,semHistoria){
  if(!document.getElementById('p-'+p))p='hoje';  /* aba que não existe não deixa a tela vazia */
  /* o botão Voltar do aparelho volta de aba, em vez de sair do app */
  if(!semHistoria&&document.body.dataset.tab&&document.body.dataset.tab!==p){try{history.pushState({aba:p},'');}catch(e){}}
  try{corporaParaAba(p,()=>{try{if(p==='natal')renderNatalTab();if(p==='perfil'){renderTemp();renderPers();renderSaude();}if(p==='tipos')renderTipos();}catch(e){}});}catch(e){}
  document.body.dataset.tab=p;
  /* cabeçalho da folha impressa: de quem é o mapa e que página é esta */
  const pc=document.getElementById('print-cab');
  if(pc)pc.textContent=(typeof NATAL!=='undefined'&&NATAL)?NATAL.meta.name+', '+fdate(new Date(BIRTH))+', '+horaLocal(BIRTH)+'. Impresso em '+fdate(new Date())+' pelo AstroGraph.':'';
  const cta=document.getElementById('imp-cta'); if(cta)cta.hidden=(p!=='dados');
  /* estado da aba: visual e anunciado a leitores de ecrã */
  document.querySelectorAll('#nav button,#bnav button').forEach(x=>{
    const on=x.dataset.p===p;
    x.classList.toggle('on',on);
    if(on)x.setAttribute('aria-current','page'); else x.removeAttribute('aria-current');
  });
  document.querySelectorAll('.panel').forEach(x=>{
    const on=(x.id==='p-'+p);
    x.classList.toggle('on',on);
    x.setAttribute('aria-hidden',on?'false':'true');
  });
  window.scrollTo({top:0,behavior:'instant'});
  if(p==='tempo') syncTempo();
  if(p==='rs') renderRS();
  if(p==='sin'){try{renderSin();}catch(e){console.error(e);}}
  if(p==='config') renderConfig();
  if(p==='hoje'){try{renderHoje();}catch(e){console.error(e);}}
  if(p==='dados'){try{renderBackup();mpDesenha();}catch(e){console.error(e);}}
  if(p==='perfil'){try{renderPerfilTabs();renderSaude();renderTemp();renderPers();}catch(e){console.error(e);}}
  if(p==='tipos'){try{renderTipos();}catch(e){console.error(e);}}
  if(p==='natal'){try{renderNatal();}catch(e){console.error(e);}}
  if(p==='prob'){try{renderProb();}catch(e){console.error(e);}}
}
['nav','bnav'].forEach(id=>{
  const el=document.getElementById(id); if(!el)return;
  el.addEventListener('click',e=>{const b=e.target.closest('button');if(b&&b.dataset.p)irPara(b.dataset.p);});
});
/* sidebar recolhível (desktop) */
(function(){
  const btn=document.getElementById('side-min'); if(!btn)return;
  const apply=v=>{document.body.classList.toggle('nav-min',v);
    try{localStorage.setItem('ag_navmin',v?'1':'0');}catch(e){}};
  btn.onclick=()=>apply(!document.body.classList.contains('nav-min'));
  try{if(localStorage.getItem('ag_navmin')==='1')apply(true);}catch(e){}
})();
/* atalho de importação: leva ao campo e foca */
(function(){
  const cta=document.getElementById('imp-cta'); if(!cta)return;
  cta.hidden=false;                               // a aba inicial é Dados
  cta.onclick=()=>{const f=document.getElementById('imp-url');
    if(f){f.scrollIntoView({behavior:'smooth',block:'center'});setTimeout(()=>f.focus(),300);}};
})();
/* folha administrativa */
function admOpen(v){const s=document.getElementById('adm-sheet'); if(!s)return;
  s.hidden=!v; document.body.classList.toggle('sheet-open',v);}
(function(){
  ['tb-more','bn-mais'].forEach(id=>{const mb=document.getElementById(id); if(mb)mb.onclick=()=>admOpen(true);});
  const sh=document.getElementById('adm-sheet'); if(!sh)return;
  sh.addEventListener('click',e=>{
    if(e.target.closest('[data-admclose]')||e.target===sh.querySelector('.sheet-bk')){admOpen(false);return;}
    if(e.target.closest('[data-admprint]')){admOpen(false);setTimeout(()=>window.print(),120);return;}
    const b=e.target.closest('.sheet-i[data-p]');
    if(b){admOpen(false);irPara(b.dataset.p);return;}
  });
  document.addEventListener('keydown',e=>{if(e.key==='Escape')admOpen(false);});
})();
/* Tempo */
document.getElementById('tempo-pick').addEventListener('change',function(){
  if(this.value){CURSOR=new Date(this.value+'T12:00:00Z');syncTempo();}
});
document.getElementById('tempo-today').onclick=()=>{CURSOR=new Date();syncTempo();};
document.getElementById('ev-add').onclick=()=>{
  const d=document.getElementById('ev-date').value, t=document.getElementById('ev-txt').value.trim();
  if(!d||!t)return;
  EVENTS.push({d,txt:t});
  if(!guardaGravar('ag_events',JSON.stringify(EVENTS))){EVENTS.pop();return;}
  document.getElementById('ev-txt').value='';
  syncTempo();
};
document.getElementById('retro-open').onclick=()=>{
  const d=document.getElementById('ev-date').value;
  const t=document.getElementById('ev-txt').value.trim();
  renderRetro(d||diaLocal(+CURSOR),t);
};
/* Revoluções — CTA para interpretação completa */
document.addEventListener('click',e=>{
  if(e.target.closest&&e.target.closest('[data-rvcta]')){
    const b=document.getElementById('rs-body');
    try{ const R=revolutionFor(RS_KIND,rsCursor());
      if(R&&b){ b.innerHTML=buildYearReport((typeof idadeCivil==='function')
          ?idadeCivil(R.start):Math.floor(ageAt(R.start)));
        b.scrollIntoView({behavior:'smooth',block:'start'}); } }catch(x){console.error(x);}
  }
});
/* Perfil filtros */
['ax-search','ax-sort'].forEach(id=>{
  const el=document.getElementById(id); if(!el)return;
  el.addEventListener('input',renderPers);
  el.addEventListener('change',renderPers);
});
/* ---- layout: Auto / PC / Mobile (opcional, salvo no navegador) ---- */
const VIEW_MQ=window.matchMedia('(max-width:900px)');
function currentView(){return localStorage.getItem('ag_view')||'auto';}
function applyView(){
  const m=currentView();
  const mob = m==='mobile' || (m==='auto' && VIEW_MQ.matches);
  document.body.classList.toggle('is-mobile',mob);
  document.querySelectorAll('#view-switch [data-v]').forEach(b=>b.classList.toggle('on',b.dataset.v===m));

}
function setView(m){guardaGravar('ag_view',m);applyView();}
function bindView(){
  const sw=document.getElementById('view-switch');
  if(sw)sw.addEventListener('click',e=>{const b=e.target.closest('[data-v]');if(b)setView(b.dataset.v);});
  // em modo Auto, acompanha a mudança de tamanho de tela
  const onMQ=()=>{if(currentView()==='auto')applyView();};
  if(VIEW_MQ.addEventListener)VIEW_MQ.addEventListener('change',onMQ);
  else if(VIEW_MQ.addListener)VIEW_MQ.addListener(onMQ);
  applyView();
}
/* boot */
/* mapa novo: só a aba aberta é desenhada; as outras se desenham ao serem
   abertas (irPara). Desenhar as dez de uma vez travava a tela. */
function renderAll(){
  CURSOR=new Date(); refreshNPTS();
  const l=document.getElementById('fird-ledger'); if(l)l.innerHTML='';
  const p=document.body.dataset.tab||'dados';
  if(p!=='dados')irPara(p,true);
  document.getElementById('brand-sub').textContent=NATAL?NATAL.meta.name:'';
  mpBotao();
}
function saveState(){
  const a=guardaGravar('agx_natal',JSON.stringify(STATE.natal||null));
  return guardaGravar('agx_rs',JSON.stringify(STATE.rs||{}))&&a;
}
const STATE={natal:guardaLer('agx_natal',null,v=>typeof v.text==='string'&&typeof v.birth==='string'),
  rs:guardaLer('agx_rs',{},v=>typeof v==='object'&&!Array.isArray(v))};
Object.keys(STATE.rs).forEach(y=>{if(!/^\d{4}$/.test(y)||typeof STATE.rs[y]!=='string')delete STATE.rs[y];});
/* o mapa salvo traz as revoluções até o ano em que foi importado. Aberto num
   ano seguinte, faltariam as novas, e com elas dois critérios dos trânsitos
   (angular na revolução; aspecto que se repete) deixavam de contar */
function rsCompletar(){
  const P=STATE.natal&&STATE.natal.place, anos=Object.keys(STATE.rs).map(Number);
  if(!anos.length||!P||!isFinite(P.lat)||!isFinite(P.lon)||!ceuPronto())return;
  const n=new Date(BIRTH), ate=new Date().getFullYear(); let mudou=false;
  for(let y=Math.max(...anos)+1;y<=ate;y++){
    try{ const t=chartToText(computeChart(solarReturnInstant(geoLon('sun',n),y,n.getUTCMonth()+1,n.getUTCDate()),P.lat,P.lon));
      addRS(parseChartText(t),y); STATE.rs[y]=t; mudou=true; }catch(e){console.error('RS',y,e);return;} }
  if(mudou)saveState();
}
function loadFromState(){
  if(!STATE.natal)return false;
  const parsed=parseChartText(STATE.natal.text);
  if(!parsed.ok)return false;
  try{buildChart(parsed,STATE.natal.birth,STATE.natal.sect,STATE.natal.name);}
  catch(err){console.error(err);return false;}
  Object.entries(STATE.rs).forEach(([y,txt])=>{try{addRS(parseChartText(txt),+y);}catch(e){console.error('RS',y,e);}});
  rsCompletar();
  return true;
}
function renderRSList(){
  const el=document.getElementById('rs-in-list');
  const ys=Object.keys(STATE.rs).sort();
  el.innerHTML=ys.length?ys.map(y=>'<span class="rsy">'+y+'<a href="#" data-del="'+y+'" aria-label="remover a revolução de '+y+'">×</a></span>').join(''):'Nenhuma ainda.';
  el.querySelectorAll('[data-del]').forEach(a=>a.onclick=e=>{e.preventDefault();
    delete STATE.rs[a.dataset.del];delete RS_DATA[a.dataset.del];saveState();renderRSList();renderRS();});
}
function bindImport(){
  const st=document.getElementById('imp-status');
  document.getElementById('imp-run').onclick=()=>{
    const url=document.getElementById('imp-url').value.trim();
    if(!url){st.textContent='cole o link do Aspectarian.';return;}
    st.textContent='computando mapa (Placidus, planetas tradicionais)…';
    importAspectarian(url,p=>{st.textContent='computando Revoluções Solares… '+Math.round(p*100)+'%';})
      .then(res=>{
        const parsed=parseChartText(res.natalText);
        if(!parsed.ok){st.textContent='falha ao montar o mapa: '+parsed.problems.join('; ');return;}
        // preenche os campos e reusa o fluxo padrão de carga
        document.getElementById('in-name').value=res.name;
        document.getElementById('in-birth').value=res.birthISO;
        document.getElementById('in-natal').value=res.natalText;
        document.getElementById('in-sect').value='auto';
        document.getElementById('in-lat').value=res.place.lat; document.getElementById('in-lon').value=res.place.lon;
        const novo={text:res.natalText,birth:res.birthISO+':00Z',sect:'auto',name:res.name,place:res.place};
        if(!mpGuardarAberto(novo)){st.textContent='falha: não coube outro mapa na memória do navegador.';return;}
        STATE.natal=novo;
        RS_DATA={};RSMETA={angular:{},echo:{}};
        try{buildChart(parsed,STATE.natal.birth,'auto',res.name);}
        catch(err){st.textContent=err.message;return;}
        STATE.rs={};
        Object.entries(res.rsTexts).forEach(([y,txt])=>{
          try{addRS(parseChartText(txt),+y);STATE.rs[y]=txt;}catch(e){console.error('RS',y,e);}
        });
        const gravou=saveState(); renderRSList();renderAll();
        st.textContent='Mapa montado: '+NATAL.meta.name+', nascimento em '+fdate(new Date(BIRTH))+' às '+horaLocal(BIRTH,res.place.tz)+', mapa '+NATAL.sect+', '
          +Object.keys(res.rsTexts).length+' revoluções solares'+(res.aviso?'. Atenção: '+res.aviso:'')+(gravou?'.':'. Não coube na memória do navegador: baixe uma cópia.');
      })
      .catch(e=>{st.textContent='erro: '+e.message;});
  };
}
function bindDados(){
  document.getElementById('in-load').onclick=()=>{
    const txt=document.getElementById('in-natal').value;
    const birth=document.getElementById('in-birth').value;
    const st=document.getElementById('in-status');
    if(!txt.trim()||!birth){st.textContent='informe os dados do mapa e a data/hora de nascimento.';return;}
    const parsed=parseChartText(txt);
    if(!parsed.ok){st.textContent='problemas: '+parsed.problems.join('; ');return;}
    const _la=parseFloat(document.getElementById('in-lat').value),
          _lo=parseFloat(document.getElementById('in-lon').value);
    const antes=STATE.natal||{}, P=antes.place;
    const nasc=birth+(birth.length===16?':00Z':'Z');
    /* outro nascimento é outra pessoa: o mapa aberto vai para a lista */
    if(antes.birth&&antes.birth.slice(0,16)!==nasc.slice(0,16)){ if(!mpGuardarAberto({birth:nasc}))return; STATE.rs={}; }
    STATE.natal={text:txt,birth:nasc,sect:document.getElementById('in-sect').value,name:document.getElementById('in-name').value||'mapa'};
    /* corrigir o nome não apaga o lugar nem o fuso */
    const mesmo=P&&Math.abs(P.lat-_la)<.02&&Math.abs(P.lon-_lo)<.02;
    if(isFinite(_la)&&isFinite(_lo)){const c=mesmo?null:cidadePerto(_la,_lo); STATE.natal.place=mesmo?P:{lat:_la,lon:_lo,...(c?{tz:c.tz}:{})};}
    else if(P&&antes.birth&&antes.birth.slice(0,16)===STATE.natal.birth.slice(0,16))STATE.natal.place=P;
    RS_DATA={};RSMETA={angular:{},echo:{}};
    try{buildChart(parsed,STATE.natal.birth,STATE.natal.sect,STATE.natal.name);}
    catch(err){st.textContent=err.message;return;}
    Object.entries(STATE.rs).forEach(([y,t2])=>{try{addRS(parseChartText(t2),+y);}catch(e){}});
    rsCompletar();
    st.textContent=(saveState()?'Mapa carregado':'Mapa carregado, mas não salvo')+', '+NATAL.sect+(parsed.problems.length?'. Avisos: '+parsed.problems.join('; '):'')+'.';
    renderAll();
  };
  document.getElementById('in-clear').onclick=()=>{
    if(!STATE.natal||!confirm('Apagar o mapa de '+(STATE.natal.name||'sem nome')+', com as revoluções e as anotações dele? Os outros mapas continuam.'))return;
    mpChaves().forEach(k=>localStorage.removeItem(k)); const L=mpLista();
    if(L.length)mpAbrir(L[0].id); else location.reload();
  };
}
function boot(){
  /* antes de tudo: a cópia do que havia, enquanto nada foi gravado */
  if(typeof cpAntes==='function')cpAntes().catch(e=>console.warn('cópia automática',e));
  /* o interruptor de nível é global: uma escuta só, no documento, e a
     classe no <body> para o estilo. O padrão é desligado. */
  try{ if(typeof nivelAplicarClasse==='function')nivelAplicarClasse();
       if(typeof nivelLigarEventos==='function')nivelLigarEventos(); }
  catch(e){console.error(e);}
  try{bindView();}catch(e){console.error(e);}
  try{bindImport();}catch(e){console.error(e);}
  try{const cx=document.getElementById('en-cx');if(cx&&typeof ENTRADA_A!=='undefined'){cx.innerHTML=ENTRADA_A.html();ENTRADA_A.ligar();}}catch(e){console.error(e);}
  try{bindDados();}catch(e){console.error(e);}
  try{bindMapas();}catch(e){console.error(e);}
  try{bindTimeline();}catch(e){console.error(e);}
  try{bindPreditivas();}catch(e){console.error(e);}
  try{bindSinastria();}catch(e){console.error(e);}
  try{bindNatal();}catch(e){console.error(e);}
  document.addEventListener('click',e=>{
    const g=e.target.closest&&e.target.closest('[data-goto-tab]');
    if(g)irPara(g.dataset.gotoTab);
    const nx=e.target.closest&&e.target.closest('[data-nx-ir]');
    if(nx){NX_SEL=nx.dataset.nxIr;irPara('natal');renderNatalTab();}
    if(e.target.closest&&e.target.closest('[data-ano-ir]')){
      /* o mesmo ano da frase: no dia do aniversário, antes da hora do retorno, a revolução vigente ainda é a velha */
      const q=document.body.dataset.tab==='hoje'?new Date():CURSOR, J=juizoDoAno(q);
      RS_KIND='solar'; RS_CURSOR=J&&J.R&&+J.R.start>+q?new Date(+J.R.start+DAY):(Math.abs(q-Date.now())>DAY?new Date(+q):null); irPara('rs');}
  });
  const nh=document.getElementById('nl-help');
  if(nh)nh.onclick=()=>{const l=document.getElementById('nl-legenda');
    if(l)l.scrollIntoView({behavior:'smooth',block:'center'});};
  try{bindTipos();}catch(e){console.error(e);}
  /* sem o arquivo do céu, o que depende dele fica fechado: antes o app
     mostrava posições médias, com Vênus a 97° do lugar, sem avisar */
  if(!ceuPronto()){ document.body.classList.add('sem-ceu');
    guardaAviso('O arquivo que calcula o céu não carregou. Trânsitos, ciclos e revoluções ficam fechados: recarregue a página.'); }
  if(window.MEMORIA_SOLTA)guardaAviso('A memória deste navegador está bloqueada. O app funciona, mas o mapa some quando a página fechar.');
  const lt=document.getElementById('tempo-more');
  if(lt)lt.addEventListener('toggle',()=>{const l=document.getElementById('fird-ledger'); if(lt.open&&l&&!l.innerHTML)try{renderLedger();}catch(e){console.error(e);}});
  const temMapa=loadFromState();
  if(!temMapa&&!/^(null)?$/.test(localStorage.getItem('agx_natal')||''))
    guardaAviso('O mapa salvo neste navegador não pôde ser lido. Restaure uma cópia, ou monte o mapa de novo.');
  /* trocou de mapa: fica na aba em que estava */
  const vinha=history.state&&history.state.troca&&history.state.aba, aba=temMapa?(vinha||'hoje'):'dados';
  try{history.replaceState({aba},'');}catch(e){}
  if(temMapa){
    document.getElementById('in-natal').value=STATE.natal.text;
    document.getElementById('in-name').value=STATE.natal.name||'';
    document.getElementById('in-birth').value=STATE.natal.birth.slice(0,16);
    document.getElementById('in-sect').value=STATE.natal.sect||'auto';
    if(STATE.natal.place){document.getElementById('in-lat').value=STATE.natal.place.lat;
      document.getElementById('in-lon').value=STATE.natal.place.lon;}
    renderAll();
    /* com mapa carregado, a porta de entrada é o Hoje */
    irPara(aba,true);
  } else { renderAll(); irPara('dados',true); }
  renderRSList();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(boot,220));
else setTimeout(boot,220);
window.addEventListener('popstate',e=>{const a=e.state&&e.state.aba; if(a)irPara(a,true);});
