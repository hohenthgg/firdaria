// tests-interface.mjs: o que a pessoa vê e o que ela não pode perder.
//
// Entrada por cidade, a mesma frase nas três abas, vários mapas, cópias,
// memória cheia ou bloqueada, link incompleto, texto de fora, PDF, e nenhum
// pedido a outro servidor.
//
// uso: node tests-interface.mjs            (tudo, três partes por vez)
//      node tests-interface.mjs mapas      (só uma parte)
import { chromium } from 'playwright-core'; import fs from 'fs'; import os from 'os'; import path from 'path';
const BASE=process.env.BASE_URL||'http://127.0.0.1:8099/index.html', CHROME=process.env.CHROME_PATH||'/opt/pw-browsers/chromium';
const MAPA=process.env.MAPA_URL||'https://www.aspectarian.com/chart?date=2000-07-24T23%3A00&lat=-22.2270778&long=-45.93937160000001&name=teste&t=America%2FSao_Paulo';
const T=fs.mkdtempSync(path.join(os.tmpdir(),'astrograph-'))+path.sep;
const b=await chromium.launch({executablePath:CHROME,args:['--lang=pt-BR'],env:{...process.env,LANG:'pt_BR.UTF-8',LANGUAGE:'pt-BR'}});
let feitas=0, falhas=0; const ok=(n,c,x='')=>{feitas++;if(!c)falhas++;console.log((c?'  ok    ':'  FALHOU ')+n+(x!==''?'   '+String(x).replace(/\s+/g,' ').slice(0,180):''));};
async function abrir(b,{w=1440,h=900,mobile=false,dpr=1,url=BASE}={}){
  const ctx=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:dpr,isMobile:mobile,hasTouch:mobile,
    locale:'pt-BR',timezoneId:'America/Sao_Paulo',
    ...(mobile?{userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'}:{}),});
  const pg=await ctx.newPage(); const errs=[];
  pg.on('pageerror',e=>errs.push('PAGEERROR '+e.message));
  pg.on('console',m=>{if(m.type()==='error'&&!/ERR_|404|Failed to load/.test(m.text()))errs.push('CONSOLE '+m.text());});
  await pg.goto(url,{waitUntil:'domcontentloaded'}); await pg.waitForTimeout(600);
  return {ctx,pg,errs};
}
async function importar(pg,url=MAPA){
  const t0=Date.now();
  await pg.evaluate(()=>irPara('dados'));
  await pg.fill('#imp-url',url); await pg.click('#imp-run');
  await pg.waitForFunction(()=>typeof NATAL!=='undefined'&&!!NATAL,{timeout:60000});
  await pg.waitForFunction(()=>/importad|Mapa montado/i.test((document.getElementById('imp-status')||{}).textContent||''),{timeout:90000}).catch(()=>{});
  return Date.now()-t0;
}
const P={}; const st=pg=>pg.evaluate(()=>document.getElementById('imp-status').textContent);
P.injecao=async()=>{
  const nome=`Ana<img src=x onerror="window.__rodou=1">`; const {pg,errs}=await abrir(b);
  await importar(pg,MAPA.replace('name=teste','name='+encodeURIComponent(nome))); await pg.waitForTimeout(400);
  await pg.evaluate(()=>{EVENTS.push({d:'2027-03-03',txt:'<img src=x onerror="window.__rodou=2">'});localStorage.setItem('ag_events',JSON.stringify(EVENTS));
    sinCarregarB(STATE.natal.text,STATE.natal.birth,'B<img src=x onerror="window.__rodou=3">',STATE.natal.place);});
  for(const a of ['hoje','natal','tempo','rs','prob','perfil','tipos','sin','dados','config']){await pg.evaluate(a=>irPara(a),a);await pg.waitForTimeout(250);}
  await pg.reload(); await pg.waitForTimeout(1200); await pg.evaluate(()=>irPara('sin')); await pg.waitForTimeout(400);
  ok('nome e evento não executam nada',!(await pg.evaluate(()=>window.__rodou)),await pg.evaluate(()=>NATAL.meta.name+' / '+SINB.name)); ok('sem erro de página',!errs.length,errs.join(';').slice(0,200)); }
P.dados=async()=>{
  const {pg,errs}=await abrir(b); await importar(pg); await pg.evaluate(()=>irPara('dados')); await pg.click('#bk-dob summary');
  ok('importou',/Mapa montado: teste, nascimento em 24 jul 2000 às 23:00/.test(await st(pg)),await st(pg));
  const [d]=await Promise.all([pg.waitForEvent('download'),pg.click('#bk-exp')]); await d.saveAs(T+'copia.json');
  const p=JSON.parse(fs.readFileSync(T+'copia.json','utf8')); ok('cópia traz o mapa',!!p.dados.agx_natal,Object.keys(p.dados).length+' chaves');
  const env=async(f)=>{await pg.setInputFiles('#bk-file',f);await pg.waitForTimeout(500);return pg.evaluate(()=>document.getElementById('bk-status').textContent);};
  // estragado, vazio, de outro programa
  fs.writeFileSync(T+'a.json','isto não é json'); let m=await env(T+'a.json'); ok('arquivo que não é cópia é recusado',/Não restaurei/.test(m),m);
  fs.writeFileSync(T+'b.json','{"app":"Outro","dados":{}}'); m=await env(T+'b.json'); ok('de outro programa é recusado',/outro programa/.test(m),m);
  const q=JSON.parse(JSON.stringify(p)); q.dados.agx_natal='{"text":"lixo","birth":"x"}'; fs.writeFileSync(T+'c.json',JSON.stringify(q)); m=await env(T+'c.json'); ok('mapa estragado é recusado',/estragado/.test(m),m);
  ok('o mapa continua aqui',await pg.evaluate(()=>!!JSON.parse(localStorage.agx_natal).text));
  // reformatado por um editor: volta a ser texto
  const r=JSON.parse(JSON.stringify(p)); r.dados.agx_natal=JSON.parse(r.dados.agx_natal); r.dados.agx_rs=JSON.parse(r.dados.agx_rs); fs.writeFileSync(T+'d.json',JSON.stringify(r,null,2));
  await pg.evaluate(()=>{localStorage.removeItem('agx_natal');}); m=await env(T+'d.json'); await pg.waitForTimeout(2600);
  ok('cópia reformatada restaura e reabre',await pg.evaluate(()=>!!NATAL&&document.body.dataset.tab==='hoje'),m);
  // formato antigo
  const v={natal:JSON.parse(p.dados.agx_natal),rs:JSON.parse(p.dados.agx_rs)}; fs.writeFileSync(T+'e.json',JSON.stringify(v));
  await pg.evaluate(()=>{localStorage.clear();}); await pg.reload(); await pg.waitForTimeout(900); await pg.click('#bk-dob summary'); m=await env(T+'e.json'); await pg.waitForTimeout(2600);
  ok('arquivo antigo (exportar JSON) restaura',await pg.evaluate(()=>!!NATAL),m);
  // corrigir o nome não perde o lugar
  await pg.evaluate(()=>irPara('dados')); await pg.evaluate(()=>{document.getElementById('in-name').value='outro nome';document.getElementById('in-lat').value='';document.getElementById('in-lon').value='';document.getElementById('in-load').click();});
  ok('corrigir o nome mantém lugar e fuso',await pg.evaluate(()=>STATE.natal.place&&STATE.natal.place.tz==='America/Sao_Paulo'&&NATAL.meta.name==='outro nome'),JSON.stringify(await pg.evaluate(()=>STATE.natal.place)));
  // memória cheia
  await pg.evaluate(()=>{irPara('rs');}); await pg.waitForTimeout(300); await pg.evaluate(()=>{document.querySelectorAll('#p-rs details').forEach(d=>d.open=true);
    for(const n of [1048576,65536,1000,20,1]){let i=0;try{while(true)localStorage.setItem('zz'+n+'_'+(i++),'x'.repeat(n));}catch(e){}}});
  await pg.fill('#rv-nt','Reunião com a cliente'); await pg.waitForTimeout(150);
  ok('memória cheia: não diz salvo',await pg.evaluate(()=>document.getElementById('rv-sv').textContent==='não foi salvo'&&!!document.getElementById('aviso')),await pg.evaluate(()=>(document.getElementById('aviso')||{}).textContent));
  ok('sem erro de página',!errs.length,errs.join(';').slice(0,200)); }
P.link=async()=>{
  const {pg,errs}=await abrir(b);
  await importar(pg,MAPA.replace(/&t=[^&]*/,'')); ok('sem fuso: usa a cidade mais próxima e avisa',/usei o de/.test(await st(pg)),await st(pg));
  ok('Ascendente certo sem o fuso no link',await pg.evaluate(()=>Math.abs(NATAL.asc-15.84)<.05),await pg.evaluate(()=>NATAL.asc.toFixed(3)));
  await pg.evaluate(()=>irPara('dados'));
  for(const [u,re] of [[MAPA.replace('T23%3A00',''),/hora de nascimento/],[MAPA.replace(/&lat=[^&]*/,''),/data e o lugar/],[MAPA.replace('America%2FSao_Paulo','Marte'),/fuso do link/],['oi',/link inválido/]]){
    await pg.fill('#imp-url',u); await pg.click('#imp-run'); await pg.waitForTimeout(250); const m=await st(pg); ok('mensagem em português',re.test(m),m);}
  // voltar do navegador
  await pg.evaluate(()=>irPara('hoje')); await pg.evaluate(()=>irPara('natal')); await pg.evaluate(()=>irPara('rs')); await pg.goBack(); await pg.waitForTimeout(300);
  ok('Voltar volta de aba',await pg.evaluate(()=>document.body.dataset.tab)==='natal',await pg.evaluate(()=>document.body.dataset.tab)); ok('sem erro de página',!errs.length,errs.join(';').slice(0,200)); }
P.ceu=async()=>{
  const {pg,errs,ctx}=await abrir(b); await importar(pg); await ctx.route('**/astronomy.browser.min.js',r=>r.abort()); await pg.reload(); await pg.waitForTimeout(1200);
  ok('sem o arquivo do céu: avisa',/não carregou/.test(await pg.evaluate(()=>(document.getElementById('aviso')||{}).textContent||'')));
  ok('Hoje não mostra trânsito inventado',await pg.evaluate(()=>getComputedStyle(document.getElementById('hoje-body')).display==='none'));
  await pg.evaluate(()=>irPara('natal')); await pg.waitForTimeout(300); ok('Mapa natal continua abrindo',await pg.evaluate(()=>document.getElementById('nx-panel').innerText.length>100)); }
P.ano2027=async()=>{
  const {pg,ctx}=await abrir(b); await importar(pg); const ls=await pg.evaluate(()=>{const o={};for(const k in localStorage)if(/^agx?_/.test(k))o[k]=localStorage[k];return o;});
  const c2=await b.newContext({locale:'pt-BR',timezoneId:'America/Sao_Paulo'}); const p2=await c2.newPage(); await p2.clock.install({time:new Date('2027-08-10T15:00:00Z')}); await p2.goto(BASE); await p2.evaluate(o=>{for(const k in o)localStorage.setItem(k,o[k]);},ls);
  await p2.reload(); await p2.clock.runFor(2000); await p2.waitForTimeout(500);
  const r=await p2.evaluate(()=>({hoje:new Date().toISOString().slice(0,10),anos:Object.keys(STATE.rs).slice(-2),ang:RSMETA.angular[2027],eco:(RSMETA.echo[2027]||[]).length})); ok('em 2027 a revolução do ano existe',r.anos.includes('2027')&&Array.isArray(r.ang),JSON.stringify(r)); }
P.pdf=async()=>{
  const {pg}=await abrir(b); await importar(pg);
  for(const a of ['hoje','natal','rs','tempo','prob','perfil']){ await pg.evaluate(a=>irPara(a),a); await pg.waitForTimeout(a==='prob'?1500:500); const f=T+a+'.pdf'; await pg.pdf({path:f,format:'A4',printBackground:false,preferCSSPageSize:true});
    const n=(fs.readFileSync(f,'latin1').match(/\/Type\s*\/Page[^s]/g)||[]).length; ok('PDF de '+a+' só com a aba aberta',n<=4,n+' páginas'); } }
P.mapas=async()=>{
  const {pg,errs}=await abrir(b); await importar(pg);
  const usa=async t=>{await pg.locator(t).click();};
  await pg.evaluate(()=>{EVENTS.push({d:'2027-03-03',txt:'evento de teste'});localStorage.setItem('ag_events',JSON.stringify(EVENTS));PV_VAL['x|1|100']=1;pvValSave();localStorage.setItem('agx_sexo_nativo','m');});
  const antes=await pg.evaluate(()=>({n:STATE.natal.birth,rs:Object.keys(STATE.rs).length,bytes:Object.entries(localStorage).reduce((s,[k,v])=>s+k.length+v.length,0)}));
  const novo=async(nome,data,hora,cid)=>{ await usa('.side [data-mapas]'); await usa('[data-mpnovo]'); await pg.fill('#en-nome',nome);
    await pg.fill('#en-data',''); await pg.locator('#en-data').pressSequentially(data); await pg.fill('#en-hora',''); await pg.locator('#en-hora').pressSequentially(hora);
    await pg.fill('#en-cidade',''); await pg.locator('#en-cidade').pressSequentially(cid); await pg.keyboard.press('Enter'); await usa('#en-ir');
    await pg.waitForFunction(n=>typeof NATAL!=='undefined'&&NATAL&&NATAL.meta.name===n&&document.body.dataset.tab==='hoje',nome,{timeout:30000}); };
  const ver=()=>pg.evaluate(()=>({nome:NATAL.meta.name,ev:EVENTS.length,val:Object.keys(PV_VAL).length,sexo:localStorage.getItem('agx_sexo_nativo'),lista:mpLista().map(x=>x.nome),rs:Object.keys(STATE.rs).length}));
  await novo('Bia Exemplo','14031998','0915','curitiba'); const r1=await ver();
  ok('o mapa novo não apaga o primeiro',r1.lista.includes('teste'),JSON.stringify(r1)); ok('eventos, marcas e sexo não vazam para o novo',r1.ev===0&&r1.val===0&&r1.sexo===null);
  await usa('.side [data-mapas]'); await Promise.all([pg.waitForEvent('load'),usa('#mp-lista [data-mpabrir]')]); await pg.waitForFunction(()=>typeof NATAL!=='undefined'&&NATAL);
  const r2=await ver(); ok('voltar ao primeiro traz tudo dele',r2.nome==='teste'&&r2.ev===1&&r2.val===1&&r2.sexo==='m'&&r2.rs===antes.rs&&r2.lista.join()==='Bia Exemplo',JSON.stringify(r2));
  await usa('.side [data-mapas]'); await Promise.all([pg.waitForEvent('load'),usa('#mp-lista [data-mpabrir]')]); await pg.waitForFunction(()=>typeof NATAL!=='undefined'&&NATAL);
  const r3=await ver(); ok('ida e volta sem duplicar',r3.nome==='Bia Exemplo'&&r3.lista.join()==='teste',JSON.stringify(r3));
  ok('a cópia leva a lista',await pg.evaluate(()=>!!bkColeta().dados.agx_mapas));
  // memória cheia: trocar não pode perder nada
  const cheia=await pg.evaluate(()=>{ let t='x'.repeat(200000),i=0; try{for(;i<200;i++)localStorage.setItem('zz_'+i,t);}catch(e){} t='x'.repeat(2000); let j=0; try{for(;j<400;j++)localStorage.setItem('zy_'+j,t);}catch(e){}
    const foto=()=>JSON.stringify(Object.keys(localStorage).filter(k=>/^agx?_/.test(k)).sort().map(k=>[k,localStorage[k]])); const a=foto();
    const L=mpLista(); L[0].dados.ag_events='y'.repeat(300000); const deu=mpEscreve(L[0].dados,L); const b=foto(); Object.keys(localStorage).filter(k=>/^z[zy]_/.test(k)).forEach(k=>localStorage.removeItem(k));
    return {deu,igual:a===b,aviso:document.body.innerText.includes('Não coube na memória')}; });
  ok('memória cheia: desfaz e avisa',cheia.deu===false&&cheia.igual&&cheia.aviso,JSON.stringify(cheia));
  await pg.reload(); await pg.waitForFunction(()=>typeof NATAL!=='undefined'&&NATAL);
  await usa('.side [data-mapas]'); await usa('#mp-lista [data-mpapagar]'); ok('apagar pergunta antes',await pg.locator('#mp-lista [data-mpsim]').count()===1&&(await ver()).lista.length===1); await usa('#mp-lista [data-mpsim]');
  ok('apagar tira só o escolhido',(await ver()).lista.length===0&&(await ver()).nome==='Bia Exemplo'); ok('sem erro de página',!errs.length,errs.join(';').slice(0,200)); }
P.frases=async()=>{
  const {pg,errs}=await abrir(b); await importar(pg);
  const r=await pg.evaluate(()=>{ const t=h=>{const d=document.createElement('div');d.innerHTML=h;return d;}, limpa=x=>x.replace(/\s+/g,' ').replace(/^(Este ano|Aos \d+ anos|Com 1 ano|No primeiro ano de vida), /,'').trim(); const out={n:0,frase:[],regente:[],cartao:[],vazias:0};
    for(let a=0;a<75;a++){ const d=instanteDaIdade(a), J=juizoDoAno(d); if(!J){out.vazias++;continue;} out.n++;
      const S=tempoState(d), R=revolutionFor('solar',d); const hoje=t(hojeAnoHTML(S,d)).querySelector('[data-jz]'); const f1=limpa(hoje?hoje.textContent:''), f2=limpa(t(rsLeituraHTML(J.R||R,S)).querySelector('.rs-frase').textContent), f3=limpa(t(juizoFraseHTML(J)).textContent);
      if(!(f1===f2&&f2===f3&&f1))out.frase.push([a,f1,f2,f3]);
      const casa=a%12+1, reg=SIGN_RULER[(signOf(NATAL.asc)+a)%12]; if(J.casa!==casa||J.S.lord!==reg||S.lord!==reg)out.regente.push([a,J.casa,S.lord,reg]);
      const P=(typeof periodExec==='function')?periodExec(a):null; if(P&&P.S&&P.S.lord!==reg)out.cartao.push(a); }
    return out; });
  ok('Hoje, Revoluções e Tempo dizem a mesma frase',!r.frase.length,r.n+' anos; '+JSON.stringify(r.frase.slice(0,2))); ok('regente do ano certo de 0 a 74 anos',!r.regente.length,JSON.stringify(r.regente.slice(0,4))); ok('cartões de Tempo com o mesmo regente',!r.cartao.length,r.cartao.join()); ok('sem erro de página',!errs.length); }
/* as três abas, como a pessoa as vê: três mapas em quatro épocas do ano */
P.abas=async()=>{
  const L=(d,la,lo)=>`https://www.aspectarian.com/chart?date=${d}&lat=${la}&long=${lo}&name=x&t=America%2FSao_Paulo`;
  const maps=[MAPA,L('2001-09-21T19%3A40',-23.5505,-46.6333),L('1994-07-18T15%3A15',-23.5505,-46.6333)], dias=['2026-12-24','2027-03-10','2027-06-20','2027-09-15'], ruim=[]; let n=0; const E=[];
  await Promise.all(maps.map(async(u,i)=>{ const c=await b.newContext({viewport:{width:1280,height:900},locale:'pt-BR',timezoneId:'America/Sao_Paulo'}), pg=await c.newPage(); pg.on('pageerror',e=>E.push(e.message)); await pg.clock.setFixedTime(new Date(dias[0]+'T13:00:00Z')); await pg.goto(BASE); await pg.waitForTimeout(400); await importar(pg,u);
    for(const d of dias){ await pg.clock.setFixedTime(new Date(d+'T13:00:00Z')); await pg.reload(); await pg.waitForFunction(()=>typeof NATAL!=='undefined'&&NATAL); await pg.waitForTimeout(400);
      const f=await pg.evaluate(async()=>{const r=[];for(const [a,s] of [['hoje','#hoje-body [data-jz]'],['tempo','#p-tempo [data-jz]'],['rs','#rs-resumo [data-jz]']]){irPara(a);await new Promise(r=>setTimeout(r,250));const e=document.querySelector(s);r.push(e?e.textContent.replace(/\s+/g,' ').trim():'—');}return r;}); n++; if(!(f[0]===f[1]&&f[1]===f[2]&&f[0]!=='—'))ruim.push([i,d,...f]); } }));
  ok('Hoje, Tempo e Revoluções dizem a mesma frase do ano',!ruim.length,n+' casos; '+JSON.stringify(ruim.slice(0,2))); ok('sem erro de página',!E.length,E.join(';').slice(0,200)); }

/* o formulário: erro dito em português, cidade pela lista, Enter no lugar do toque */
P.entrada=async()=>{ for(const [m,o] of [['computador',{}],['celular',{w:390,h:844,mobile:true}]]){ const {ctx,pg,errs}=await abrir(b,o);
  await pg.click('#en-ir'); ok(m+': sem nada, pede o que falta',(await pg.textContent('#en-st')).length>8,await pg.textContent('#en-st'));
  await pg.locator('#en-data').pressSequentially('31022000'); await pg.click('#en-ir'); ok(m+': 31 de fevereiro não passa',await pg.evaluate(()=>typeof NATAL==='undefined'||!NATAL),await pg.textContent('#en-st'));
  await pg.fill('#en-data',''); await pg.locator('#en-data').pressSequentially('24072000'); await pg.locator('#en-hora').fill(''); await pg.locator('#en-hora').pressSequentially('2300');
  await pg.locator('#en-cidade').click(); await pg.locator('#en-cidade').pressSequentially('pouso al'); await pg.keyboard.press('Enter'); await pg.click('#en-ir'); await pg.waitForFunction(()=>document.body.dataset.tab==='hoje',null,{timeout:60000});
  const r=await pg.evaluate(()=>({asc:NATAL.asc,seita:NATAL.sect,tz:STATE.natal.place.tz,ano:Object.keys(STATE.rs).length})); ok(m+': data, hora e cidade dão o mapa certo',Math.abs(r.asc-15.84)<.05&&r.seita==='noturno'&&r.tz==='America/Sao_Paulo'&&r.ano>=26,JSON.stringify(r)); ok(m+': sem erro de página',!errs.length,errs.join(';')); await ctx.close(); } };
/* a versão nova fotografa tudo antes de gravar, e a fotografia não é trocada depois */
P.copia=async()=>{ const {pg,errs}=await abrir(b); await importar(pg);
  await pg.evaluate(()=>{localStorage.setItem('ag_events',JSON.stringify([{d:'2019-10-01',txt:'exemplo'}]));localStorage.setItem('agx_sexo_nativo','m');localStorage.removeItem('agx_versao');indexedDB.deleteDatabase('astrograph');});
  await pg.reload(); const copia=async()=>{for(let i=0;i<60;i++){if(await pg.evaluate(async()=>typeof cpLer==='function'&&!!(await cpLer())).catch(()=>false))return;await pg.waitForTimeout(200);}}; await copia(); const q=await pg.evaluate(async()=>(await cpLer()).quando); ok('cópia automática feita na primeira abertura',!!q);
  await pg.evaluate(()=>{localStorage.removeItem('agx_versao');localStorage.setItem('agx_sexo_nativo','f');}); await pg.reload(); await pg.waitForTimeout(1500);
  ok('a cópia não é sobrescrita',await pg.evaluate(async q=>{const c=await cpLer();return c.quando===q&&JSON.parse(c.texto).dados.agx_sexo_nativo==='m';},q));
  await pg.evaluate(()=>irPara('dados')); await pg.click('#bk-dob summary'); await pg.waitForSelector('#bk-avt'); await pg.click('#bk-avt'); await Promise.all([pg.waitForEvent('load'),pg.click('#bk-avt')]); await pg.waitForFunction(()=>typeof NATAL!=='undefined'&&NATAL);
  ok('voltar a ela devolve os dados',await pg.evaluate(()=>localStorage.agx_sexo_nativo==='m'&&JSON.parse(localStorage.ag_events)[0].txt==='exemplo')); ok('sem erro de página',!errs.length,errs.join(';')); };
/* cookies bloqueados: o navegador recusa a memória, e o app continua de pé */
P.bloqueada=async()=>{ const ctx=await b.newContext({viewport:{width:390,height:844},locale:'pt-BR',timezoneId:'America/Sao_Paulo'}), pg=await ctx.newPage(), E=[]; pg.on('pageerror',e=>E.push(e.message));
  await pg.addInitScript(()=>Object.defineProperty(window,'localStorage',{configurable:true,get(){throw new DOMException('bloqueada','SecurityError');}})); await pg.goto(BASE); await pg.waitForTimeout(700);
  ok('avisa que nada fica guardado',/bloqueada/.test(await pg.evaluate(()=>(document.getElementById('aviso')||{}).textContent||''))); await importar(pg); await pg.evaluate(()=>irPara('hoje')); await pg.waitForTimeout(400);
  ok('monta o mapa e abre Hoje',await pg.evaluate(()=>!!NATAL&&!!document.querySelector('#hoje-body h2'))); ok('trocar de escola avisa, e não apaga o mapa',await pg.evaluate(()=>escolaDefinir('nodos','meio')===false&&!!NATAL)); ok('sem erro de página',!E.length,E.join(';')); };
/* "nada sai do navegador": nenhum pedido a outro servidor */
P.externo=async()=>{ const {pg}=await abrir(b), casa=new URL(BASE).host, fora=new Set(); pg.on('request',r=>{const u=new URL(r.url());if(/^http/.test(u.protocol)&&u.host!==casa)fora.add(u.host);}); await pg.reload(); await importar(pg);
  for(const a of ['hoje','natal','tempo','rs','prob','sin','tipos','perfil','dados','config']){await pg.evaluate(a=>irPara(a),a);await pg.waitForTimeout(250);} ok('nenhum pedido a outro servidor',!fora.size,[...fora].join(', ')); };

/* letra que se lê: nas dez abas, nos dois níveis, no computador e no celular */
P.leitura=async()=>{ await Promise.all([['computador',{}],['celular',{w:390,h:844,mobile:true}]].map(async([m,o])=>{ const {ctx,pg,errs}=await abrir(b,o); await importar(pg); const ruim={letra:[],contraste:[],largura:[]};
  for(const tec of [false,true]){ await pg.evaluate(v=>{if(modoTecnico()!==v)document.querySelector('[data-nivtec]').click();},tec);
    for(const a of ['hoje','natal','tempo','rs','prob','sin','tipos','perfil','dados','config']){ await pg.evaluate(a=>irPara(a),a); await pg.waitForTimeout(a==='prob'?900:350);
      const r=await pg.evaluate(()=>{ const lum=c=>{const f=c.map(v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4);});return .2126*f[0]+.7152*f[1]+.0722*f[2];};
        const cor=s=>{const k=(s.match(/[\d.]+/g)||[0,0,0,0]).map(Number);return {c:k.slice(0,3),a:k[3]==null?1:k[3]};};
        const fundo=e=>{const st=[];for(let n=e;n;n=n.parentElement){const x=cor(getComputedStyle(n).backgroundColor);if(x.a>0){st.push(x);if(x.a>=1)break;}}let c=[20,17,14];for(const x of st.reverse())c=c.map((v,i)=>v*(1-x.a)+x.c[i]*x.a);return c;};
        const w=document.createTreeWalker(document.querySelector('.panel.on'),NodeFilter.SHOW_TEXT), L=[], C=[];
        while(w.nextNode()){ const t=w.currentNode.textContent.trim(), e=w.currentNode.parentElement; if(!t||!e||e.closest('svg')||!e.checkVisibility())continue; const s=getComputedStyle(e), px=parseFloat(s.fontSize); if(px<12)L.push(t.slice(0,24)+' '+px+'px');
          const c=cor(s.color), f=fundo(e), g=c.c.map((v,i)=>v*c.a+f[i]*(1-c.a)), A=lum(g), B=lum(f), k=(Math.max(A,B)+.05)/(Math.min(A,B)+.05); if(k<(px>=24||(px>=18.6&&+s.fontWeight>=700)?3:4.5))C.push(t.slice(0,24)+' '+k.toFixed(2)); }
        return {L,C,sobra:document.documentElement.scrollWidth-innerWidth}; });
      const onde=(tec?'técnico ':'')+a+': '; if(r.L.length)ruim.letra.push(onde+r.L.slice(0,2).join(', ')); if(r.C.length)ruim.contraste.push(onde+r.C.slice(0,2).join(', ')); if(r.sobra>0)ruim.largura.push(onde+r.sobra+'px'); } }
  ok(m+': nenhuma letra abaixo de 12px',!ruim.letra.length,ruim.letra.join(' | ')); ok(m+': contraste mínimo em todo texto',!ruim.contraste.length,ruim.contraste.join(' | ')); ok(m+': nada sai da largura da tela',!ruim.largura.length,ruim.largura.join(' | ')); ok(m+': sem erro de página',!errs.length,errs.join(';')); await ctx.close(); })); };

const nomes=process.argv[2]?[process.argv[2]]:Object.keys(P), fila=[...nomes];
await Promise.all([1,2,3].map(async()=>{ while(fila.length){ const n=fila.shift(); try{ await P[n](); }catch(e){ ok(n+': parou no meio',false,e.message); } } }));
await b.close(); fs.rmSync(T,{recursive:true,force:true});
console.log('\n'+feitas+' testes · '+falhas+' falhas'); process.exit(falhas?1:0);
