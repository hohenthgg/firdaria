/* ============================================================
   TIPOLOGIA.JS — perfis completos e clicáveis de MBTI,
   Sociônica (Modelo A) e Eneagrama, montados a partir da
   estrutura de cada sistema — nunca listas de adjetivos.
   Sempre "tipologia estimada a partir do mapa", com a camada
   "como foi calculado" auditável.
   ============================================================ */

/* ---------------- MBTI e Sociônica: movidos ----------------
   As definições do MBTI (pilha funcional, frases e mal-entendidos)
   e as da Sociônica (Modelo A, elementos, posições) foram movidas
   para módulos próprios e independentes — tip-mbti.js e
   tip-socionica.js —, com a convenção adotada declarada, as fontes
   nomeadas e sem reaproveitar as definições de um sistema no outro.
   Este arquivo guarda agora apenas o Eneagrama.
   ---------------------------------------------------------------- */

/* ---------------- Eneagrama ---------------- */
const ENN={
 1:{frase:'Corrigir o mundo começando por si: viver acima de qualquer reprovação.',
    motivacao:'ser íntegro, correto e além de crítica',medo:'ser corrupto, defeituoso, condenável',
    desejo:'ter integridade e equilíbrio',atencao:'o que está errado, fora do padrão, por corrigir',
    defesa:'formação reativa: sentir o impulso e fazer o oposto "correto"',virtude:'serenidade',paixao:'ira (ressentimento contido)'},
 2:{frase:'Ser necessário: garantir amor tornando-se indispensável aos outros.',
    motivacao:'sentir-se amado e necessário',medo:'ser dispensável, não amado',
    desejo:'ser amado incondicionalmente',atencao:'a necessidade dos outros — antes da própria',
    defesa:'repressão da própria carência, convertida em ajuda ativa',virtude:'humildade',paixao:'orgulho (de quem "não precisa de nada")'},
 3:{frase:'Valer pelo que realiza: transformar-se na imagem do êxito do seu meio.',
    motivacao:'ser valioso e admirado pelo que conquista',medo:'não ter valor próprio, fracassar',
    desejo:'sentir-se valioso',atencao:'metas, imagem, comparação com os outros',
    defesa:'identificação com a imagem: o papel substitui a pessoa',virtude:'veracidade',paixao:'vaidade (autoengano do papel)'},
 4:{frase:'Ser único: encontrar a identidade que falta comparando-se com o que os outros têm.',
    motivacao:'ter identidade própria e significado',medo:'não ter identidade, ser comum',
    desejo:'encontrar a si mesmo',atencao:'o que falta — no presente, em si, na relação',
    defesa:'introjeção: transformar perda em identidade ("sou o que me falta")',virtude:'equanimidade',paixao:'inveja (do que parece completo nos outros)'},
 5:{frase:'Preservar autonomia e energia reduzindo demandas externas e compreendendo antes de agir.',
    motivacao:'ser capaz e competente antes de se expor',medo:'ser invadido, esvaziado, incapaz',
    desejo:'dominar o que precisa enfrentar',atencao:'o que consome energia; conhecimento que protege',
    defesa:'isolamento e compartimentação: viver na cabeça, cortar a demanda',virtude:'desapego',paixao:'avareza (de energia, tempo e presença)'},
 6:{frase:'Antecipar o pior para nunca ser pego desprevenido; lealdade como seguro.',
    motivacao:'ter segurança e apoio confiável',medo:'ficar sem apoio, ser traído',
    desejo:'segurança',atencao:'riscos, intenções ocultas, o que pode dar errado',
    defesa:'projeção: o perigo interno é visto fora',virtude:'coragem',paixao:'medo (dúvida que não fecha)'},
 7:{frase:'Manter todas as portas abertas: planejar o próximo prazer antes que a dor alcance.',
    motivacao:'ser feliz, livre e satisfeito',medo:'ficar preso na dor ou na privação',
    desejo:'plenitude',atencao:'opções futuras, estímulo novo, saída de emergência',
    defesa:'racionalização e fuga para o futuro',virtude:'sobriedade',paixao:'gula (de experiências)'},
 8:{frase:'Nunca mais ser vulnerável: controlar o próprio território e testar a força do outro.',
    motivacao:'ser forte e dono do próprio destino',medo:'ser controlado ou traído na fraqueza',
    desejo:'proteger-se e aos seus',atencao:'poder, injustiça, quem manda em quê',
    defesa:'negação da própria vulnerabilidade',virtude:'inocência',paixao:'luxúria (intensidade e excesso)'},
 9:{frase:'Manter a paz fundindo-se com o outro e adiando a própria vontade.',
    motivacao:'ter paz interior e harmonia ao redor',medo:'conflito, separação, perda de conexão',
    desejo:'estabilidade e união',atencao:'a agenda dos outros; a própria fica embaçada',
    defesa:'narcotização: rotina e conforto que anestesiam a prioridade própria',virtude:'ação correta',paixao:'preguiça (de si mesmo)'}};
const ENN_INT={1:[7,4],2:[4,8],3:[6,9],4:[1,2],5:[8,7],6:[9,3],7:[5,1],8:[2,5],9:[3,6]};

/* ---------------- montagem dos perfis ---------------- */
/* A auditoria das quatro dicotomias saiu daqui junto com a conversão que
   as produzia: elas vinham de médias de eixos e não descreviam nada que o
   app ainda calcule. O Eneagrama não depende delas — é um sistema de
   MOTIVAÇÃO, e a sua derivação por eixos nunca passou por MBTI. */
function tipCalcHTML(Y,sys){
  if(sys!=='enn')return '';
  return '<details class="tpq"><summary>Como este tipo foi estimado pelo mapa</summary>'
    +'<p class="tpq-n">Estimativa derivada do padrão global dos 48 eixos, nunca de '
    +'um signo ou planeta isolado. Não é diagnóstico psicométrico.</p>'
    +'<div class="tpq-r"><span>Composição do tipo '+Y.enn+'</span><b>apoio '+Y.ennScore+'%</b>'
    +'<p>Cada tipo soma dois grupos de eixos (por exemplo, o tipo 5 = Concentração '
    +'com Introversão; o tipo 8 = Dominação com Autonomia). O tipo exibido é o de '
    +'maior soma, e a alternativa é o segundo colocado ('+Y.ennAlt+'). A soma serve '
    +'para ORDENAR os nove tipos — não é probabilidade nem grau de certeza.</p></div>'
    +'<div class="tpq-r"><span>Eixos que mais sustentam</span><b>'
      +((Y.sust&&Y.sust.join(' · '))||'—')+'</b></div>'
    +'<div class="tpq-r"><span>MBTI e Sociônica</span><b>não saem daqui</b>'
    +'<p>São inferidos à parte, por comparação de estruturas completas.'
    +' Não há conversão destes eixos para letras nem para sociotipo.</p></div>'
    +'</details>';
}
const tipSec=(k,txt)=>'<div class="tps"><span>'+k+'</span><p>'+txt+'</p></div>';
/* perfilMBTI e perfilSOC removidos: a apresentação desses dois
   sistemas passou para tip-ui.js, em seis seções. */
function ennFiguraSVG(tipo,asa){
  const W=420,C=W/2,R=158;
  const pos=n=>{const a=(-90+(n%9)*40)*Math.PI/180;return [(C+R*Math.cos(a)).toFixed(1),(C+R*Math.sin(a)).toFixed(1)];};
  let s='<svg viewBox="0 0 '+W+' '+W+'" class="enn-fig" role="img" aria-label="eneagrama com o tipo '+tipo+' aceso">'
    +'<circle cx="'+C+'" cy="'+C+'" r="'+R+'" fill="none" stroke="rgba(239,229,208,.3)"/>';
  const liga=(a,b,st,w,d)=>{const [x1,y1]=pos(a),[x2,y2]=pos(b);
    s+='<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="'+st+'" stroke-width="'+(w||1)+'"'+(d?' stroke-dasharray="7 7"':'')+'/>';};
  [[9,3],[3,6],[6,9],[1,4],[4,2],[2,8],[8,5],[5,7],[7,1]].forEach(([a,b])=>liga(a,b,'rgba(239,229,208,.16)'));
  const [gi,gd]=ENN_INT[tipo]||[];
  if(gi)liga(tipo,gi,'#EFE5D0',2.4);
  if(gd)liga(tipo,gd,'#F0705F',2.4,true);
  for(let n=1;n<=9;n++){const [x,y]=pos(n), on=n===tipo, meio=n===asa||n===gi||n===gd;
    s+='<circle cx="'+x+'" cy="'+y+'" r="'+(on?26:19)+'" fill="'+(on?'#D63A30':'#1B1714')+'" stroke="'+(on?'#D63A30':meio?'rgba(239,229,208,.7)':'rgba(239,229,208,.3)')+'"/>'
      +'<text x="'+x+'" y="'+(+y+(on?8:6))+'" text-anchor="middle" font-size="'+(on?23:17)+'" font-weight="'+(on?600:400)+'" fill="'+(on?'#FBF5E6':'#CBBFA8')+'">'+n+'</text>';}
  return s+'</svg>';
}
/* Uma frase, a figura e o resto em dobras. Antes o tipo aparecia em dois
   cartões seguidos, dizendo a mesma coisa. */
function perfilENN(Y){
  const t=Y.enn, E=ENN[t]; if(!E)return '';
  const adj=(a,b)=>Math.abs(a-b)===1||Math.abs(a-b)===8;
  const asa=adj(t,Y.ennAlt)?Y.ennAlt:null;
  const [gi,gd]=ENN_INT[t];
  return '<div class="rs-top tq"><div>'
      +'<p class="tp-lead">O seu mapa sugere o <em>tipo '+t+'</em>, o '+ENN_NOME[t]+'.</p>'
      +'<p>'+E.frase+'</p>'
      +'<p class="tq-som">O medo de fundo é '+E.medo+'. O desejo é '+E.desejo+'. Antes de qualquer escolha, a atenção vai para '+E.atencao+'.</p>'
      +(asa?'<p class="tq-som">A asa '+asa+', '+ENN_NOME[asa]+', dá o tom: '+ENN[asa].frase.charAt(0).toLowerCase()+ENN[asa].frase.slice(1)+'</p>':'')
      +'<p class="tq-conf2"><b>Em segundo lugar, o tipo '+Y.ennAlt+'.</b> É uma estimativa: quem confirma o tipo é você, observando por que faz o que faz.</p>'
    +'</div><figure class="nt-roda">'+ennFiguraSVG(t,asa)
      +'<figcaption>Linha cheia: em segurança, vai ao '+gi+'. Tracejada: sob pressão, vai ao '+gd+'.</figcaption></figure></div>'
    +'<details class="dob"><summary>Em segurança e sob pressão</summary><div>'
      +tipSec('Em segurança','O tipo '+t+' toma emprestado o melhor do tipo '+gi+': '+ENN[gi].frase.charAt(0).toLowerCase()+ENN[gi].frase.slice(1))
      +tipSec('Sob pressão','Tende ao pior do tipo '+gd+': '+ENN[gd].paixao+'.')+'</div></details>'
    +'<details class="dob"><summary>Defesa, paixão e virtude</summary><div>'
      +tipSec('A defesa',cap1(E.defesa)+'.')
      +tipSec('Paixão e virtude','A paixão (o vício emocional do tipo) é '+E.paixao+'. A virtude que a equilibra é a '+E.virtude+'.')
      +tipSec('O que costuma ser mal compreendido','Dois tipos podem agir igual por razões opostas. O que define o '+t+' é a motivação: '+E.motivacao+'.')+'</div></details>'
    +tipCalcHTML(Y,'enn').replace('<details class="tpq">','<details class="dob tpq">');
}
/* aberturas */
function tipAbrir(sys){
  try{
    /* MBTI e Sociônica deixaram de ser abertos daqui: têm agora seções
       próprias na aba de tipologias, com hipóteses ordenadas, o que as
       sustenta e o que as contraria. O atalho leva para lá. */
    if(sys==='mbti'||sys==='soc'){
      if(typeof TP_TAB!=='undefined'){TP_TAB='visao';
        if(typeof renderTipos==='function')renderTipos();}
      if(typeof irPara==='function')irPara('tipos');
      return;
    }
    const A=allAxes(); const Y=typology(A); if(!Y)return;
    if(typeof tlDrawer==='function')tlDrawer('Eneagrama — perfil completo',perfilENN(Y));
  }catch(e){console.error('tipologia',e);}
}
document.addEventListener('click',e=>{
  const t=e.target.closest&&e.target.closest('[data-tip]');
  if(t)tipAbrir(t.dataset.tip);
});
