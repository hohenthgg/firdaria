/* ============================================================
   GUARDA.JS — o que entra e o que sai da memória do navegador.

   Três cuidados, num lugar só:
   1. ler sem travar: um valor estragado vale o padrão, e o app abre;
   2. gravar sem mentir: "salvo" só aparece depois de gravado;
   3. texto de fora é texto: nome, evento e anotação nunca viram página.
   ============================================================ */
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,
  c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* nome de mapa: vem de link e de arquivo, e aparece em muitas telas */
const nomeLimpo=s=>String(s==null?'':s).replace(/[<>]/g,'').replace(/\s+/g,' ').trim().slice(0,60);

function guardaLer(k,padrao,serve){
  try{ const v=JSON.parse(localStorage.getItem(k));
    return v!=null&&(!serve||serve(v))?v:padrao; }catch(e){ return padrao; }
}
function guardaGravar(k,v){
  try{ localStorage.setItem(k,v); return true; }
  catch(e){ console.warn('memória do navegador:',k,e.name);
    guardaAviso('A última alteração não foi salva: a memória deste navegador está cheia ou bloqueada. Baixe uma cópia em "Mapas e cópias" antes de fechar a página.');
    return false; }
}
/* com a memória bloqueada, o que depende de reabrir a página não funciona:
   melhor dizer que perder o mapa em silêncio */
function guardaPode(){
  if(!window.MEMORIA_SOLTA)return true;
  guardaAviso('Isto precisa da memória do navegador, que está bloqueada aqui. Libere os cookies deste site e recarregue a página.');
  return false;
}
/* aviso no alto da página, para o que não pode passar em silêncio */
function guardaAviso(txt){
  const m=document.getElementById('main'); if(!m)return;
  let a=document.getElementById('aviso');
  if(!a){ a=document.createElement('div'); a.id='aviso'; a.className='aviso noprint'; a.setAttribute('role','alert');
    a.innerHTML='<p></p><button type="button">Fechar</button>';
    a.lastChild.onclick=()=>a.remove(); m.prepend(a); }
  a.firstChild.textContent=txt;
}
/* cópia automática: antes de a versão nova gravar a primeira coisa, tudo o que
   havia fica guardado inteiro no próprio navegador (IndexedDB, fora do limite
   de 5 MB da memória comum). Serve para voltar atrás se algo sair errado */
const CP_ID='antes-da-versao-3';
function cpLoja(modo){ return new Promise((ok,nao)=>{ let r; try{r=indexedDB.open('astrograph',1);}catch(e){return nao(e);}
  r.onupgradeneeded=()=>r.result.createObjectStore('copias',{keyPath:'id'}); r.onerror=()=>nao(r.error); r.onblocked=()=>nao(new Error('ocupado'));
  r.onsuccess=()=>ok(r.result.transaction('copias',modo).objectStore('copias')); }); }
const cpPede=q=>new Promise((ok,nao)=>{q.onsuccess=()=>ok(q.result);q.onerror=()=>nao(q.error);});
async function cpAntes(){
  if(localStorage.getItem('agx_versao')==='3')return false;
  const pacote=bkColeta();                         /* fotografado já, antes de qualquer gravação */
  if(!Object.keys(pacote.dados||{}).length){guardaGravar('agx_versao','3');return false;}
  /* só há uma cópia, a primeira: restaurar um arquivo antigo não passa por cima dela */
  try{ if(await cpPede((await cpLoja('readonly')).get(CP_ID))){guardaGravar('agx_versao','3');return false;}
    const L=await cpLoja('readwrite'); await cpPede(L.put({id:CP_ID,quando:Date.now(),texto:JSON.stringify(pacote)})); guardaGravar('agx_versao','3'); return true; }
  catch(e){ console.warn('cópia automática:',e&&e.name); return false; }   /* tenta de novo na próxima abertura */
}
async function cpLer(){ try{return await cpPede((await cpLoja('readonly')).get(CP_ID))||null;}catch(e){return null;} }
/* sem o arquivo do céu não há trânsito nem previsão: melhor dizer que calcular errado */
const ceuPronto=()=>typeof Astronomy!=='undefined';
