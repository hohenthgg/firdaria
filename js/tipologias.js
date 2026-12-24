/* ============================================================
   TIPOLOGIAS.JS — a aba extensa de tipologias.

   Monta a aba: primeiro as seis seções da camada tipológica nova
   (tip-ui.js), depois Eneagrama, DISC, Socoa e o Guia, que continuam
   aqui com a sua estrutura própria.

   MBTI e Sociônica NÃO são montados neste arquivo: têm módulos de
   definição, de inferência e de apresentação próprios, justamente
   para não voltarem a depender da conversão de eixos que existia aqui.
   Fontes estruturais desta aba: Palmer e Pietrak (Eneagrama),
   Marston (DISC), Michel de Socoa (tipos planetários).
   ============================================================ */
let TP_TAB='visao';



/* ---------- helpers ---------- */
function tpY(){
  try{
    const A=(typeof allAxes==='function')?allAxes():null;
    return (typeof typology==='function'&&A&&A.length)?typology(A):null;
  }catch(e){return null;}
}
const tpSec=(t,c)=>'<details class="dob"><summary>'+t+'</summary><div class="tps">'+c+'</div></details>';
const tpNote='<p class="pf-aviso">Estimativa derivada do padrão global do mapa (48 eixos) — aproximação auditável, nunca diagnóstico. O tipo verdadeiro se confirma por observação.</p>';

/* ============ MBTI e Sociônica ============
   As duas seções antigas foram substituídas pela camada tipológica
   nova (tip-ui.js), em seis seções: Visão geral, Funções e elementos,
   Hipóteses, Comparação entre sistemas, Refinar com respostas e
   Fontes e método. A estimativa deixou de vir de uma conversão de
   eixos em letras e passa a ser uma ordenação de estruturas completas,
   com o que a sustenta e o que a contraria declarados.
   ======================================================= */

/* ============ ENEAGRAMA ============ */
function tpENN(){
  const Y=tpY(); let h='';
  if(Y&&typeof perfilENN==='function')h+=perfilENN(Y);
  h+=tpSec('O que o Eneagrama descreve',
    '<div class="tpx"><b>Motivação, não comportamento</b><p>O Eneagrama não classifica o que você faz, mas POR QUE faz: nove padrões de atenção que se formaram como defesa na infância. Dois tipos podem agir igual por motivos opostos — o tipo é o motivo.</p></div>'
    +'<div class="tpx"><b>Padrão de atenção</b><p>Cada tipo tem um foco involuntário (Palmer): o 1 nota o erro, o 2 nota a necessidade alheia, o 6 nota o risco. O que a atenção seleciona vira o mundo em que a pessoa vive.</p></div>'
    +'<div class="tpx"><b>Essência × personalidade</b><p>A personalidade é a estratégia que substituiu uma qualidade essencial perdida; o trabalho do sistema é reconhecer a estratégia em ato e afrouxá-la.</p></div>');
  const KG=(typeof TIPO_KG!=='undefined')?TIPO_KG:null;
  if(KG){
    h+=tpSec('As três tríades',KG.triads.map(t=>{
      const tt={'triad:gut':'Instintiva (8·9·1) — a emoção de fundo é a RAIVA: contra o mundo (8), adormecida (9) ou voltada para dentro como crítica (1).',
        'triad:heart':'Da imagem (2·3·4) — a emoção de fundo é a VERGONHA: o valor próprio depende da imagem refletida no outro.',
        'triad:head':'Do medo (5·6·7) — a emoção de fundo é o MEDO: recolher-se (5), antecipar (6) ou fugir para o agradável (7).'}[t.id];
      return '<div class="tpx"><b>'+t.name.replace(/ \/ .*Triad/,'')+'</b><p>'+(tt||t.core_emotion)+'</p></div>';}).join(''));
    h+=tpSec('Os nove pontos, um a um',KG.etypes.map(e=>{
      const n=e.number, D=(typeof ENN!=='undefined')?ENN[n]:null;
      const I=(typeof ENN_INT!=='undefined')?ENN_INT[n]:null;
      let corpo='';
      if(D)corpo='<p>'+D.frase+'</p>'
        +'<p class="tpq3">Motivação: '+D.motivacao+' · medo básico: '+D.medo+' · desejo: '+D.desejo
        +'.<br>Atenção presa em: '+D.atencao+'.<br>Defesa característica: '+D.defesa
        +'.<br>Paixão: '+D.paixao+' → virtude: '+D.virtude
        +(I?('.<br>Setas: sob estresse escorrega para o '+I[1]+'; em segurança colhe do '+I[0]):'')+'.</p>';
      else corpo='<p>'+e.preoccupations+'</p>';
      return '<div class="tpx"><b>'+n+' · '+(typeof ENN_NOME!=='undefined'?ENN_NOME[n]:e.palmer_name)
        +' <i>('+e.palmer_name+', Palmer)</i></b>'+corpo+'</div>';}).join(''));
  }
  h+=tpSec('Asas e setas',
    '<div class="tpx"><b>Asas</b><p>Os vizinhos do seu ponto no círculo temperam o tipo (um 9 asa 8 é mais firme; asa 1, mais exigente).</p></div>'
    +'<div class="tpx"><b>Setas — estresse e segurança</b><p>Sob pressão, cada tipo escorrega para o comportamento de um ponto específico; em segurança, colhe as qualidades de outro. As setas mapeiam esses dois caminhos e explicam por que a mesma pessoa parece dois tipos em fases diferentes.</p></div>');
  return h;
}


/* ============ DISC ============ */
const DISC_FATORES=[
  ['D','Dominância','como você lida com problemas e desafios.','Percebe-se mais forte que um ambiente hostil: avança. Direto, competitivo, decidido; motiva-se por desafio e controle; medo de fundo: ser usado, perder o comando. Sob pressão vira impaciência e imposição; em equipe, precisa de resultado à vista e detesta microgestão.'],
  ['I','Influência','como você lida com pessoas e persuasão.','Percebe-se mais forte que um ambiente favorável: encanta. Comunicativo, entusiasmado, otimista; motiva-se por reconhecimento e novidade; medo de fundo: rejeição social. Sob pressão vira dispersão e promessa demais; em equipe, precisa de palco e de gente, e sofre no trabalho solitário.'],
  ['S','Estabilidade','como você lida com ritmo e mudança.','Percebe-se mais fraco que um ambiente favorável: coopera. Constante, paciente, leal, bom ouvinte; motiva-se por segurança e harmonia; medo de fundo: perda da estabilidade. Sob pressão vira resistência passiva a qualquer mudança; em equipe, é quem sustenta o combinado — e quem menos avisa quando está sobrecarregado.'],
  ['C','Conformidade','como você lida com regras, método e qualidade.','Percebe-se mais fraco que um ambiente hostil: protege-se pela precisão. Criterioso, analítico, exigente consigo; motiva-se por fazer certo; medo de fundo: a crítica ao próprio trabalho. Sob pressão vira perfeccionismo paralisante; em equipe, é o controle de qualidade — e o gargalo, quando o padrão vira fim.']];
const DISC_DE_HUMOR={'colérico':'D','sanguíneo':'I','fleumático':'S','melancólico':'C'};
function discFiguraSVG(f1,f2){
  /* linhas: mais forte (cima) e mais fraco; colunas: hostil e favorável */
  const Q=[['D','Dominância',0,0],['I','Influência',1,0],['C','Conformidade',0,1],['S','Estabilidade',1,1]];
  return '<svg class="tdiag" viewBox="0 0 420 420" role="img" aria-label="os quatro fatores do DISC">'
    +Q.map(([k,n,c,l])=>{const x=34+c*180, y=34+l*180, on=k===f1, meio=k===f2&&f2!==f1;
      return '<rect x="'+x+'" y="'+y+'" width="172" height="172" rx="12" fill="'+(on?'#D63A30':meio?'rgba(214,58,48,.22)':'none')+'" stroke="'+(on?'#D63A30':meio?'#F0705F':'rgba(239,229,208,.26)')+'"/>'
        +'<text x="'+(x+86)+'" y="'+(y+92)+'" text-anchor="middle" font-size="46" font-family="Cormorant Garamond" font-weight="600" fill="'+(on||meio?'#FBF5E6':'#CBBFA8')+'">'+k+'</text>'
        +'<text x="'+(x+86)+'" y="'+(y+124)+'" text-anchor="middle" font-size="16" fill="'+(on?'#FBF5E6':'#CBBFA8')+'">'+n+'</text>';}).join('')
    +'<g font-size="15" fill="#A99D88" text-anchor="middle"><text x="120" y="22">ambiente hostil</text><text x="300" y="22">ambiente favorável</text>'
    +'<text transform="translate(20 120) rotate(-90)">mais forte</text><text transform="translate(20 300) rotate(-90)">mais fraco</text></g></svg>';
}
function tpDISC(){
  let est='';
  try{
    const T=(typeof temperEngine==='function')?temperEngine():null;
    if(T){
      const f1=DISC_DE_HUMOR[T.humor], f2=DISC_DE_HUMOR[T.secundario];
      const F1=DISC_FATORES.find(x=>x[0]===f1), F2=DISC_FATORES.find(x=>x[0]===f2);
      est='<div class="rs-top tq"><div>'
        +'<p class="tp-lead">O seu mapa sugere um perfil de <em>'+F1[1].toLowerCase()+'</em>'+(f2&&f2!==f1?(', com '+F2[1].toLowerCase()):'')+'.</p>'
        +'<p>'+F1[3]+'</p>'
        +'<p class="tq-conf2"><b>De onde vem.</b> Do temperamento: '+T.humor+(T.secundario?(', com fundo '+T.secundario):'')
        +'. A correspondência é colérico com D, sanguíneo com I, fleumático com S e melancólico com C. É uma estimativa: a observação confirma ou desmente.</p>'
        +'</div><figure class="nt-roda">'+discFiguraSVG(f1,f2)+'<figcaption>Duas perguntas: o ambiente me ajuda ou me resiste? Eu me sinto mais forte ou mais fraco que ele?</figcaption></figure></div>';
    }
  }catch(e){}
  return est
    +tpSec('O que o DISC mede',
      '<p class="tpq2">O DISC (William Marston, 1928) não é um sistema de tipos profundos: descreve o COMPORTAMENTO observável em dois eixos — você se percebe mais forte ou mais fraco que o ambiente? o ambiente lhe parece favorável ou hostil? Do cruzamento saem quatro fatores, e todo perfil é uma mistura com um ou dois dominantes.</p>')
    +tpSec('Os quatro fatores, um a um',DISC_FATORES.map(([s,n,d,deep])=>
      '<div class="tpx"><b>'+s+' — '+n+'</b><p class="tpq3">'+d+'</p><p>'+deep+'</p></div>').join(''))
    +tpSec('Como ler um perfil DISC',
      '<p class="tpq2">Fator alto não é qualidade nem defeito: é a resposta automática sob pressão. O par dominante descreve o estilo (um D/C decide rápido e cobra método; um I/S acolhe e mantém). O DISC funciona bem para trabalho e comunicação — e nada além disso: motivação profunda é assunto do Eneagrama, estrutura cognitiva é assunto de Jung.</p>');
}

/* ============ SOCOA — os sete tipos planetários ============ */
const SOCOA={
  sun:{n:'Solar',d:'O tipo do centro: consciência clara, necessidade de irradiar e de ser visto. Generoso e cerimonioso, organiza a vida como uma corte em torno do próprio coração. Vício da soberba; virtude da magnanimidade. Quando falha, vira teatralidade vazia; quando acerta, dá o chefe natural que ilumina sem esmagar.'},
  moon:{n:'Lunar',d:'O tipo mais próximo da matéria-prima plástica: retém todas as impressões, e por isso a memória e a imaginação são suas faculdades-mestras. Sereno, fatalista, algo melancólico; prazer e dor difusos pelo corpo inteiro. Vício da preguiça — mas uma preguiça habitada de poesia e de mistério; virtude da fé, que o faz poeta religioso, profeta ou místico. É o tipo das multidões que obedecem ao ambiente e se resignam.'},
  mercury:{n:'Mercuriano','d':'O intermediário: nervoso, rápido, curioso, verbal. Vive de trocas — palavras, mercadorias, ideias — e a agilidade mental é ao mesmo tempo seu dom e sua tentação (a astúcia, a mentira leve). No alto, dá o intérprete, o cientista, o escritor; no baixo, o trapaceiro charmoso.'},
  venus:{n:'Venusiano','d':'O tipo do apego: liga-se aos bens naturais e sobrenaturais, dos artistas aos religiosos; faz do sentimento o centro da vida. Doçura, gosto, necessidade de agradar e de ser amado. Vício da luxúria ou da complacência; virtude da caridade que embeleza o que toca.'},
  mars:{n:'Marciano','d':'A pulsão vital com sua energia e temeridade: audaz, intrépido, não suporta contenção — a independência é princípio, nem que seja para a errância sem fim. Violento e apaixonado, é também generoso e cavaleiresco, comovido por toda fraqueza a que possa emprestar o braço. Vício da cólera vermelha, que explode e serena; no polo passivo (Escorpião), vira o inquisidor que tortura consciências.'},
  jupiter:{n:'Jupiteriano','d':'O tipo da ordem e da expansão social: jovial, confiante, organizador, feito para a função pública, o direito e a prosperidade. Precisa de reconhecimento institucional. Vício da gula e da vaidade das honras; virtude da justiça que distribui e protege.'},
  saturn:{n:'Saturnino','d':'O tipo da profundidade e do tempo: lento, retido, concentrado, desconfiado do imediato. Envelhece cedo por dentro e amadurece o que os outros abandonam. Vício da avareza e da tristeza; virtude da prudência e da contemplação — no alto, dá o sábio e o asceta; no baixo, o solitário amargo.'}
};
function tpSOCOA(){
  let est='';
  try{
    const lord=(typeof lordOfGeniture==='function')?lordOfGeniture():null;
    const asc=(typeof NATAL!=='undefined'&&NATAL)?NATAL.rulers[1]:null;
    if(lord){
      const t=SOCOA[lord];
      
      est='<div class="rs-top tq"><div>'
        +'<p class="tp-lead">O seu tipo planetário é o <em>'+t.n.toLowerCase()+'</em>.</p>'
        +'<p>'+t.d+'</p>'
        +(asc&&asc!==lord?('<p class="tq-som">Em segundo plano, o '+SOCOA[asc].n.toLowerCase()+': '+PT_NAME[asc]+' é o regente do Ascendente.</p>'):'')
        +'<p class="tq-conf2"><b>De onde vem.</b> '+(lord==='moon'?'A Lua':lord==='sun'?'O Sol':PT_NAME[lord])+' é o Senhor da Genitura, o planeta com mais força neste mapa. É uma estimativa: a observação confirma ou desmente.</p>'
        +'</div><figure class="nt-roda">'+rodaSVG({asc:NATAL.asc,mc:NATAL.mc,cusps:NATAL.cusps,pts:NATAL.pts,sel:lord,toque:false,titulo:'o seu mapa, com o planeta dominante aceso'})+'</figure></div>';
    }
  }catch(e){}
  return est
    +tpSec('A tipologia de Michel de Socoa',
      '<p class="tpq2">Em <i>Bases de l’astrologie individuelle — Typologie et caractères</i>, Socoa sustenta que a tipologia tradicional se baseia nos SETE PLANETAS, não nos doze signos: os signos são qualidades virtuais que só entram em ação pelas planetas («a presença prima sobre a dominação»). O tipo de um indivíduo é o planeta dominante do seu céu; cada tipo carrega um vício familiar e uma virtude polar — a mesma força, caída ou realizada.</p>')
    +tpSec('Os sete tipos planetários',Object.entries(SOCOA).map(([k,t])=>
      '<div class="tpx"><b>'+(PT_GLYPH[k]||'')+'︎ '+t.n+'</b><p>'+t.d+'</p></div>').join(''))
    +tpSec('Como o app determina o tipo',
      '<p class="tpq2">O dominante é aproximado pelo Senhor da Genitura (o planeta de maior força essencial e acidental no mapa), com o regente do Ascendente como tipo secundário — o mesmo espírito da «dominante planetária» de Socoa e de Barbault. Tipos mistos são a regra, não a exceção.</p>');
}

/* ---------- render ---------- */
/* A aba abre pelas seis seções da camada tipológica (tip-ui.js). Os
   demais sistemas — Eneagrama, DISC, Socoa — e o Guia continuam
   acessíveis, na segunda faixa, sem perder nada do que havia. */
const TP_TABS=(typeof TIP_SECOES!=='undefined'?TIP_SECOES.map(x=>[x[0],x[1]]):[])
  .concat([['enn','Eneagrama'],['disc','DISC'],['socoa','Socoa'],['guia','Guia']]);
/* Rótulo curto para telemóvel. O nome completo continua a ser o do
   desktop e o do cabeçalho de cada seção — aqui só se encurta a FICHA,
   porque “Comparação entre sistemas” sozinha ocupava uma fila inteira
   num ecrã de 390px e empurrava o conteúdo para fora da vista. A troca
   é por CSS: as duas versões são emitidas e a largura decide qual se
   mostra, de modo que o leitor de ecrã lê sempre uma só. */
const TP_CURTO={
  funcoes:'Funções',
  comparacao:'Comparação',
  refinar:'Refinar',
  fontes:'Fontes'
};
const TP_PRINCIPAIS=(typeof TIP_SECOES!=='undefined'?TIP_SECOES.length:0);
function tpSecao(id){
  const S=(typeof TIP_SECOES!=='undefined')?TIP_SECOES.find(x=>x[0]===id):null;
  try{return S?S[2]():'';}catch(e){console.error('tipologias',e);return '<p class="note">Não foi possível montar esta seção.</p>';}
}
const tpEhDobra=id=>typeof TIP_DOBRAS!=='undefined'&&TIP_DOBRAS.some(x=>x[0]===id);
function tpRender(id){
  const outros={enn:tpENN,disc:tpDISC,socoa:tpSOCOA,guia:tpGUIA};
  return outros[id]?outros[id]():tpSecao('visao');
}
/* Cinco fichas, uma por sistema. As partes do MBTI e da Sociônica são
   dobras dentro da primeira (TIP_DOBRAS). */
const TP_FICHAS=[['visao','MBTI e Sociônica'],['enn','Eneagrama'],['disc','DISC'],['socoa','Socoa'],['guia','Guia']];
function renderTipos(){
  const bar=$('tp-tabs'), body=$('tp-body'); if(!bar||!body)return;
  if(tpEhDobra(TP_TAB)){TIP_ABERTAS.add(TP_TAB);TP_TAB='visao';}
  if(!TP_FICHAS.some(x=>x[0]===TP_TAB))TP_TAB='visao';
  bar.className='nchips tp-tabs'; bar.setAttribute('role','group'); bar.setAttribute('aria-label','sistema de tipologia');
  bar.innerHTML=TP_FICHAS.map(([id,lab])=>'<button class="nchip tp-tab'+(TP_TAB===id?' on':'')+'" aria-pressed="'+(TP_TAB===id)+'" data-tptab="'+id+'">'+lab+'</button>').join('');
  try{
    body.innerHTML=tpRender(TP_TAB);
  }catch(e){console.error('tipologias',e);body.innerHTML='<p class="note">Não foi possível montar esta seção.</p>';}
}
/* abre uma dobra e leva até ela */
function tpAbrir(id){
  TP_TAB=id; renderTipos();
  const d=document.querySelector('[data-tipdob="'+id+'"]'); if(d)d.scrollIntoView({behavior:'smooth',block:'start'});
}
function bindTipos(){
  const w=$('p-tipos'); if(!w)return;
  /* a dobra só monta o conteúdo quando é aberta */
  w.addEventListener('toggle',e=>{
    const d=e.target, id=d.dataset&&d.dataset.tipdob; if(!id)return;
    if(!d.open){TIP_ABERTAS.delete(id);return;}
    TIP_ABERTAS.add(id); const c=d.lastElementChild; if(!c.innerHTML)c.innerHTML=tpSecao(id);
  },true);
  w.addEventListener('click',e=>{
    const b=e.target.closest&&e.target.closest('button[data-tptab]');
    if(b){TP_TAB=b.dataset.tptab;renderTipos();window.scrollTo({top:0,behavior:'instant'});}
    const g=e.target.closest&&e.target.closest('[data-tpg]');
    if(g){TP_G=g.dataset.tpg;renderTipos();
      const a=document.querySelector('.gu-nav');
      if(a)a.scrollIntoView({behavior:'smooth',block:'start'});}
    /* ---- camada tipológica nova ---- */
    const sec=e.target.closest&&e.target.closest('[data-tipsec]');
    if(sec){tpAbrir(sec.dataset.tipsec);return;}
    const fn=e.target.closest&&e.target.closest('[data-tipfn]');
    if(fn){
      const v=fn.dataset.tipfn;
      TIP_SEL=v||null; TIP_SEL_SIS=v?(fn.dataset.tipsis||'mbti'):null;
      renderTipos();
      if(v){const d=document.querySelector('.tip-det');
            if(d)d.scrollIntoView({behavior:'smooth',block:'start'});}
      return;}
    const q=e.target.closest&&e.target.closest('[data-tipq]');
    if(q){autoResponder(q.dataset.tipq,q.dataset.tipv);renderTipos();return;}
    const dc=e.target.closest&&e.target.closest('[data-tipdecl]');
    if(dc){
      const m=$('tip-decl-mbti'), so=$('tip-decl-soc');
      autoTipoDeclarado('mbti',m?m.value.trim().toUpperCase():'');
      autoTipoDeclarado('socionica',so?so.value.trim().toUpperCase():'');
      renderTipos();return;}
  });
}
