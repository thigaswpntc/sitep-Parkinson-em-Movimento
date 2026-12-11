// Nomes demonstrativos: trocar quando os vídeos forem escolhidos (mesma ordem dos cards)
const exercicios = [
  ['Sentar e levantar da cadeira', 'Elevação de joelhos', 'Elevação de panturrilhas', 'Abertura lateral da perna'],
  ['Elevação de braços', 'Rotação de ombros', 'Abrir e fechar as mãos', 'Toque dos dedos no polegar', 'Flexão de cotovelos'],
  ['Respiração diafragmática', 'Respiração com lábios franzidos', 'Respiração com instrumento'],
  ['Sentar e levantar', 'Rotação do tronco em pé', 'Agarrar objetos', 'Apoio em um pé com suporte'],
  ['Passos largos', 'Marcha no lugar', 'Caminhada com mudança de direção'],
  ['Balanço suave do tronco', 'Alongamento com música', 'Braços no ritmo da respiração']
];

const painel = document.getElementById('painel');
const lista = document.getElementById('lista');
const botoes = [...document.querySelectorAll('.exercicio .btn')];
const DURACAO = 700; // igual ao tempo de fechamento no CSS
let aberto = null;
let ocupado = false;

/* ---------- Onda que liga o card ao painel aberto (usa js/onda.js) ---------- */
const grade = painel.parentElement;
grade.classList.add('grade-ex');
const onda = criarOnda(grade, 'onda-ex');

// Retângulo de um elemento medido em relação à grade
function caixa(el) {
  const base = grade.getBoundingClientRect(), r = el.getBoundingClientRect();
  return { left: r.left - base.left, right: r.right - base.left, top: r.top - base.top, bottom: r.bottom - base.top, x: r.left - base.left + r.width / 2, y: r.top - base.top + r.height / 2 };
}

/* Cada card tem um trajeto próprio (mesma ordem dos cards).
   c = card, p = painel, vao = meio do espaço entre os dois,
   livre = centro da área vazia à direita do painel (só existe no desktop) */
const TRAJETOS = {
  // escorrega em diagonal pela quina do card e entra mais adiante no painel
  mergulho: (c, p, vao) => [{ x: c.right - 20, y: vao }, { x: Math.min(c.right + 140, p.right - 70), y: p.top + 90 }],
  // atravessa para o lado oposto do painel
  cruzada: (c, p, vao) => {
    const x = c.x < (p.left + p.right) / 2 ? p.right - 90 : p.left + 90;
    return [{ x: (c.x + x) / 2, y: vao }, { x, y: p.top + 80 }];
  },
  // ziguezague curto no vão entre card e painel
  serpente: (c, p, vao, livre, vaoAltura) => [
    { x: c.x - 80, y: vao - vaoAltura * .22 },
    { x: c.x + 80, y: vao + vaoAltura * .22 },
    { x: Math.min(Math.max(c.x, p.left + 70), p.right - 70), y: p.top + 80 }
  ],
  // sai para a área livre e entra pela lateral do painel
  lateral: (c, p, vao, livre) => [{ x: c.x + 40, y: vao }, { x: livre, y: p.top + 90 }, { x: p.right - 70, y: p.top + 170 }],
  // desce pela área livre, faz um gancho e volta para dentro do painel
  gancho: (c, p, vao, livre) => [{ x: livre, y: p.top + 110 }, { x: livre + 40, y: p.top + 250 }, { x: p.right + 10, y: p.top + 290 }, { x: p.right - 70, y: p.top + 210 }],
  // arco largo pela área livre, sem encostar na borda da página
  arco: (c, p, vao, livre, vaoAltura, largura) => {
    const borda = largura - 70;
    return [{ x: Math.min(c.right - 10, borda), y: vao }, { x: borda, y: p.top + 150 }, { x: livre - 20, y: p.top + 300 }, { x: p.right - 60, y: p.top + 230 }];
  }
};
// [trajeto com espaço livre ao lado do painel, trajeto quando não há]
const TRAJETO_DO_CARD = [
  ['mergulho', 'mergulho'],
  ['lateral', 'cruzada'],
  ['gancho', 'serpente'],
  ['cruzada', 'cruzada'],
  ['serpente', 'serpente'],
  ['arco', 'mergulho']
];

function ligarCard(animar) {
  if (!aberto) return;
  const c = caixa(aberto.closest('.exercicio'));
  const p = caixa(painel.querySelector('.conteudo'));
  const largura = grade.offsetWidth;
  const temLivre = largura - p.right > 150;
  const livre = (p.right + largura) / 2;
  const vao = (c.bottom + p.top) / 2, vaoAltura = p.top - c.bottom;
  const [comLivre, semLivre] = TRAJETO_DO_CARD[botoes.indexOf(aberto)];
  const escala = window.matchMedia('(min-width: 768px)').matches ? .7 : .5;
  // nenhum ponto pode ficar a menos de meia largura da onda da borda, senão ela é cortada
  const folga = ONDA_FAIXAS[0][0] * escala / 2 + 14;
  const dentro = pt => ({
    x: Math.min(Math.max(pt.x, folga), largura - folga),
    y: Math.min(pt.y, p.bottom - folga)
  });
  const meio = TRAJETOS[temLivre ? comLivre : semLivre](c, p, vao, livre, vaoAltura, largura).map(dentro);
  // começa atrás do card e termina escondida atrás do painel
  const pontos = [{ x: c.x, y: c.y }, ...meio];
  const caminhos = desenharOnda(onda, pontos, escala, true);
  onda.classList.add('visivel');
  if (!animar) return;
  // a onda "escorre" do card até o painel
  caminhos.forEach(p => {
    const tamanho = p.getTotalLength();
    p.style.strokeDasharray = tamanho;
    p.style.strokeDashoffset = tamanho;
    p.getBoundingClientRect();
    p.style.strokeDashoffset = 0;
  });
}
// redesenha só quando a largura muda (a altura muda enquanto o painel abre)
let larguraGrade = grade.offsetWidth;
new ResizeObserver(() => {
  if (grade.offsetWidth === larguraGrade) return;
  larguraGrade = grade.offsetWidth;
  ligarCard(false);
}).observe(grade);

function selecionar(item, nome) {
  [...lista.children].forEach(b => {
    b.classList.toggle('active', b === item);
    b.setAttribute('aria-pressed', b === item);
  });
  document.getElementById('nomeVideo').textContent = nome;
}

function abrir(botao) {
  const card = botao.closest('.exercicio').parentElement;
  const cards = botoes.map(b => b.closest('.exercicio').parentElement);
  const ultimoDaLinha = cards.filter(c => c.offsetTop === card.offsetTop).pop();
  ultimoDaLinha.after(painel);

  document.getElementById('painelTitulo').textContent = card.querySelector('h2').textContent;
  lista.replaceChildren(...exercicios[botoes.indexOf(botao)].map(nome => {
    const item = document.createElement('button');
    item.type = 'button';
    item.className = 'list-group-item list-group-item-action';
    item.textContent = nome;
    item.addEventListener('click', () => selecionar(item, nome));
    return item;
  }));
  selecionar(lista.firstElementChild, lista.firstElementChild.textContent);

  painel.hidden = false;
  painel.offsetHeight; // força o navegador a registrar o estado fechado
  painel.classList.add('aberto');
  botao.querySelector('.rotulo').textContent = 'Fechar';
  botao.setAttribute('aria-expanded', 'true');
  aberto = botao;
  ligarCard(true);
  // No celular, leva o botão "Fechar" ao topo para o painel aparecer abaixo
  if (window.matchMedia('(max-width: 767.98px)').matches) {
    setTimeout(() => botao.scrollIntoView({ behavior: 'smooth', block: 'start' }), 600);
  }
}

function fechar(depois) {
  ocupado = true;
  painel.classList.remove('aberto');
  onda.classList.remove('visivel');
  aberto.querySelector('.rotulo').textContent = 'Ver exercícios';
  aberto.setAttribute('aria-expanded', 'false');
  aberto = null;
  setTimeout(() => {
    painel.hidden = true;
    ocupado = false;
    if (depois) depois();
  }, DURACAO);
}

botoes.forEach(botao => botao.addEventListener('click', () => {
  if (ocupado) return;
  if (!aberto) abrir(botao);
  else if (aberto === botao) fechar();
  else fechar(() => abrir(botao));
}));

// Ao mudar o número de colunas, fecha para não ficar na linha errada
['(min-width: 768px)', '(min-width: 992px)'].forEach(q =>
  window.matchMedia(q).addEventListener('change', () => { if (aberto) fechar(); }));

/* ---------- Onda fininha no topo: sai de baixo da faixa roxa e some antes dos cards ---------- */
const topo = document.querySelector('main');
topo.classList.add('topo-ex');
const ondaTopo = criarOnda(topo, 'onda-topo');

function desenharTopo() {
  const largura = topo.offsetWidth;
  const faixa = caixaEm(topo, document.querySelector('.faixa-ex'));
  const chamada = caixaEm(topo, document.querySelector('.chamada'));
  // ondula só no espaço entre a faixa e a frase, sem passar por trás do texto
  const alto = faixa.bottom - 8, baixo = chamada.top - 10;
  desenharOnda(ondaTopo, [
    { x: -80, y: alto - 20 },
    { x: largura * .22, y: baixo },
    { x: largura * .5, y: alto },
    { x: largura * .78, y: baixo },
    { x: largura + 80, y: alto - 20 }
  ], largura < 768 ? .28 : .4, true);
}
function caixaEm(container, el) {
  const base = container.getBoundingClientRect(), r = el.getBoundingClientRect();
  return { top: r.top - base.top, bottom: r.bottom - base.top, y: r.top - base.top + r.height / 2 };
}
let larguraTopo = 0;
new ResizeObserver(() => {
  if (topo.offsetWidth === larguraTopo) return;
  larguraTopo = topo.offsetWidth;
  desenharTopo();
}).observe(topo);
document.fonts.ready.then(desenharTopo);
