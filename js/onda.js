/* =========================================================
   Onda listrada (lilás e verde) que liga elementos da página.
   Usada no index.html (passo a passo) e no exercicios.html
   (liga o card ao painel aberto).
   ========================================================= */
const ONDA_NS = 'http://www.w3.org/2000/svg';

// Faixas sobrepostas, da mais larga para a mais fina: [largura, cor, opacidade]
const ONDA_FAIXAS = [
  [110, '#e1bee7', .6],
  [84, '#4caf50', .45],
  [66, '#ecd9f0', 1],
  [42, '#4caf50', .75],
  [26, '#f3e9f5', 1],
  [8, '#ce93d8', 1]
];

// Cria o <svg> vazio como primeiro filho do container (que precisa ter position:relative)
function criarOnda(container, classeExtra) {
  const svg = document.createElementNS(ONDA_NS, 'svg');
  svg.classList.add('onda-fluxo');
  if (classeExtra) svg.classList.add(classeExtra);
  svg.setAttribute('aria-hidden', 'true');
  container.prepend(svg);
  return svg;
}

// Centro de um elemento, medido em relação ao container
function centroEm(container, el) {
  const base = container.getBoundingClientRect();
  const r = el.getBoundingClientRect();
  return { x: r.left - base.left + r.width / 2, y: r.top - base.top + r.height / 2 };
}

// Desenha a onda passando pelos pontos {x, y}, em ordem.
// escala: deixa a onda mais fina (ex.: 0.5 no celular)
// livre: false = curvas em "S" que sempre descem (passo a passo);
//        true  = curva suave em qualquer direção, podendo subir e fazer ganchos
function desenharOnda(svg, pontos, escala = 1, livre = false) {
  svg.replaceChildren();
  if (pontos.length < 2) return [];
  const d = livre ? caminhoLivre(pontos) : caminhoEmS(pontos);
  return ONDA_FAIXAS.map(([largura, cor, opacidade]) => {
    const p = document.createElementNS(ONDA_NS, 'path');
    p.setAttribute('d', d);
    p.setAttribute('fill', 'none');
    p.setAttribute('stroke', cor);
    p.setAttribute('stroke-width', largura * escala);
    p.setAttribute('stroke-opacity', opacidade);
    p.setAttribute('stroke-linecap', 'round');
    svg.append(p);
    return p;
  });
}

// Cada trecho sai e chega na vertical
function caminhoEmS(pontos) {
  let d = `M ${pontos[0].x} ${pontos[0].y}`;
  for (let i = 1; i < pontos.length; i++) {
    const a = pontos[i - 1], b = pontos[i], k = (b.y - a.y) * .55;
    d += ` C ${a.x} ${a.y + k}, ${b.x} ${b.y - k}, ${b.x} ${b.y}`;
  }
  return d;
}

// Curva suave que passa por todos os pontos (spline Catmull-Rom).
// Começa descendo e termina na direção do último trecho.
function caminhoLivre(pontos) {
  const fim = pontos.at(-1), penultimo = pontos.at(-2);
  const p = [
    { x: pontos[0].x, y: pontos[0].y - 120 },
    ...pontos,
    { x: fim.x + (fim.x - penultimo.x), y: fim.y + (fim.y - penultimo.y) }
  ];
  let d = `M ${p[1].x} ${p[1].y}`;
  for (let i = 1; i < p.length - 2; i++) {
    const [a, b, c, e] = [p[i - 1], p[i], p[i + 1], p[i + 2]];
    d += ` C ${b.x + (c.x - a.x) / 6} ${b.y + (c.y - a.y) / 6}, ${c.x - (e.x - b.x) / 6} ${c.y - (e.y - b.y) / 6}, ${c.x} ${c.y}`;
  }
  return d;
}
