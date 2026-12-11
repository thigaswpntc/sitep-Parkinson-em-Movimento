const trilho = document.getElementById('trilho');
const cartas = [...trilho.children];
const desktop = window.matchMedia('(min-width: 992px)');

/* ---------- Mobile e tablet: arrastar para o lado ---------- */
let atual = 0;

function marcar() {
  const meio = trilho.scrollLeft + trilho.clientWidth / 2;
  const distancia = c => Math.abs(c.offsetLeft + c.offsetWidth / 2 - meio);
  atual = cartas.reduce((m, c, i) => distancia(c) < distancia(cartas[m]) ? i : m, 0);
  cartas.forEach((c, i) => c.classList.toggle('ativo', i === atual));
}

cartas.forEach((c, i) => c.addEventListener('click', () => {
  if (desktop.matches || i === atual) return;
  trilho.scrollTo({ left: c.offsetLeft - (trilho.clientWidth - c.offsetWidth) / 2, behavior: 'smooth' });
}));
trilho.addEventListener('scroll', marcar, { passive: true });
trilho.classList.add('js');
marcar();

/* ---------- Desktop: baralho ---------- */
const posicoes = cartas.map((_, i) => `posicao-${i + 1}`);
let animando = false;

function atualizarBaralho() {
  cartas.forEach((carta, i) => {
    carta.classList.remove(...posicoes);
    carta.classList.add(posicoes[i]);
    carta.inert = desktop.matches && posicoes[i] !== 'posicao-1';
  });
}

// Seta da direita: o card da frente levanta e vai para o fundo
document.querySelector('#condicao .direita').addEventListener('click', () => {
  if (animando) return;
  animando = true;
  const frente = trilho.querySelector('.posicao-1');
  frente.classList.add('saindo-da-frente');

  setTimeout(() => {
    posicoes.unshift(posicoes.pop());
    atualizarBaralho();
    setTimeout(() => {
      frente.classList.remove('saindo-da-frente');
      setTimeout(() => { animando = false; }, 500);
    }, 800);
  }, 200);
});

// Seta da esquerda: o card do fundo levanta e vem para a frente
document.querySelector('#condicao .esquerda').addEventListener('click', () => {
  if (animando) return;
  animando = true;
  const fundo = trilho.querySelector(`.posicao-${cartas.length}`);
  fundo.classList.add('entrando-na-frente');

  setTimeout(() => {
    fundo.classList.remove('entrando-na-frente');
    posicoes.push(posicoes.shift());
    atualizarBaralho();
    setTimeout(() => { animando = false; }, 500);
  }, 800);
});

desktop.addEventListener('change', atualizarBaralho);
atualizarBaralho();

/* ---------- Onda que liga os passos (usa js/onda.js) ---------- */
// A onda passa, nesta ordem, por cada elemento abaixo
const historia = document.querySelector('.historia');
const passos = ['.circulo', '.carrossel', '.criacao', '.fique'].map(s => historia.querySelector(s));
const onda = criarOnda(historia);

function desenharPassos() {
  const altura = historia.offsetHeight;
  let pontos;
  if (desktop.matches) {
    // desktop: passa pelo centro de cada elemento
    pontos = passos.map(el => centroEm(historia, el));
  } else {
    // celular: os elementos ficam empilhados, então a onda vai de um lado para o outro
    const largura = historia.offsetWidth;
    pontos = passos.map((el, i) => ({ x: largura * (i % 2 ? .95 : .05), y: centroEm(historia, el).y }));
  }
  // começa embaixo da faixa preta e termina saindo por baixo
  const desvio = desktop.matches ? 260 : historia.offsetWidth * .3;
  pontos.unshift({ x: pontos[0].x + desvio, y: -60 });
  pontos.push({ x: pontos.at(-1).x + (pontos.at(-1).x > historia.offsetWidth / 2 ? -desvio : desvio), y: altura + 60 });
  desenharOnda(onda, pontos, desktop.matches ? 1 : .55);
}

new ResizeObserver(desenharPassos).observe(historia);
document.fonts.ready.then(desenharPassos);
