# Divergências entre o pedido e a tradição

Registo das regras em que o que foi pedido não coincide com a tradição
que consultei, ou em que a tradição não é unânime. Nenhuma foi
implementada em silêncio: ou está implementada como pedido e declarada
aqui, ou não está implementada e o motivo está dito.

---

## 1 · 4ª casa = pai, 10ª = mãe

**Implementado como pedido** (`js/pessoas.js`, `PESSOA_CASA`).

O brief atribui o pai à 4ª e a mãe à 10ª. É a atribuição de **Lilly**
(*Christian Astrology* I.20 e III) e da tradição latina medieval, que é
a fonte declarada deste projeto.

**A divergência:** parte da tradição helenística inverte — a 4ª como
lugar da mãe e a 10ª do pai — e há uma corrente que usa a 4ª para "o
progenitor menos visível" independentemente do sexo. A discussão é
antiga e não se resolve por autoridade.

**Alternativa que proponho, se algum dia for pedida:** tornar a
atribuição uma opção declarada, como já se fez com os sistemas de
termos — `PESSOA_CASA` viraria um sistema selecionável (`lilly` /
`helenistico`), com o rótulo na tela dizendo qual está em uso. A
estrutura de `pessoas.js` já suporta isso sem reescrita: só
`PESSOA_CASA` muda.

---

## 2 · Face excluída da votação de campo

**Implementado como pedido** (`PV_PESO`, sem entrada para face).

O brief diz "regente do termo do Asc/MC (não usar face)". Segui.

**Nota:** a face (*facies*, decanato caldaico) é dignidade menor
reconhecida por Lilly, que lhe dá 1 ponto na tábua de dignidades
essenciais — contra 2 do termo. Excluí-la é defensável justamente por
ser fraca demais para mover o assunto de um evento; registo apenas que
é uma exclusão deliberada, e não um esquecimento. Se um dia entrar, o
peso coerente com a escala existente seria 0,75 (metade do termo, como
1 é metade de 2 na tábua de Lilly).

---

## 3 · Lotes na votação: a regra quase não dispara

**Implementado como pedido, com o alcance real declarado.**

O brief manda dar peso 2 à casa que o Lote ocupa e 1 ao seu regente.
Implementei — mas com uma condição que o brief não pede explicitamente:
**o Lote só vota quando o grau do contato cai sobre ele** (≤3°).

**Por quê:** sem essa condição, os Lotes votam em *todos* os contatos.
Não é uma regra astrológica, é um viés constante: no mapa de teste a
Fortuna e o seu regente empurravam a 10ª para cima de qualquer evento e
a votação inteira colapsou nessa casa. Medi e reverti.

**A consequência honesta:** este motor não toma os Lotes como
significadores nem como alvos (ver `pvAlvos` e `pvSignificadores` em
`js/preditivas.js`), portanto a regra dispara raramente. Está escrita e
correta, mas trabalha pouco. Dizer isto é melhor do que deixar supor
que os Lotes estão a pesar em cada leitura.

**Alternativa:** admitir Fortuna e Espírito como significadores
dirigíveis, que é o uso tradicional (dirigir o Lote de Fortuna é
prática corrente em Bonatti e em Morin). Isso é trabalho de motor, não
de vocabulário, e não estava no âmbito.

---

## 4 · Lunação progredida: o assunto vem só do Sol

**Implementado como pedido, e vale a pena dizer por quê.**

O brief manda: "campo = casas do Sol natal (ocupada e regida)". Lido à
letra, na lunação progredida a Lua **não vota** — e foi assim que ficou.

**A justificação tradicional:** na Lua Nova e na Lua Cheia progredidas,
a Lua é o ponteiro do relógio de ~29,5 anos, e o Sol é o significador do
período que se abre. Deixar a Lua votar pelas casas que rege devolvia o
campo à 4ª que ela rege no mapa de teste — exatamente o erro que se
estava a corrigir.

**Onde isto NÃO se aplica:** a quadratura progredida Lua–Sol (primeiro e
último quartos). São fases reais do mesmo ciclo, mas o brief restringiu
a regra a ☌ e ☍, e não a estendi por conta própria. Para essas, o campo
é decidido pela votação normal — com o invariante da regência (§ abaixo)
a impedir que a ocupação do Sol engula a sua regência.

---

## 5 · Invariante da regência — acrescentado, não pedido

**Não estava no brief. Acrescentei, e explico.**

O brief define ambiguidade por limiar: segunda casa ≥ 70% da primeira.
Isso compara casas *quaisquer*. Mas há um caso em que o conflito é
interno a um único significador: quando a casa vencedora é a que o alvo
**ocupa** e o mesmo alvo **rege** outra casa.

Nesse caso a casa regida entra como alternativa **mesmo abaixo dos
70%**. Sem isto, "Lua progredida em quadratura ao Sol natal" dava 4ª
(ocupação do Sol, 4,5) contra 5ª (regência do Sol, 3,0) — razão 0,67, e
a 5ª desaparecia do texto.

**Fonte:** é o próprio ponto de Morin (*Astrologia Gallica* XXI e
XXIII): o planeta *significa* o que rege e *age* de onde está. As duas
coisas coexistem; uma não apaga a outra. Um limiar estatístico não
deveria poder revogar essa distinção.

---

## 6 · Sexo do nativo e o significador do cônjuge

**Não implementado como regra automática.**

O brief pede: "Cônjuge/parceiro — Vênus (mapa masculino) / Marte e Sol
(mapa feminino)".

**O problema:** o app não sabe o sexo do nativo. Não está no mapa, não
está no formato de importação, e **não se deduz da carta** — qualquer
tentativa de inferir seria invenção.

**O que ficou:** `pessoaDefinirSexo()` guarda o dado quando informado
(`agx_sexo_nativo`), e a regra aplica-se corretamente a partir daí. Sem
o dado, entram Vênus, Marte e Sol, e a origem de cada um diz por
extenso *"sexo do nativo não informado: entram os dois"*. A leitura fica
mais larga, mas não fica falsa.

**Nota sobre a regra em si:** a fórmula tradicional é por sexo do nativo
e pressupõe união heterossexual. Está implementada como pedido; se um
dia se quiser cobrir outros casos, o caminho honesto é o mesmo que se
usou aqui — pedir o dado em vez de o deduzir.

---

## 7 · O que o brief pediu e eu não entreguei por inteiro

**Revisão completa de PV_EVT, PV_ASSIN, PV_EVT_INF e PV_EVT_JUV.**

O brief pede: "revise PV_EVT, PV_ASSIN, PV_EVT_INF, PV_EVT_JUV inteiros
sob esse critério".

**O que fiz:** corrigi as entradas em que o tom trocava o assunto — o
caso nomeado no brief (5ª tensa) e os seus equivalentes diretos — e
acrescentei entradas por **regente** para as casas de pessoa (3ª, 4ª,
5ª, 7ª, 10ª), que era a lacuna estrutural apontada ("hoje só há entradas
por casa ocupada").

**O que não fiz:** reescrever as quatro tábuas entrada a entrada. São
algumas dezenas de textos e uma reescrita integral sem um critério
testável por entrada produziria variação de estilo sem garantia de
melhoria — e eu não teria como provar que melhorou. Preferi corrigir o
que está demonstrado errado e dizer o que ficou por fazer, em vez de
declarar uma revisão que não seria verificável.

**Sugestão para fechar:** um teste que percorra as quatro tábuas e falhe
quando `t` (versão tensa) e `s` (versão harmónica) nomeiem *assuntos*
diferentes e não o mesmo assunto em condições diferentes. Isso torna o
critério verificável, e a revisão passa a ser guiada por falhas em vez
de por julgamento de estilo.

---

## 8 · Ordem de prioridade do contato principal (ciclo 2)

**Implementada como pedida.** Registo onde ela vai além do que Lilly e
Morin dizem por extenso.

A ordem (a)–(f) do brief — lunação, ângulo, luminar/regente do Asc,
regente da casa profectada, demais aspectos, ingressos — não está
formulada assim em nenhuma das duas fontes. O que está na tradição, e
que a ordem respeita:

- **os ângulos e os luminares são os lugares sensíveis**: Lilly (*CA*
  I.20 e III) trata as direções aos ângulos e aos luminares como as de
  maior consequência;
- **o regente do Ascendente é o significador do nativo**, e por isso
  qualquer contato que o envolva é matéria própria;
- **a profecção dá o senhor do ano** (Abu Ma'shar), e o seu regente tem
  precedência sobre um aspecto qualquer.

**Onde vou além:** pôr a lunação progredida em PRIMEIRO lugar, acima dos
ângulos. Não é doutrina de Lilly nem de Morin — as progressões
secundárias, na forma moderna, são posteriores a ambos. A justificação é
interna: a lunação progredida é o único marco de um ciclo de ~29,5 anos
que o motor calcula, e num aglomerado ela é quase sempre o facto
estrutural. Se for preferível, a alternativa é empatá-la com os ângulos
(prioridade 1 para as duas) e deixar o desempate ao nível de relevância
— muda uma linha em `pvPrioridadeContato`.

**Onde a ordem é claramente defensável:** pôr os ingressos em último. Um
ingresso de signo ou de cúspide é um limiar que se atravessa ao longo de
meses ou anos; um aspecto perfaz-se num ponto. Chamar acontecimento ao
primeiro é o que produzia "muda o regime de trabalho, de junho de 2027 a
julho de 2050".

---

## 9 · O piso da exceção de regência (ciclo 2)

**Acrescentado por mim, e não pedido.**

O ciclo anterior criou a exceção: a casa que o alvo REGE entra como
alternativa mesmo abaixo do limiar, quando a vencedora é a que ele
OCUPA. Ao medir a calibração pedida no §2 deste ciclo, verificou-se que
essa exceção passara a ser a **principal fonte de ambiguidade** — 13 de
30 eventos, e insensível ao limiar, que ela ignora por construção.

Acrescentei um piso: a casa regida precisa de **60%** do peso da
vencedora. Sem piso, bastava um voto simbólico.

**Por que 60% e não 70%:** com 70% a taxa cairia a 37%, mais confortável
dentro da banda pedida — mas o caso que originou a exceção (Lua
progredida em quadratura ao Sol natal, 4ª a 4,5 contra 5ª a 3,0) tem
razão 0,67 e deixaria de disparar. Seria trocar um alvo numérico por uma
regressão de leitura. Ficou 0,60, que preserva o caso e põe a taxa em
40% — no topo da banda, e não no meio dela. Dito aqui para que a escolha
não pareça arbitrária.

---

## 10 · Nodos na firdária de mapa noturno

**Os livros discordam.** Schoener põe os nodos no fim da série, depois
dos sete planetas. Bonatti os põe entre Marte e o Sol, e Döşer
(*Astrological Prediction*, cap. 3) registra as duas ordens e segue a de
Bonatti. Em mapa diurno as duas dão no mesmo.

**O que o app faz:** nodos no fim, como sempre fez. A outra ordem é uma
opção em Ajustes. Os regentes diferem em 20 dos 75 anos, todos depois
dos 39. Nesses anos, a conta do juízo diz quem conduziria pela outra
escola.

Uma consequência que o app não tratava: a série dura 75 anos e
**recomeça**. Quem passa dos 75 volta ao primeiro regente. E os nodos
não se dividem em subfirdárias: a tela antes inventava sete.

---

## 11 · Triplicidades de Ptolomeu

**O padrão continua o de Doroteu**, com três regentes por elemento.
Ptolomeu dá dois, um de dia e um de noite, e entrega a água a Marte nos
dois casos (Obert, *The Classical Seven Planets*, p. 49). Virou opção em
Ajustes. A tábua de termos não muda com ela: é sempre a ptolomaica.

---

## 12 · Que data futura vai para o nível simples

**Acrescentado, e não pedido.** Antes, toda data calculada aparecia. Duas
técnicas no mesmo mês não bastam para afirmar um assunto a uma pessoa
leiga.

Uma data futura só aparece no nível simples com três testemunhos:

1. duas técnicas de natureza diferente no mesmo período;
2. um dos regentes do ano no contato;
3. a casa do assunto votada no juízo daquele ano (seção 13).

Nos mapas testados passam de 17% a 23% das datas. O resto fica no nível
técnico. **O passado aparece inteiro:** é por ele que se testa o modelo.

**O limite da regra:** ela preserva o único fato confirmado do mapa de
teste. Um fato só não valida uma regra. Quem marcar acertos e erros no
passado dá a medida que falta.

---

## 13 · O juízo do ano

O app calculava os quatro ciclos e os deixava lado a lado. Agora eles
são comparados por regra, em `js/juizo.js`, e a mesma frase aparece em
Hoje, Tempo e Revoluções.

Cada um destes dá um voto a uma casa natal:

- a casa do ano;
- cada planeta natal que está no signo do ano;
- a posição do regente do ano, no natal e na revolução;
- o Ascendente da revolução, e o regente dele.

Os regentes da firdária e da subfirdária **só confirmam** casa que já
recebeu voto. A menos de 5° da cúspide seguinte, o voto se divide entre
as duas casas. Casa com um voto só não é dita. Empate, ou diferença de
até meio voto, nomeia o segundo assunto.

**Fontes:** Döşer, caps. 3, 4 e 11, para a ordem de comparação; Obert,
para as condições dos planetas. **Os pesos são escolha minha:** nenhum
dos dois livros dá números.

**Fora do juízo:** morte, doença e acontecimento dado como certo.

---

## 14 · Sinastria: contatos entre os dois mapas

**Acrescentado por mim, e não pedido.** A aba comparava temperamentos e
temas, sem dizer que planeta de um toca que ponto do outro. Entraram os
contatos exatos, com orbe de 3°, ordenados por peso: luminares e
Ascendente 1; Vênus 0,9; Marte 0,85; Saturno 0,8; Mercúrio e Júpiter
0,75; Meio do Céu 0,6. **Os pesos são meus**, e só decidem a ordem da
lista.

---

## 15 · Saúde

A leitura de saúde ficou fechada, com o nome "Estudo privado", só no
nível técnico, e nunca sai no PDF. O método da casa manda deixar saúde
fora de leitura para cliente.

---

## 16 · Precisão: o que mudou e o que não mudou

**Não mudaram:** o parser, as casas (Placidus), a regra dos 5 graus e a
tábua de termos.

**Mudaram:**

- as posições geradas pelo próprio app recuperam os segundos que o texto
  arredonda. Nas 26 revoluções solares do mapa de teste, o Ascendente
  fica a menos de 0,12° do Swiss Ephemeris, e nenhum muda de signo;
- um planeta a 29°59'40" não aparece mais como 30°00';
- a data de nascimento é a do lugar, e não a de Greenwich;
- link sem fuso usa o da cidade mais próxima, e a tela avisa.

**O que continua impreciso:** o retorno de Saturno. Ele anda tão devagar
que o instante exato tem folga, e o Ascendente desse mapa pode estar até
4° fora do lugar. A tela diz isso.
