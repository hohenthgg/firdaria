/* ============================================================
   BACKUP.JS — a cópia de tudo o que o app guarda no navegador.

   Tudo o que é seu vive em localStorage: o mapa, a segunda pessoa, os
   eventos marcados, as avaliações, as notas e os passos de cada
   revolução, os pesos, os lugares de retorno e as preferências. A cópia
   leva todas essas chaves, e não uma seleção delas.

   Um só botão restaura. Ele aceita a cópia completa e também o arquivo
   antigo do "exportar JSON" (só mapa e revoluções). Antes de escrever,
   confere o arquivo inteiro; se algo falhar no meio, volta ao que era.
   ============================================================ */

const BK_VERSAO=2;
/* prefixos usados pelo app; qualquer chave nova entra sozinha */
const BK_PREFIXOS=['ag_','agx_'];
const bkMinha=k=>BK_PREFIXOS.some(p=>k.indexOf(p)===0);

function bkChaves(){
  const out=[];
  for(let i=0;i<localStorage.length;i++){ const k=localStorage.key(i); if(bkMinha(k))out.push(k); }
  return out.sort();
}
function bkColeta(){
  const dados={};
  bkChaves().forEach(k=>{try{dados[k]=localStorage.getItem(k);}catch(e){}});
  return { app:'AstroGraph', versao:BK_VERSAO, gerado:new Date().toISOString(),
    chaves:Object.keys(dados).length, dados };
}
/* o que há dentro, em português, para conferir antes de restaurar */
const BK_ROTULOS=[
  [/^ag_chart$|^agx_natal/,'mapa natal'],
  [/^agx_mapas$/,'lista de mapas'],
  [/^agx_rs$/,'revoluções solares'],
  [/^agx_sinB$/,'segunda pessoa da sinastria'],
  [/^agx_sistema_termos$/,'tábua de termos'],
  [/^agx_fuso$/,'fuso horário'],
  [/^agx_autorrelato/,'respostas do autorrelato'],
  [/^ag_events$/,'eventos marcados'],
  [/^ag_eval$/,'avaliações retrospectivas'],
  [/^agx_rv_.*_notas$/,'anotações de revolução'],
  [/^agx_rv_.*_passos$/,'passos de revolução'],
  [/^agx_revloc_/,'lugares de retorno'],
  [/^agx_pvval$/,'avaliações preditivas'],
  [/^ag_|^agx_/,'preferências'],
];
function bkResumo(dados){
  const cont={};
  Object.keys(dados||{}).forEach(k=>{ const r=BK_ROTULOS.find(x=>x[0].test(k)); if(r)cont[r[1]]=(cont[r[1]]||0)+1; });
  const L=Object.entries(cont).map(([n,c])=>n+(c>1&&n!=='preferências'?(' ('+c+')'):''));
  return L.length<2?(L[0]||''):L.slice(0,-1).join(', ')+' e '+L[L.length-1];
}
function bkBaixar(outro,quando){
  const pacote=outro||bkColeta();
  const nome='astrograph-copia-'+diaLocal(quando||Date.now())+'.json';
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([JSON.stringify(pacote,null,1)],{type:'application/json'})); a.download=nome;
  document.body.appendChild(a); a.click();
  setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},400);
  return pacote;
}

/* lê o arquivo e devolve { chave: texto } já conferido; não escreve nada */
function bkLer(txt){
  let p; try{p=JSON.parse(txt);}catch(e){throw new Error('o arquivo não é uma cópia do AstroGraph, ou está incompleto');}
  if(!p||typeof p!=='object')throw new Error('o arquivo está vazio');
  if(p.app&&p.app!=='AstroGraph')throw new Error('o arquivo é de outro programa');
  let d=p.dados;
  /* formato antigo: { natal, rs } */
  if(!d&&p.natal&&typeof p.natal.text==='string')d={agx_natal:p.natal,agx_rs:p.rs||{}};
  if(!d||typeof d!=='object')throw new Error('o arquivo não traz mapa nenhum');
  const out={};
  /* quem abre e salva o arquivo num editor pode transformar o texto guardado em
     objeto: volta a ser texto, em vez de virar "[object Object]" */
  Object.entries(d).forEach(([k,v])=>{ if(bkMinha(k)&&v!=null)out[k]=typeof v==='string'?v:JSON.stringify(v); });
  if(out.agx_natal&&out.agx_natal!=='null'){
    let n=null; try{n=JSON.parse(out.agx_natal);}catch(e){}
    if(!n||typeof n.text!=='string'||!n.birth||!parseChartText(n.text).ok)throw new Error('o mapa dentro do arquivo está estragado');
  }
  if(!Object.keys(out).length)throw new Error('o arquivo não traz nada deste app');
  return {dados:out,versao:p.versao||1,gerado:p.gerado||null};
}
/* restauração: substitui as chaves do pacote e preserva o resto */
function bkRestaurar(txt,apagarAntes){
  const L=bkLer(txt), antes=bkColeta().dados;
  try{
    if(apagarAntes)Object.keys(antes).forEach(k=>localStorage.removeItem(k));
    Object.entries(L.dados).forEach(([k,v])=>localStorage.setItem(k,v));
  }catch(e){
    bkChaves().forEach(k=>localStorage.removeItem(k));
    Object.entries(antes).forEach(([k,v])=>{try{localStorage.setItem(k,v);}catch(x){}});
    throw new Error('a memória deste navegador não comporta o arquivo. Nada foi mudado');
  }
  /* cópias antigas não trazem termos nem fuso: isso não é erro, e as
     preferências atuais permanecem */
  const faltando=[];
  if(!L.dados['agx_sistema_termos'])faltando.push('sistema de termos');
  if(!L.dados['agx_fuso'])faltando.push('fuso horário');
  return {n:Object.keys(L.dados).length, resumo:bkResumo(L.dados), gerado:L.gerado,
    versao:L.versao, versaoAtual:BK_VERSAO, faltando,
    nota:faltando.length?'Cópia da versão '+L.versao+': não traz '+faltando.join(' nem ')+'. As preferências atuais foram mantidas.':null};
}

/* ---------- interface, dentro da aba do mapa ---------- */
function renderBackup(){
  const el=$('bk-body'); if(!el)return;
  const at=bkColeta();
  el.innerHTML='<p class="bk-r">'+(at.chaves?'Neste navegador: '+bkResumo(at.dados)+'.':'Nada guardado ainda.')+'</p>'
    +'<div class="bk-a"><button class="btn" id="bk-exp"'+(at.chaves?'':' disabled')+'>Baixar uma cópia</button>'
      +'<label class="btn bk-imp">Restaurar de um arquivo<input type="file" id="bk-file" accept="application/json,.json"></label></div>'
    +'<label class="bk-chk"><input type="checkbox" id="bk-limpa"> Ao restaurar, apagar antes o que está aqui</label>'
    +'<div id="bk-auto"></div>'
    +'<p class="bk-s" id="bk-status" role="status"></p>'
    +'<p class="hj-nota">A cópia é um arquivo no seu aparelho. Limpar os dados do navegador apaga tudo o que não estiver nela.</p>';
  const st=$('bk-status'), diz=(t,c)=>{st.textContent=t;st.className='bk-s '+(c||'');};
  $('bk-exp').onclick=()=>{bkBaixar();diz('Cópia baixada.','ok');};
  cpLer().then(c=>{ const x=$('bk-auto'); if(!c||!x)return;
    x.innerHTML='<p class="bk-r">Cópia automática de '+fdate(new Date(c.quando))+', de antes da atualização.</p><div class="bk-a"><button class="btn" id="bk-abx">Baixar essa cópia</button><button class="btn" id="bk-avt">Voltar a ela</button></div>';
    $('bk-abx').onclick=()=>{bkBaixar(JSON.parse(c.texto),c.quando);diz('Cópia baixada.','ok');};
    let certo=false; $('bk-avt').onclick=e=>{ if(!guardaPode())return; if(!certo){certo=true;e.target.textContent='Trocar o que está aqui por ela';return;}
      try{const r=bkRestaurar(c.texto,true);guardaGravar('agx_versao','3');diz('Restaurado: '+r.resumo+'. Reabrindo o app…','ok');setTimeout(()=>location.reload(),900);}catch(err){diz('Não restaurei: '+err.message+'.','erro');} }; });
  const f=$('bk-file');
  f.onchange=()=>{
    const file=f.files&&f.files[0]; if(!file||!guardaPode())return;
    file.text().then(t=>{ const r=bkRestaurar(t,$('bk-limpa').checked);
      diz('Restaurado: '+r.resumo+'. Reabrindo o app…','ok'); setTimeout(()=>location.reload(),900); })
      .catch(err=>diz('Não restaurei: '+err.message+'.','erro')).then(()=>{f.value='';});
  };
}
/* util: estado vazio, com a porta de saída */
function emptyState(){return '<div class="vazio"><p>Ainda não há mapa neste navegador.</p><button class="btn primary" data-goto-tab="dados">Montar o mapa</button></div>';}
