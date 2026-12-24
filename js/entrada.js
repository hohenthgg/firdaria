/* ============================================================
   ENTRADA.JS — montar o mapa com data, hora e cidade.

   Antes, o único caminho era colar um link do Aspectarian (com data em
   UTC e latitude em graus decimais) ou o texto de um mapa pronto. Quem
   só sabia a própria data, hora e cidade não tinha por onde entrar.

   Aqui a pessoa informa o que sabe. A cidade traz latitude, longitude e
   fuso (lista local, js/cidades.js: nada sai do navegador), e o horário
   de verão da época vem da base de fusos do próprio navegador. Daí em
   diante é o mesmo motor de sempre: importAspectarian().
   ============================================================ */
const enNorm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
  .replace(/[^a-z0-9 ]+/g,' ').replace(/\s+/g,' ').trim();
/* a base traz os nomes em inglês: aqui, os que têm nome corrente em português.
   O nome original continua valendo na busca */
const EN_CIDADE_PT={'Lisbon|PT':'Lisboa','London|GB':'Londres','New York City|US':'Nova York','Rome|IT':'Roma','Moscow|RU':'Moscou','Beijing|CN':'Pequim','Tokyo|JP':'Tóquio','Milan|IT':'Milão','Turin|IT':'Turim','Naples|IT':'Nápoles','Florence|IT':'Florença','Genoa|IT':'Gênova','Bologna|IT':'Bolonha','Vienna|AT':'Viena','Prague|CZ':'Praga','Warsaw|PL':'Varsóvia','Athens|GR':'Atenas','Berlin|DE':'Berlim','Munich|DE':'Munique','Hamburg|DE':'Hamburgo','Köln|DE':'Colônia','Nürnberg|DE':'Nuremberg','Frankfurt am Main|DE':'Frankfurt','Brussels|BE':'Bruxelas','Amsterdam|NL':'Amsterdã','The Hague|NL':'Haia','Rotterdam|NL':'Roterdã','Copenhagen|DK':'Copenhague','Stockholm|SE':'Estocolmo','Helsinki|FI':'Helsinque','Edinburgh|GB':'Edimburgo','Marseille|FR':'Marselha','Strasbourg|FR':'Estrasburgo','Zürich|CH':'Zurique','Basel|CH':'Basileia','Madrid|ES':'Madri','Sevilla|ES':'Sevilha','Zaragoza|ES':'Saragoça','Valencia|ES':'Valência','Mexico City|MX':'Cidade do México','Montevideo|UY':'Montevidéu','Asunción|PY':'Assunção','Havana|CU':'Havana','Philadelphia|US':'Filadélfia','Washington, D.C.|US':'Washington','Montréal|CA':'Montreal','Québec|CA':'Quebec','Cairo|EG':'Cairo','Jerusalem|IL':'Jerusalém','Damascus|SY':'Damasco','Baghdad|IQ':'Bagdá','Tehran|IR':'Teerã','Istanbul|TR':'Istambul','Ankara|TR':'Ancara','Kyiv|UA':'Kiev','Bucharest|RO':'Bucareste','Budapest|HU':'Budapeste','Belgrade|RS':'Belgrado','Seoul|KR':'Seul','Singapore|SG':'Singapura','Shanghai|CN':'Xangai','Delhi|IN':'Délhi','Mumbai|IN':'Mumbai','Cape Town|ZA':'Cidade do Cabo','Johannesburg|ZA':'Joanesburgo','Riyadh|SA':'Riad','Mecca|SA':'Meca','Tunis|TN':'Túnis','Algiers|DZ':'Argel','Saint Petersburg|RU':'São Petersburgo','Kyoto|JP':'Quioto'};
function enTraduz(){ if(typeof CIDADES==='undefined'||CIDADES.pt)return; CIDADES.pt=true;
  CIDADES.forEach(c=>{const n=EN_CIDADE_PT[c[0]+'|'+c[1]]; if(n&&n!==c[0]&&/^(?!America\/(Sao_Paulo|Bahia|Fortaleza|Recife|Maceio|Belem|Manaus|Cuiaba))/.test(CIDADES_TZ[c[4]])){c[5]=c[0];c[0]=n;}}); }
let EN_IDX=null;
function enBuscar(q,max){
  if(typeof CIDADES==='undefined')return [];
  enTraduz(); if(!EN_IDX)EN_IDX=CIDADES.map(c=>enNorm(c[0])+' '+enNorm(c[1])+(c[5]?' '+enNorm(c[5]):''));
  const outro=i=>CIDADES[i][5]&&enNorm(CIDADES[i][5]).indexOf(enNorm(q))===0;
  const n=enNorm(q); if(n.length<2)return [];
  const ini=[],meio=[];
  for(let i=0;i<EN_IDX.length&&ini.length<max;i++){
    const p=EN_IDX[i].indexOf(n);
    if(p===0||(p>0&&outro(i)))ini.push(CIDADES[i]); else if(p>0&&EN_IDX[i][p-1]===' '&&meio.length<max)meio.push(CIDADES[i]);
  }
  return ini.concat(meio).slice(0,max);
}
/* cidade da lista mais próxima de um ponto (até uns 300 km): serve para achar
   o fuso quando o link não o traz */
function cidadePerto(lat,lon){
  if(typeof CIDADES==='undefined')return null;
  enTraduz(); let m=null,d=9; const c0=Math.cos(lat*Math.PI/180);
  CIDADES.forEach(c=>{const x=(c[2]-lat)**2+(wrap180(c[3]-lon)*c0)**2; if(x<d){d=x;m=c;}});
  return m?{nome:m[0],tz:CIDADES_TZ[m[4]]}:null;
}
const enPais=u=>{try{return new Intl.DisplayNames(['pt-BR'],{type:'region'}).of(u);}catch(e){return u;}};
/* as siglas AL, AR, MA, PA, SC, SE… também são países: quem decide é o fuso */
const enRotulo=c=>{const br=/^America\/(Sao_Paulo|Bahia|Fortaleza|Recife|Maceio|Belem|Santarem|Manaus|Cuiaba|Campo_Grande|Porto_Velho|Boa_Vista|Rio_Branco|Eirunepe|Araguaina|Noronha)$/.test(CIDADES_TZ[c[4]]);
  return br?c[1]:enPais(c[1]);};
const enFusoPt=n=>{const k=Object.keys(EN_CIDADE_PT).find(k=>k.split('|')[0]===n);return k?EN_CIDADE_PT[k]:({'New York':'Nova York','Azores':'Açores'})[n]||n;};
const enFusoNome=tz=>enFusoPt(tz.split('/').pop().replace(/_/g,' ')).replace('Sao Paulo','São Paulo').replace('Maceio','Maceió')
  .replace('Belem','Belém').replace('Cuiaba','Cuiabá').replace('Araguaina','Araguaína');
function enDesloc(tz,ms){return (typeof fusoOffsetMs==='function')?fusoOffsetMs(tz,ms)/3600000:0;}
function enUTC(h){const s=h<0?'−':'+',a=Math.abs(h),m=Math.round((a%1)*60);return 'UTC'+s+Math.floor(a)+(m?':'+String(m).padStart(2,'0'):'');}

/* data e hora são digitadas (o calendário nativo faz rolar décadas até o
   ano de nascimento e muda de formato conforme o idioma do aparelho) */
function enMascara(el,sep,cortes){
  const d=el.value.replace(/\D/g,'').slice(0,sep==='/'?8:4); let o=d.slice(0,cortes[0]);
  if(d.length>cortes[0])o+=sep+d.slice(cortes[0],cortes[1]);
  if(cortes[2]&&d.length>cortes[1])o+=sep+d.slice(cortes[1],cortes[2]);
  el.value=o;
}

/* O formulário é um só; aparece duas vezes: no próprio mapa ("en") e no da
   segunda pessoa, na Sinastria ("eb"). o.montar recebe o que a pessoa disse,
   já com latitude, longitude e fuso, e devolve uma promessa. */
function entradaCriar(pre,o){
  const g=n=>document.getElementById(pre+'-'+n), v=n=>g(n).value.trim();
  const E={cidade:null,op:[],ix:-1};
  const data=()=>{ const m=/^(\d{2})\/(\d{2})\/(\d{4})$/.exec(v('data')); if(!m)return null;
    const d=+m[1],me=+m[2],y=+m[3], t=new Date(Date.UTC(y,me-1,d));
    return (y>=1800&&y<=2100&&t.getUTCMonth()===me-1&&t.getUTCDate()===d)?m[3]+'-'+m[2]+'-'+m[1]:null; };
  const hora=()=>{ const m=/^(\d{1,2}):?(\d{2})$/.exec(v('hora'));
    return (m&&+m[1]<24&&+m[2]<60)?m[1].padStart(2,'0')+':'+m[2]:null; };
  const lugar=()=>{ const la=parseFloat(v('lat')), lo=parseFloat(v('lon'));
    /* coordenada sem fuso: vale o da cidade mais próxima da lista, e a tela
       diz qual é. Sem cidade perto, pergunta: assumir São Paulo dava
       Ascendente em Gêmeos a quem nasceu em Lisboa com Peixes */
    if(isFinite(la)&&isFinite(lo)){ const t=v('tz'), perto=t?null:cidadePerto(la,lo);
      return {lat:la,lon:lo,tz:t?(fusoValido(t)?t:null):(perto?perto.tz:null),perto:perto?perto.nome:'',digitado:true}; }
    return E.cidade?{lat:E.cidade[2],lon:E.cidade[3],tz:CIDADES_TZ[E.cidade[4]]}:null; };
  /* com os três dados, a roda aparece ao lado antes mesmo de confirmar */
  const previa=()=>{
    const el=g('prev'); if(!el)return;
    const d=data(),h=hora(),P=lugar(); let ch=null;
    if(d&&h&&P&&P.tz){ try{ch=computeChart(localToUTC(d+'T'+h,P.tz),P.lat,P.lon);}catch(e){} }
    if(!ch){ el.innerHTML=rodaVazia(); el.classList.remove('cheia'); return; }
    const s=signOf(ch.asc);
    el.innerHTML=rodaSVG({asc:ch.asc,mc:ch.mc,cusps:ch.cusps,pts:ch.pts,toque:false,titulo:'prévia do mapa'})
      +'<p class="en-asc">Ascendente em '+SIGNS[s]+', '+rodaGrau(ch.asc)+'</p>';
    el.classList.add('cheia');
  };
  /* o que será usado no cálculo, dito antes de calcular */
  const confere=()=>{
    const el=g('conf'), P=lugar(), d=data(), h=hora(); previa();
    if(!P){el.textContent='';return;}
    if(!P.tz){el.textContent='Informe o fuso: não há cidade da lista perto dessas coordenadas.';return;}
    const tz=P.tz, onde=P.digitado&&P.perto?' (o da cidade mais próxima, '+P.perto+')':'';
    if(!d||!h){el.textContent='Fuso de '+enFusoNome(tz)+onde+'.';return;}
    const u=localToUTC(d+'T'+h,tz).getTime(), y=+d.slice(0,4);
    const agora=enDesloc(tz,u), base=Math.min(enDesloc(tz,Date.UTC(y,0,1)),enDesloc(tz,Date.UTC(y,6,1)));
    el.innerHTML='Fuso de '+enFusoNome(tz)+onde+', '+enUTC(agora)+' nessa data: '
      +(agora>base?'<b>havia horário de verão</b>, já descontado.':'sem horário de verão.');
  };
  const escolher=c=>{ const l=g('lista'); E.cidade=c; g('cidade').value=c[0]+', '+enRotulo(c);
    l.hidden=true; l.innerHTML=''; g('cidade').setAttribute('aria-expanded','false'); confere(); };
  const listar=()=>{ const i=g('cidade'), l=g('lista'); E.cidade=null; confere();
    const r=enBuscar(i.value,6); E.op=r; E.ix=r.length?0:-1;
    l.innerHTML=r.map((c,k)=>'<li role="option" id="'+pre+'-op'+k+'" data-k="'+k+'" aria-selected="'+(k===0)+'"><b>'+c[0]+'</b> '+enRotulo(c)+'</li>').join('')
      ||(enNorm(i.value).length>2?'<li class="en-nada">Não está na lista. Use a cidade maior mais próxima ou informe as coordenadas abaixo.</li>':'');
    l.hidden=!l.innerHTML; i.setAttribute('aria-expanded',String(!l.hidden)); };
  const montar=ev=>{
    ev.preventDefault();
    const st=g('st'), bt=g('ir');
    const erro=(n,t)=>{st.textContent=t; st.className='en-st erro en-n'; g(n).focus(); g(n).setAttribute('aria-invalid','true');};
    ['data','hora','cidade','tz'].forEach(n=>g(n).removeAttribute('aria-invalid'));
    const dt=data(), hr=hora(), P=lugar();
    if(!dt)return erro('data',v('data')?'Essa data não existe. Escreva dia, mês e ano: 24/07/2000.':'Falta a data de nascimento.');
    if(!hr)return erro('hora',v('hora')?'Escreva a hora de 00:00 a 23:59.':'Falta a hora. Sem ela não há Ascendente nem casas: ela costuma estar na certidão.');
    if(!P)return erro('cidade','Escolha a cidade na lista.');
    if(!P.tz)return erro('tz',v('tz')?'Esse fuso não existe. Escreva como Europe/Lisbon ou America/Manaus.':'Diga o fuso dessas coordenadas, por exemplo Europe/Lisbon.');
    st.className='en-st en-n'; st.textContent=o.andamento; bt.disabled=true;
    setTimeout(()=>Promise.resolve().then(()=>o.montar({data:dt,hora:hr,nome:v('nome'),...P}))
      .then(()=>{st.textContent='';},e=>{st.className='en-st erro en-n';st.textContent='Não consegui montar o mapa: '+(e&&e.message||e);})
      .then(()=>{bt.disabled=false;}),20);
  };
  const c=(cl,n,rot,attr)=>'<div class="en-c'+cl+'"><label for="'+pre+'-'+n+'">'+rot+'</label><input id="'+pre+'-'+n+'" '+attr+'></div>';
  const html=()=>'<div class="en-g"><form class="en" id="'+pre+'-form" autocomplete="off" novalidate>'
    +c(' en-n','nome','Nome <i>opcional</i>','type="text" maxlength="40"')
    +c('','data','Data de nascimento','type="text" inputmode="numeric" placeholder="dd/mm/aaaa" maxlength="10"')
    +c('','hora','Hora','type="text" inputmode="numeric" placeholder="hh:mm" maxlength="5"')
    +'<div class="en-c en-n en-cid"><label for="'+pre+'-cidade">Cidade</label><input id="'+pre+'-cidade" type="text" role="combobox" aria-expanded="false" aria-controls="'+pre+'-lista" aria-autocomplete="list" placeholder="Comece a digitar">'
      +'<ul id="'+pre+'-lista" role="listbox" hidden></ul><p class="en-conf" id="'+pre+'-conf" aria-live="polite"></p></div>'
    +'<details class="en-n en-mais"><summary>Informar coordenadas em vez da cidade</summary><div class="en-lin">'
      +c('','lat','Latitude','type="number" step="any" placeholder="sul é negativo"')
      +c('','lon','Longitude','type="number" step="any" placeholder="oeste é negativo"')
      +c(' en-n','tz','Fuso','type="text" placeholder="America/Sao_Paulo"')+'<p class="hj-nota en-n">Lista de cidades: GeoNames, licença CC BY 4.0.</p></div></details>'
    +'<button class="btn primary en-n" id="'+pre+'-ir" type="submit">'+o.botao+'</button>'
    +'<p class="en-st en-n" id="'+pre+'-st" role="status"></p></form>'
    +'<div class="en-prev" id="'+pre+'-prev" aria-live="polite"></div></div>';
  const ligar=()=>{
    const f=g('form'); if(!f||f.dataset.on)return; f.dataset.on='1';
    /* pelo botão, e não pelo envio: há janelas que bloqueiam o envio de formulário. Enter num campo aciona o botão */
    f.addEventListener('submit',e=>e.preventDefault()); g('ir').addEventListener('click',montar);
    /* corrigiu o campo: o aviso sai */
    f.addEventListener('input',e=>{const st=g('st');e.target.removeAttribute('aria-invalid');if(st.className.includes('erro')){st.className='en-st en-n';st.textContent='';}});
    const i=g('cidade'), l=g('lista');
    i.addEventListener('input',listar);
    i.addEventListener('keydown',e=>{ if(l.hidden||!E.op.length)return;
      if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();E.ix=(E.ix+(e.key==='ArrowDown'?1:-1)+E.op.length)%E.op.length;
        l.querySelectorAll('li').forEach((x,k)=>x.setAttribute('aria-selected',String(k===E.ix)));i.setAttribute('aria-activedescendant',pre+'-op'+E.ix);}
      else if(e.key==='Enter'&&!E.cidade){e.preventDefault();escolher(E.op[Math.max(0,E.ix)]);}
      else if(e.key==='Escape')l.hidden=true;});
    l.addEventListener('mousedown',e=>{const li=e.target.closest('[data-k]');if(li){e.preventDefault();escolher(E.op[+li.dataset.k]);}});
    i.addEventListener('blur',()=>setTimeout(()=>{l.hidden=true;if(!E.cidade&&E.op.length===1)escolher(E.op[0]);},120));
    const dt=g('data'), hr=g('hora');
    dt.addEventListener('input',()=>{enMascara(dt,'/',[2,4,8]);confere();if(data())hr.focus();});
    hr.addEventListener('input',()=>{enMascara(hr,':',[2,4]);confere();if(hora()&&hr.value.length===5&&!E.cidade)i.focus();});
    ['lat','lon','tz'].forEach(n=>g(n).addEventListener('change',confere));
    previa();
  };
  return {html,ligar,estado:E};
}

/* o próprio mapa: o mesmo motor da importação por link */
const ENTRADA_A=entradaCriar('en',{botao:'Montar o mapa',andamento:'Calculando o mapa e as revoluções…',montar:d=>new Promise((ok,falha)=>{
  const u=new URL('https://astrograph.local/'), q=u.searchParams, url=document.getElementById('imp-url');
  q.set('date',d.data+'T'+d.hora); q.set('lat',d.lat); q.set('long',d.lon); q.set('t',d.tz); q.set('name',d.nome||'Meu mapa');
  url.value=u.href; document.getElementById('imp-run').click();
  const t0=Date.now(), esp=setInterval(()=>{ const s=document.getElementById('imp-status').textContent;
    if(/^Mapa montado/.test(s)){clearInterval(esp);url.value='';irPara('hoje');ok();}
    else if(/^(erro|falha)/.test(s)||Date.now()-t0>90000){clearInterval(esp);falha(new Error(s));}},60);})});
/* a segunda pessoa: só o mapa natal, sem retornos */
const ENTRADA_B=entradaCriar('eb',{botao:'Comparar os dois mapas',andamento:'Calculando o mapa…',montar:d=>{
  const utc=localToUTC(d.data+'T'+d.hora,d.tz), ch=computeChart(utc,d.lat,d.lon);
  sinCarregarB(chartToText(ch),utc.toISOString(),d.nome||'Pessoa B',{lat:d.lat,lon:d.lon});}});
