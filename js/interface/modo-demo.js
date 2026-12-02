/**
 * ECOS DO ARCANO — modo-demo.js
 * Demo para apresentações: só o começo do Modo História, bem guiado.
 *  - Liga com index.html?demo (ou no painel de testes: "Modo demo"). Desliga
 *    com ?nodemo ou no próprio painel.
 *  - Começa do zero, sem nada liberado: treino, mercado, o Cofre de Vesper no
 *    Bosque e o covil do Ent (a primeira runa).
 *  - Livre para explorar a primeira parte (Cinzaluz, o Bosque, as casas e o
 *    covil do Ent). As outras regiões ficam fechadas com um aviso.
 *  - Guiada: cartões de tutorial ligados, a seta dourada e um aviso do
 *    próximo objetivo a cada passo.
 *  - As seis runas e todos os feitiços já vêm liberados ao entrar na demo.
 *  - É só demonstração: sem visões, sonhos, lembranças nem cenas de tela cheia.
 *  - Termina com a tela "Final da demo" assim que o Ent é libertado: convite
 *    para continuar no jogo completo (itch.io) ou sair da demo.
 *  - DEMO DO SIMULADOR (8 minutos, só em Cinzaluz): quem joga ganha a coroa
 *    de Aurélia e uma lista no alto da tela guia três coisas: um trabalho de
 *    verdade, conversar com um morador (menu em pizza) e governar o reino.
 *    O relógio corre só com o jogo andando; no fim, a tela "Fim da demo".
 *  - Salva num espaço próprio: não mexe nos seus jogos salvos.
 *  - No modo testes, digitar /apresentacao (no jogo ou no campo de comando do
 *    painel TESTES) abre o modo demo.
 * Modifica (envolve): slotKey, startGame, enterZone, journey, update.
 */

"use strict";

let DEMO = (() => {
  try {
    const q = location.search + location.hash;
    if (/[?&#]demo\b/.test(q)) localStorage.setItem("ecosDemo", "1");
    if (/[?&#]nodemo\b/.test(q)) localStorage.removeItem("ecosDemo");
    return localStorage.getItem("ecosDemo") === "1";
  } catch (e) {
    return /demo/.test(location.search);
  }
})();

/** Etapas da demo: até libertar o Ent (a primeira runa). */
const DEMO_LAST = "ent";
const demoZoneOk = (z) => !z || /^(vila|bosque|casa|interior|escola|covil-bosque(-\d+)?)$/.test(z);
const demoStepIdx = () => STEPS.indexOf(curStep());
const demoLastIdx = () => STEPS.findIndex((s) => s.id === DEMO_LAST);
const demoOver = () => demoStepIdx() > demoLastIdx();

function setDemo(on) {
  try {
    if (on) localStorage.setItem("ecosDemo", "1");
    else localStorage.removeItem("ecosDemo");
  } catch (e) {}
  location.href = location.pathname + (on ? "?demo" : "?nodemo");
}

/** Comandos do modo testes. Devolve true se reconheceu. */
function devCommand(txt) {
  const c = String(txt || "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  if (c === "/apresentacao") {
    if (typeof toast === "function") toast("Abrindo o modo demo da apresentação...", 1500);
    setTimeout(() => setDemo(true), 400);
    return true;
  }
  return false;
}
// (a escuta do teclado para os comandos fica em js/nucleo/comandos-de-teste.js, que carrega primeiro)

const JOGO_COMPLETO = "https://b3ery.itch.io/ecos-do-arcano";
function demoEndScreen(simTxt) {
  if (player.demoEnded) return;
  player.demoEnded = true;
  player.tutDone = true; // o cartão de ajuda não cobre a tela final
  for (const id of ["tutc", "coach", "dialog", "choice"]) if (byId(id)) byId(id).style.display = "none";
  game.dialog = null;
  game.mode = "fimdemo";
  saveGame();
  // o mago de quem jogou, em tamanho grande
  let mago = "";
  try {
    const cv = document.createElement("canvas");
    cv.width = cv.height = 16 * 16;
    drawRectsOn(cv, heroRects(player.look, "down", true, 0), 16);
    mago = `<img class="mago" src="${cv.toDataURL()}" alt="">`;
  } catch (e) {}
  const el = document.createElement("div");
  el.id = "fimDemo";
  el.setAttribute("role", "dialog");
  el.setAttribute("aria-label", "Final da demo");
  el.innerHTML = `<div class="estrelas"></div><div class="lua"></div><div class="casas"></div>
    <div class="conteudo">
      <div class="lado">
        <div class="selo">FINAL DA DEMO</div>
        <h1>Ecos do Arcano</h1>
        <div class="runas">${ORDER.map((r) => `<span>${runeSVG(r, 40)}</span>`).join("")}</div>
        ${mago}
        <div class="feito">${simTxt || "Você libertou o Ent e recuperou a primeira runa. A aventura continua com mais cinco Guardiões, o Porto, o Pântano, Pedravale, a Torre do Silêncio e o Simulador de Vida."}</div>
      </div>
      <div class="lado">
        <div class="pergunta">Se interessou? Continue jogando!</div>
        <div class="qr"><img src="assets/qr_ecos_itch.png" alt="QR code do jogo"></div>
        <div class="link">${JOGO_COMPLETO.replace("https://", "")}</div>
        <div class="botoes">
          <button class="principal" id="fdJogar">Continuar jogando</button>
          <button class="secundario" id="fdSair">Sair da demo</button>
        </div>
      </div>
    </div>`;
  document.body.appendChild(el);
  byId("fdJogar").onclick = demoFullGame;
  byId("fdSair").onclick = () => setDemo(false);
}
/** Abre o jogo completo: a página do jogo no itch.io numa aba nova; se o navegador bloquear, sai da demo aqui mesmo. */
function demoFullGame() {
  let w = null;
  try {
    w = window.open(JOGO_COMPLETO, "_blank", "noopener");
  } catch (e) {}
  if (!w) setDemo(false);
}
// na tela final as teclas não mexem no jogo (e um Enter sem querer não fecha a tela): só os botões
KEY_HANDLERS.fimdemo = () => {};
function demoRestart() {
  clearSave();
  location.href = location.pathname + "?demo";
}


/* ----- demo = só demonstração: sem visões, sonhos, lembranças nem cenas de história ----- */
const storyDemo = () => player && player.demo && !lifeMode();
function demoQuiet() {
  // marca as cenas da história como já vistas (as runas liberadas de presente disparariam todas)
  const F = (player.flags = player.flags || {});
  F.fragWake = true;
  for (let i = 1; i <= 12; i++) F["frag" + i] = true;
  F.seisRunas = true;
  player.fbSeen = 99;
  player.dreams = 99;
  player.dreamPending = false;
}
{
  // qualquer cena de tela cheia é pulada na demo; o que vem depois dela continua normalmente
  const pcBase = playCine;
  playCine = function (draw, dur, next) {
    if (!storyDemo()) return pcBase.apply(this, arguments);
    if (next) setTimeout(next, 0);
  };
}

/* ===================== DEMO DO SIMULADOR (8 minutos) ===================== */
// Dinheiro infinito nas duas demos: dá para comprar e testar tudo sem se preocupar.
const DEMO_GOLD = 99999;
const SIM_DEMO_S = 8 * 60;
const simZoneOk = (z) => !z || /^(vila|casa|interior|alareal|calabouco|taverna-cima|banheiro|escola)$/.test(z);
// [chave, nome curto, dica]. Em qualquer ordem; a seta aponta a próxima que falta.
const SIM_GOALS = [
  ["job", "Trabalhar", "Pegue um trabalho no Quadro de Trabalhos da praça (a seta mostra onde)."],
  ["talk", "Conversar", "Chegue perto de um morador, aperte E e escolha uma ação no menu em pizza."],
  ["buy", "Comprar", "Siga a seta até uma loja, entre e fale com quem está no balcão para comprar alguma coisa."],
  ["eat", "Comer", "Coma ou beba algo: teclas 1 a 9 na barra de baixo (ou I, inventário)."],
  ["love", "Amor", "O Bot Cupido (o personagem com o coração em cima) está do seu lado: aperte E nele, dê um beijo e tenham um filho."],
  ["death", "Morte", "Aperte B (Livro das Mortes) e escolha um jeito de morrer para ver a cena. Na demo você volta à vida logo depois."],
  ["gov", "Governar", "Você é a realeza nesta demo: vá até a sala do trono do castelo (siga a seta), aperte E no trono e use um dos três decretos."],
];
function simStart() {
  player.demoSim = { t: 0, job: false, talk: false, buy: false, eat: false, love: false, death: false, gov: false, over: false };
  player.tutAsked = true; // sem a pergunta "Primeira vez aqui?" no meio da demo
  player.tutDone = false; // o treino rápido da demo (andar, bolsa, missões, painel)
  player.tutStep = 0;
  // algo para comer e beber já na barra de baixo
  if (typeof addItem === "function") for (const [it, n] of [["pao", 2], ["agua", 2]]) if (ITEMS[it] && itemCount(it) < n) addItem(it, n - itemCount(it));
  // para mostrar o governo, quem joga a demo usa a coroa de Aurélia
  if (typeof throne === "function") throne().aurelia = true;
  if (typeof syncRulers === "function") syncRulers();
  player.gold = DEMO_GOLD; // dinheiro infinito na demo (o relógio repõe)
  // fome e sede pela metade: comer e beber mostram o efeito na hora
  player.food = Math.min(player.food ?? 100, 45);
  player.water = Math.min(player.water ?? 100, 50);
  // a coroa é emprestada pela demo: não conta como golpe de estado
  player.ach = player.ach || {};
  player.ach.golpe = player.ach.golpe || player.day || 1;
  // o regime fica para o teste "Governar" (K): não abre a pergunta sozinha
  if (!player.crownRegime) player.crownRegime = -1;
  saveGame();
  // a cena de abertura (o treino rápido vem logo depois)
  setTimeout(() => demoIntro(true), 300);
}
function simBar() {
  let el = byId("demoSimBar");
  if (!el) {
    el = document.createElement("div");
    el.id = "demoSimBar";
    el.style.cssText = "position:fixed;top:8px;left:50%;transform:translateX(-50%);z-index:60;background:rgba(26,16,40,.9);color:#f2e8d0;border:2px solid #f2c14e;border-radius:12px;padding:6px 14px;font:600 15px/1.3 'Pixelify Sans',sans-serif;display:flex;gap:14px;align-items:center;pointer-events:none;white-space:nowrap;max-width:96vw;overflow:hidden";
    document.body.appendChild(el);
  }
  return el;
}
function simTick(dt) {
  const D = player.demoSim;
  const el = simBar();
  // some nas telas cheias (carreiras, bolsa, loja...): ela tapava o título delas
  const show = (game.mode === "world" || game.mode === "choice" || game.mode === "cutscene") && !D.over;
  el.style.display = show ? "flex" : "none";
  simJobGuide((show && (game.mode === "world" || (game.mode === "choice" && !game.pieAnchor))) || (game.mode === "ges" && !D.over));
  // Governar: conta quando o imposto do reino muda de verdade
  if (D.taxStart === undefined) D.taxStart = player.royalTax || "normal";
  if (!D.gov && (player.royalTax || "normal") !== D.taxStart) simMark("gov");
  // Amor: o Bot Cupido chega quando é a vez dele; o objetivo conta quando nasce o filho
  const nx = SIM_GOALS.find(([k]) => !D[k]);
  if (!D.over && nx && nx[0] === "love" && simTrainDone() && !player.relBot && typeof relBotStart === "function" && game.mode === "world" && !game.dialog) relBotStart();
  if (!D.love && player.relBot && player.kids && player.kids.length > (player.relBot.kids0 || 0)) simMark("love");
  // amor feito: o Bot Cupido se despede (espera o nome do bebê e as falas terminarem)
  if (D.love && player.relBot && game.mode === "world" && !game.dialog && !game.affection && typeof relBotStop === "function")
    relBotStop("O Bot Cupido se despede: a parte de amor e família da demo acabou. O bebê fica na sua casa.");
  if (player.job && player.job.cargo > 0 && !D.over && typeof simJobDone === "function") simJobDone();
  if (game.mode === "title" || D.over) return;
  // o relógio só começa quando o jogador já escolheu a casa e leu as boas-vindas
  const choiceOpen = byId("choice") && byId("choice").style.display !== "none" && byId("choice").style.display !== "";
  // (a escolha da casa abre logo depois das boas-vindas: espera 3 s de jogo livre)
  if (!D.go) D.free = game.mode === "world" && !game.dialog && !choiceOpen ? (D.free || 0) + dt : 0;
  if (!D.go && (D.free > 3 || (player.home && D.free > 0.5)) && simTrainDone() && !byId("demoIntro")) D.go = true;
  if (D.go && !game.paused && game.mode !== "cutscene") D.t += dt;
  const left = Math.max(0, SIM_DEMO_S - D.t);
  const mm = Math.floor(left / 60),
    ss = String(Math.floor(left % 60)).padStart(2, "0");
  // cronômetro grande (fica vermelho no último minuto) e a lista dos três testes
  const late = left < 60;
  const nxt = SIM_GOALS.find(([k]) => !D[k]);
  el.innerHTML =
    `<span style="font-size:22px;color:${late ? "#ff6b5a" : "#f2c14e"};${late && Math.floor(D.t * 2) % 2 ? "opacity:.55" : ""}">⏳ ${mm}:${ss}</span>` +
    SIM_GOALS.map(([k, n]) => `<span style="opacity:${D[k] ? 0.55 : 1}${D[k] ? ";color:#7bd88f" : ""}">${D[k] ? "✓" : "○"} ${n}</span>`).join("") +
    (!D.go ? `<span style="color:#cfc3e6;font-size:12px">o relógio começa depois do treino</span>` : nxt ? `<span style="color:#cfc3e6;font-size:12px">siga a seta dourada</span>` : "");
  // a cada minuto, lembra o que falta
  const next = SIM_GOALS.find(([k]) => !D[k]);
  const minute = Math.floor(D.t / 60);
  if (next && minute !== D.tipAt && game.mode === "world" && !game.dialog) ((D.tipAt = minute), toast(next[2], 4200));
  if (left <= 0) simEnd();
}
/* ----- painel "Como trabalhar": os passos do turno, com o passo da vez aceso ----- */
const simKey = () => (matchMedia("(pointer:coarse)").matches ? "o botão A" : "E");
function simJobSteps() {
  const j = player.job;
  if (!j) return null;
  const p = PROFESSIONS[j.id] || { n: "Tendinha" };
  const K = simKey();
  const tg = typeof findTarget === "function" && game.mode === "world" ? findTarget() : null;
  const L = (tg && tg.l) || "";
  const drop = JOB_DROPS[j.id] && JOB_DROPS[j.id][j.zone];
  let steps, cur;
  if (j.id === "pescador") {
    steps = [
      "Siga a seta dourada até a beira da água.",
      `Fique de frente para a água, aperte ${K} e escolha <b>Pescar</b>.`,
      `Espere o peixe morder (o "!" aparece) e aperte ${K} na hora.`,
      `Briga com o peixe: toque ${K} várias vezes para manter a faixa verde em cima do peixe até a linha encher.`,
    ];
    cur = game.reel ? 3 : game.fish ? 2 : /^Pescar/.test(L) ? 1 : 0;
  } else if (p.tile) {
    const alvo = { lenhador: "uma árvore", fazendeiro: "o trigo da plantação", minerador: "uma pedra" }[j.id] || "o recurso";
    const mouse = matchMedia("(pointer:coarse)").matches ? "o dedo" : "o mouse";
    steps = [
      `Siga a seta dourada até ${alvo}.`,
      `Fique de frente para ${j.id === "fazendeiro" ? "ele" : "ela"} e aperte ${K}: abre o minijogo.`,
      `No minijogo, faça o que está escrito no alto (arraste com ${mouse}). Acertou? O teste acaba e você recebe.`,
    ];
    cur = game.mode === "ges" ? 2 : L.startsWith(p.verb) ? 1 : 0;
  } else if (j.id === "carregador") {
    steps = [`Siga a seta até o armazém e aperte ${K} para pegar uma caixa.`, `Leve a caixa até o lugar que a seta mostra e aperte ${K} na porta.`];
    cur = j.step === "levar" ? 1 : 0;
  } else if (j.id === "guarda") {
    steps = ["Siga a seta até o ponto de patrulha.", `Se aparecer um ladrão, a seta corre atrás dele: chegue perto e aperte ${K} para prender.`];
    cur = (game.walkers || []).some((w) => w.thief) ? 1 : 0;
  } else if (j.id === "feirante" || j.id === "stall") {
    steps = ["Fique na sua banca da feira.", `Quando um cliente chegar, olhe para ele e aperte ${K} antes que ele desista.`];
    cur = (game.jobCustomers || []).length ? 1 : 0;
  } else {
    steps = ["Siga a seta dourada até o local de trabalho.", `Lá dentro, aperte ${K} nas estações e siga as instruções da tela.`];
    cur = player.zone === "interior" ? 1 : 0;
  }
  if (game.mode === "ges" && !p.tile) cur = steps.length - 1;
  return { n: p.n, icon: p.icon || "bag", steps, cur, j };
}
/** Os passos de "Comer", quando é a vez dele na lista (não tem lugar no mapa para a seta apontar). */
function simEatSteps() {
  const D = player.demoSim;
  if (!D || D.eat || player.job || !simTrainDone()) return null;
  const nxt = SIM_GOALS.find(([k]) => !D[k]);
  if (!nxt || nxt[0] !== "eat") return null;
  const H = typeof hotbar === "function" ? hotbar() : [];
  const slot = (id) => H.findIndex((h) => h === id && itemCount(id) > 0);
  const pao = slot("pao"),
    agua = slot("agua");
  const food = Math.round(player.food ?? 100);
  return {
    n: "Comer",
    icon: "bread",
    steps: [
      `Olhe a fome no painel do canto de cima (a barrinha laranja): está em <b>${food}</b> de 100.`,
      pao >= 0 ? `Na barra de baixo, o pão está no espaço <b>${pao + 1}</b>: aperte a tecla <kbd>${pao + 1}</kbd> ou clique nele.` : "Abra a bolsa (<kbd>I</kbd>), escolha uma comida e use <b>Comer</b>.",
      `Pronto: a fome sobe na hora.${agua >= 0 ? ` A água (tecla <kbd>${agua + 1}</kbd>) faz o mesmo com a sede.` : ""}`,
    ],
    cur: 1, // o passo da vez é apertar a tecla do pão (o 1 é só para olhar)
    pulse: pao,
    j: { earned: 0 },
    eat: true,
  };
}
/** "Amor": o Bot Cupido aparece do lado de quem joga; beijo e um filho. */
function simLoveSteps() {
  const D = player.demoSim;
  if (!D || D.love || player.job || !simTrainDone()) return null;
  const nxt = SIM_GOALS.find(([k]) => !D[k]);
  if (!nxt || nxt[0] !== "love") return null;
  return {
    n: "Amor",
    icon: "heart",
    title: "Amor e família",
    steps: [
      "O <b>Bot Cupido</b>, o personagem com o coração em cima, está do seu lado. Ele já é casado com você.",
      "Chegue perto dele e aperte <kbd>E</kbd>. Escolha <b>Beijo apaixonado</b> (ou Beijo na testa) e veja a cena.",
      "Aperte <kbd>E</kbd> nele de novo e escolha <b>Ter um filho agora</b>. Depois é só dar um nome ao bebê.",
    ],
    cur: game.simKiss ? 2 : 1,
    foot: "No jogo completo, você conquista alguém de verdade: amizade, namoro, anel e casamento.",
  };
}
/** "Governar": K abre os Reinos, depois Governar o reino e mudar o imposto (conta quando o imposto muda). */
function simGovSteps() {
  const D = player.demoSim;
  if (!D || D.gov || player.job || !simTrainDone()) return null;
  const nxt = SIM_GOALS.find(([k]) => !D[k]);
  if (!nxt || nxt[0] !== "gov") return null;
  const ops = (game.mode === "choice" && game.choice) || [];
  const tem = (re) => ops.some((o) => re.test(o.t || ""));
  const naSala = player.zone === "interior" && game.inter && game.inter.throne;
  const cur = tem(/^(Baixo|Normal|Alto|Muito|Isento|Zero)/i) || tem(/\(\d+%\)/) || tem(/^Imposto do reino/) ? 2 : naSala ? 1 : 0;
  return {
    n: "Governar",
    icon: "crown",
    title: "Como governar o reino",
    steps: [
      "Siga a seta dourada até o <b>castelo</b> e entre na <b>sala do trono</b>.",
      "Vá até o <b>trono</b> e aperte <kbd>E</kbd> (ou aperte <kbd>K</kbd> e escolha <b>Governar o reino</b>).",
      "Use <b>uma</b> das três opções: mudar o <b>imposto</b>, dar uma <b>festa real</b> ou um <b>banquete</b>. Qualquer uma já conta.",
    ],
    cur,
    foot: `Imposto agora: <b style="color:#f2c14e">${player.royalTax || "normal"}</b>. No jogo completo ainda tem regimes, eleições, golpes e guerra.`,
  };
}
/** "Morte": o Livro das Mortes (B) da demo mostra a cena e quem joga volta à vida. */
function simDeathSteps() {
  const D = player.demoSim;
  if (!D || D.death || player.job || !simTrainDone()) return null;
  const nxt = SIM_GOALS.find(([k]) => !D[k]);
  if (!nxt || nxt[0] !== "death") return null;
  return {
    n: "Morte",
    icon: "skull",
    title: "Como se morre em Cinzaluz",
    steps: ["Aperte <kbd>B</kbd> para abrir o Livro das Mortes.", "Escolha um jeito de morrer e veja a cena (o cenário, o velório e o epitáfio).", "Na demo você volta à vida logo depois e continua jogando."],
    cur: game.mode === "choice" ? 1 : 0,
    foot: "No jogo completo são 30 jeitos de morrer, e a família continua com um herdeiro.",
  };
}
function simJobGuide(on) {
  let el = byId("demoJobGuide");
  const S = on && player.demoSim && !player.demoSim.over ? simJobSteps() || simEatSteps() || simLoveSteps() || simDeathSteps() || simGovSteps() : null;
  // o pão da barra de baixo pisca enquanto é a vez de comer
  document.querySelectorAll("#hotbar .demo-pulsa").forEach((b) => b.classList.remove("demo-pulsa"));
  if (S && S.eat && S.pulse >= 0) {
    const b = document.querySelector(`#hotbar [data-hb="${S.pulse}"]`);
    if (b) b.classList.add("demo-pulsa");
  }
  if (!S) return el && (el.style.display = "none");
  if (!el) {
    el = document.createElement("div");
    el.id = "demoJobGuide";
    el.style.cssText = "position:fixed;left:12px;top:180px;z-index:55;width:min(250px,40vw);background:rgba(26,16,40,.92);color:#f2e8d0;border:2px solid #f2c14e;border-radius:12px;padding:10px 12px;font:13px/1.35 'Pixelify Sans',sans-serif;pointer-events:none;box-shadow:0 4px 14px rgba(0,0,0,.4)";
    document.body.appendChild(el);
  }
  const h =
    `<div style="font-size:15px;color:#f2c14e;margin-bottom:6px">${typeof iconHTML === "function" ? iconHTML(S.icon, 16) : ""} ${S.title || (S.eat ? "Como comer" : "Como trabalhar: " + S.n)}</div>` +
    S.steps
      .map(
        (t, i) =>
          `<div style="display:flex;gap:6px;margin:4px 0;padding:4px 6px;border-radius:6px;${i === S.cur ? "background:rgba(242,193,78,.22);color:#fff" : i < S.cur ? "opacity:.5" : "opacity:.8"}"><b style="color:${i === S.cur ? "#f2c14e" : "#cfc3e6"}">${i < S.cur ? "✓" : i + 1}</b><span>${t}</span></div>`,
      )
      .join("") +
    (S.foot
      ? `<div style="margin-top:6px;font-size:12px;color:#cfc3e6">${S.foot}</div>`
      : S.eat
      ? `<div style="margin-top:6px;font-size:12px;color:#cfc3e6">Comer e beber mantêm você de pé: com fome ou sede, a vida e a energia caem.</div>`
      : `<div style="margin-top:6px;font-size:12px;color:#cfc3e6">Na demo é só um teste: faça <b style="color:#f2c14e">uma vez</b> e pronto, sem turno inteiro.</div>`);
  if (el.dataset.h !== h) ((el.innerHTML = h), (el.dataset.h = h));
  el.style.display = "block";
  // com um menu aberto no meio, o painel fica mais estreito para não cobrir as opções
  el.style.width = game.mode === "choice" ? "200px" : "";
  // governo: a opção da vez pisca em dourado
  document.querySelectorAll("#choice .demo-pulsa").forEach((b) => b.classList.remove("demo-pulsa"));
  if (S.n === "Governar" && game.mode === "choice") {
    // destaca a opção da vez: a sala do trono na porta do castelo, "Governar o reino" no K e, dentro dele, as três opções
    const alvo = /^(Imposto do reino|Dar uma festa real|Banquete para o povo|Governar o reino|Ir para a sala do trono)/;
    const bts = document.querySelectorAll("#choice button");
    (game.choice || []).forEach((o, i) => alvo.test(o.t || "") && bts[i] && bts[i].classList.add("demo-pulsa"));
  }
}
/** Para onde a seta dourada aponta na demo do Simulador (o próximo teste que falta). */
let simBoard = null;
function simTarget() {
  const D = player && player.demoSim;
  if (!D || D.over || !lifeMode()) return null;
  // dentro do castelo, na vez de governar: a seta vai até o trono
  const nxtG = SIM_GOALS.find(([k]) => !D[k]);
  if (player.zone === "interior" && game.inter && game.inter.throne && nxtG && nxtG[0] === "gov") return { x: game.inter.kx, y: game.inter.ky };
  // dentro de uma loja, na vez de comprar: a seta vai até o vendedor no balcão
  if (player.zone === "interior" && game.inter && game.inter.b && game.inter.b.shop && game.inter.kx != null && nxtG && nxtG[0] === "buy") return { x: game.inter.kx, y: game.inter.ky };
  if (player.zone !== "vila") return null;
  const Z = ZONES.vila;
  const near = (list) => {
    let best = null,
      bd = 1e9;
    // posição de agora (os moradores andam pela vila), não a de onde nasceram
    for (const n of list) {
      const [x, y] = typeof npcPos === "function" ? npcPos(n[2]) : n;
      const d = Math.abs(x - player.x) + Math.abs(y - player.y);
      if (d < bd) ((bd = d), (best = { x: Math.round(x), y: Math.round(y) }));
    }
    return best;
  };
  const npcs = Z.npcList || [];
  const isShop = (n) => typeof FRIENDS !== "undefined" && FRIENDS[n[2]] && FRIENDS[n[2]].shop;
  // um alvo para cada objetivo; a seta segue a MESMA ordem do texto da barra
  // ("Agora: ..."), senão ela apontava para uma coisa e o texto pedia outra
  const alvo = {};
  if (!D.job && !player.job) {
    if (!simBoard)
      for (let y = 0; y < Z.h && !simBoard; y++) {
        const x = Z.map[y].indexOf("J");
        if (x >= 0) simBoard = { x, y: y + 1 };
      }
    alvo.job = simBoard;
  }
  if (!D.talk) alvo.talk = near(npcs.filter((n) => !isShop(n)));
  // comprar: a porta da loja mais perto (as lojas da vila abrem pela porta), não o vendedor
  if (!D.buy) {
    let bd = 1e9;
    for (const b of Z.town.bld || []) {
      if (!b.shop || b.style === "taverna" || !b.door) continue;
      const x = b.door[0],
        y = b.y + b.h;
      const d = Math.abs(x - player.x) + Math.abs(y - player.y);
      if (d < bd) ((bd = d), (alvo.buy = { x, y: y - 1 }));
    }
    if (!alvo.buy) alvo.buy = near(npcs.filter(isShop));
  }
  if (!D.love && game.relBot && game.relBot.zone === player.zone) alvo.love = { x: game.relBot.x, y: game.relBot.y };
  if (!D.gov) {
    const c = (Z.town.bld || []).find((b) => /^(castle|palacio|fortaleza)$/.test(b.style));
    if (c && c.door) alvo.gov = { x: c.door[0], y: c.y + c.h };
  }
  // "Comer" é na barra de baixo: não tem lugar para apontar, pula para o próximo
  for (const [k] of SIM_GOALS) {
    if (D[k]) continue;
    if (k === "eat" || k === "death") return null; // comer (barra de baixo) e morte (tecla B): o painel mostra como
    if (alvo[k]) return alvo[k];
  }
  return null;
}
if (DEMO && typeof trappedTarget === "function") {
  // na demo do Simulador a seta da demo vem primeiro (antes ela ficava presa no trabalho)
  const ttBase = trappedTarget;
  trappedTarget = function () {
    if (player && player.demoSim && lifeMode() && !player.demoSim.over) return simTarget() || ttBase.apply(this, arguments);
    return ttBase.apply(this, arguments);
  };
}
function simMark(k) {
  const D = player && player.demoSim;
  if (!D || D[k] || D.over) return;
  D[k] = true;
  const g = SIM_GOALS.find((q) => q[0] === k);
  const next = SIM_GOALS.find(([q]) => !D[q]);
  if (typeof playSound === "function") [659, 880].forEach((f, i) => setTimeout(() => playSound(f, 0.15, "triangle", 0.05), i * 110));
  setTimeout(() => toast(`✓ ${g[1]}!${next ? " Agora: " + next[2] : " Você testou tudo!"}`, 4600), 300);
  // fez tudo: a demo acaba na hora e vai para a tela final (espera a cena ou a conversa da vez terminar)
  if (!next) {
    const fim = () => {
      if (!player.demoSim || player.demoSim.over) return;
      if (game.mode !== "world" || game.dialog || game.deathScene) return setTimeout(fim, 500);
      simEnd();
    };
    setTimeout(fim, 2500);
  }
}
function simEnd() {
  const D = player.demoSim;
  if (D.over) return;
  D.over = true;
  if (byId("demoSimBar")) byId("demoSimBar").style.display = "none";
  if (typeof endJob === "function" && player.job) endJob();
  saveGame();
  const feitos = SIM_GOALS.filter(([k]) => D[k]).map((q) => q[1].toLowerCase());
  demoEndScreen(
    `${feitos.length === SIM_GOALS.length ? "Você testou tudo o que a demo do Simulador de Vida tem" : `Os 8 minutos do Simulador de Vida acabaram${feitos.length ? `. Você testou: ${feitos.join(", ")}` : ""}`}. No jogo completo tem família, casamento, casas, 20 carreiras, eleições, guerra, 50 reinos e 10 países além-mar.`,
  );
}
if (DEMO) {
  // o que a demo do simulador acompanha
  const mark = (k) => player && player.demoSim && lifeMode() && simMark(k);
  // Na demo o trabalho é só um teste: fez a mecânica UMA vez, recebe e acabou
  // (sem turno de 4 horas nem ir entregar na peixaria/marcenaria).
  const simOn = () => player && player.demoSim && lifeMode() && !player.demoSim.over;
  let simDone = false;
  window.simJobDone = function () {
    const j = player.job;
    if (!j || simDone) return;
    simDone = true;
    const p = PROFESSIONS[j.id] || { n: "Tendinha", pay: 5 };
    if (j.cargo > 0) {
      const n = j.cargo;
      j.cargo = 0;
      j.done += n;
      earn(jobPay ? jobPay((p.pay || 5) * n) : (p.pay || 5) * n, `Vendeu ${n} ${p.unit || "item"}(s).`);
    }
    setTimeout(() => {
      simDone = false;
      if (!player.job) return;
      if (game.reel) game.reel = null;
      if (game.fish) game.fish = null;
      endJob("Teste do trabalho feito! Na demo basta uma vez.");
      mark("job");
    }, 900);
  };
  if (typeof startJob === "function") {
    const jBase = startJob;
    startJob = function () {
      const r = jBase.apply(this, arguments);
      if (simOn()) setTimeout(() => toast("Na demo é só um teste: faça o trabalho uma vez. O painel da esquerda mostra cada passo.", 4200), 2600);
      return r;
    };
  }
  if (typeof jobInteract === "function") {
    const jiBase = jobInteract;
    jobInteract = function () {
      const r = jiBase.apply(this, arguments);
      if (simOn() && player.job && player.job.cargo > 0) simJobDone();
      return r;
    };
  }
  if (typeof jobOnFish === "function") {
    const jfBase = jobOnFish;
    jobOnFish = function () {
      const r = jfBase.apply(this, arguments);
      if (simOn() && player.job && player.job.cargo > 0) simJobDone();
      return r;
    };
  }
  if (typeof earn === "function") {
    const eBase = earn;
    earn = function () {
      const r = eBase.apply(this, arguments);
      // trabalhos sem coleta (carregador, guarda, feira, ofícios por dentro): a 1ª tarefa paga já encerra
      if (simOn() && player.job) simJobDone();
      else mark("job");
      return r;
    };
  }
  if (typeof useItemEffect === "function") {
    const uBase = useItemEffect;
    useItemEffect = function (id) {
      const f0 = Math.round(player.food ?? 0),
        w0 = Math.round(player.water ?? 0);
      const r = uBase.apply(this, arguments);
      if (ITEMS[id] && ["food", "cons"].includes(ITEMS[id].tipo)) {
        const f1 = Math.round(player.food ?? 0),
          w1 = Math.round(player.water ?? 0);
        if (player.demoSim && !player.demoSim.over && (f1 !== f0 || w1 !== w0)) setTimeout(() => toast(`${ITEMS[id].nome}: ${f1 !== f0 ? `fome ${f0} → ${f1}` : ""}${f1 !== f0 && w1 !== w0 ? " · " : ""}${w1 !== w0 ? `sede ${w0} → ${w1}` : ""}`, 3200), 900);
        mark("eat");
      }
      return r;
    };
  }
  // na tela de carreiras: os três trabalhos mais fáceis de testar vêm primeiro e marcados
  if (typeof openCareers === "function") {
    const ocBase = openCareers;
    openCareers = function () {
      const r = ocBase.apply(this, arguments);
      const el = byId("careers");
      if (!(el && player && player.demoSim && lifeMode() && !player.demoSim.over)) return r;
      const grid = el.querySelector(".cr-grid");
      const FACEIS = ["lenhador", "fazendeiro", "pescador"];
      // na demo só três trabalhos: os mais rápidos de testar (os outros e os botões extras somem)
      if (grid)
        grid.querySelectorAll(".cr-card").forEach((card) => {
          const b = card.querySelector("[data-job]");
          if (!b || !FACEIS.includes(b.dataset.job)) card.remove();
        });
      el.querySelectorAll(".cr-x").forEach((x) => x.remove());
      for (const id of FACEIS) {
        const card = grid && el.querySelector(`[data-job="${id}"]`) && el.querySelector(`[data-job="${id}"]`).closest(".cr-card");
        if (!card) continue;
        const DESC = { lenhador: "Derrube uma árvore no minijogo do machado.", fazendeiro: "Colha o trigo da plantação no minijogo.", pescador: "Pesque um peixe no rio: espere morder e puxe a linha." };
        const d = card.querySelector("p");
        if (d) d.textContent = DESC[id];
        card.style.outline = "3px solid #f2c14e";
        card.style.outlineOffset = "-3px";
        grid.append(card);
      }
      if (grid) {
        const tip = document.createElement("div");
        tip.style.cssText = "margin:4px 0 10px;padding:8px 12px;border:2px solid #f2c14e;border-radius:10px;background:rgba(242,193,78,.14);color:#f2e8d0;font:14px/1.35 'Pixelify Sans',sans-serif";
        tip.innerHTML = `<b style="color:#f2c14e">Demo:</b> escolha um dos três trabalhos. Depois de clicar em Trabalhar, um painel do lado esquerdo mostra cada passo e as teclas. No jogo completo são mais de 20 carreiras.`;
        grid.before(tip);
      }
      return r;
    };
  }
  // Amor: o beijo no Bot Cupido acende o próximo passo do painel
  if (typeof doInteraction === "function") {
    const diBase = doInteraction;
    doInteraction = function (id, key) {
      if (player && player.demoSim && /^beijo/.test(key)) game.simKiss = true;
      return diBase.apply(this, arguments);
    };
  }
  // Morte: na demo, o Livro das Mortes (B) deixa escolher uma morte para ver a cena; depois volta à vida
  if (typeof openDeathBook === "function") {
    const SIM_MORTES = ["raio", "afogamento", "urso", "engasgo", "frio", "velhice"];
    const odBase = openDeathBook;
    openDeathBook = function () {
      if (!(player && player.demoSim && lifeMode() && !player.demoSim.over && typeof playerDies === "function")) return odBase.apply(this, arguments);
      if (game.mode !== "world" || game.dialog) return;
      choice(
        "Livro das Mortes (demo)",
        "No jogo completo são 30 jeitos de morrer. Escolha um para ver a cena: na demo você volta à vida logo depois.",
        SIM_MORTES.filter((k) => DEATHS[k])
          .map((k) => ({ t: `${DEATHS[k].n}: ${DEATHS[k].how.replace(/\{o\}/g, genderWord("o", "a", "e"))}`, icon: "skull", fn: () => simDeath(k) }))
          .concat([{ t: "Fechar", fn: null }]), // até 7 opções: com mais, o jogo agrupa em categorias
      );
    };
    // a tecla B guardou a função antiga: aponta para a nova
    if (typeof WORLD_SHORTCUTS !== "undefined") WORLD_SHORTCUTS.b = () => openDeathBook();
    function simDeath(k) {
      mark("death");
      const keep = { hp: player.hp, food: player.food, water: player.water, zone: player.zone, x: player.x, y: player.y };
      playerDies(k, {
        after: () => {
          // de volta à vida, no mesmo lugar
          Object.assign(player, { hp: Math.max(keep.hp, 1), food: Math.max(keep.food, 60), water: Math.max(keep.water, 60), sick: null, drunk: 0 });
          if (player.zone !== keep.zone) ((player.zone = keep.zone), (player.x = keep.x), (player.y = keep.y), enterZone(false));
          game.mode = "world";
          saveGame();
          say([["Demo", "E... de volta à vida! Na demo a morte é só para ver a cena. No jogo completo a história continua com um herdeiro da família, ou termina."]]);
        },
      });
    }
  }
  if (typeof openShop === "function") {
    const oBase = openShop;
    openShop = function () {
      mark("buy");
      return oBase.apply(this, arguments);
    };
  }
  if (typeof socialMenu === "function") {
    const sBase = socialMenu;
    socialMenu = function () {
      mark("talk");
      return sBase.apply(this, arguments);
    };
  }
  // escolher uma ação no menu em pizza de um morador também conta como conversa
  if (typeof pickChoice === "function") {
    const pBase = pickChoice;
    pickChoice = function () {
      if (game.pieAnchor) mark("talk");
      return pBase.apply(this, arguments);
    };
  }
  // Sem a escolha "Onde você vai morar?" no começo: a demo já dá a primeira casa (no centro de Cinzaluz)
  if (typeof chooseHome === "function") {
    const chBase = chooseHome;
    chooseHome = function () {
      if (!lifeMode()) return chBase.apply(this, arguments);
      const chOrig = choice;
      let opcoes = null;
      choice = (t, x, o) => (opcoes = o);
      try {
        chBase.apply(this, arguments);
      } finally {
        choice = chOrig;
      }
      const casa = (opcoes || []).find((o) => o && typeof o.fn === "function");
      if (casa) casa.fn();
    };
  }
  // Casas à venda: na demo a porta só avisa (comprar casa fica para o jogo completo)
  if (typeof lifeHouseDoor === "function") {
    const ldBase = lifeHouseDoor;
    lifeHouseDoor = function (b) {
      if (lifeMode() && typeof houseAt === "function") {
        const h = houseAt(player.zone, b.door[0], b.y + b.h - 1);
        if (h && h.key !== STARTER_HOUSE && !(player.houses || []).includes(h.key)) {
          toast("Na demo as casas não estão à venda. Comprar, alugar e se mudar ficam para o jogo completo.", 3200);
          return true;
        }
      }
      return ldBase.apply(this, arguments);
    };
  }
  // o trono abre o menu de governar (com as três opções)
  {
    const naDemoTrono = (x, y) =>
      player && player.demoSim && lifeMode() && player.zone === "interior" && game.inter && game.inter.throne && game.inter.who && game.inter.who.kind === "me" && ((x === game.inter.kx && y === game.inter.ky) || tileAt("interior", x, y) === "Q");
    const ttBase2 = targetAt;
    targetAt = function (x, y) {
      if (naDemoTrono(x, y)) return "Governar o reino (trono)";
      return ttBase2.apply(this, arguments);
    };
    const iaBase2 = interactAt;
    interactAt = function (x, y) {
      if (naDemoTrono(x, y)) return royalMenu();
      return iaBase2.apply(this, arguments);
    };
  }
  // (Governar conta quando o imposto muda: veja simTick)
  // Na demo, o menu de monarca mostra só 3 opções para testar (como os 3 trabalhos)
  if (typeof choice === "function") {
    const chBase = choice;
    choice = function (title, text, opts) {
      // porta do castelo: só a opção certa (a sala do trono)
      if (player && player.demoSim && lifeMode() && Array.isArray(opts) && opts.some((o) => /^Ir para a sala do trono/.test(o.t || "")))
        return chBase.call(this, title, "Na demo, o castelo leva direto à sala do trono.", opts.filter((o) => /^Ir para a sala do trono/.test(o.t || "")));
      // menu dos Reinos (K): sem "Política e governo", fica só "Governar o reino"
      if (player && player.demoSim && lifeMode() && Array.isArray(opts) && opts.some((o) => /^Política e governo/.test(o.t || "")))
        return chBase.call(this, title, text, opts.filter((o) => !/^Política e governo/.test(o.t || "")));
      if (player && player.demoSim && lifeMode() && Array.isArray(opts) && opts.some((o) => /^Imposto do reino/.test(o.t || "")) && opts.some((o) => /festa real/i.test(o.t || ""))) {
        const TRES = [/^Imposto do reino/, /^Dar uma festa real/, /^Banquete para o povo/];
        // festa e banquete também contam como "Governar" (o imposto conta quando muda)
        const fica = TRES.map((re) => opts.find((o) => re.test(o.t || "")))
          .filter(Boolean)
          .map((o) => (/^Imposto/.test(o.t) ? o : { ...o, fn: () => (o.fn && o.fn(), setTimeout(() => simMark("gov"), 600)) }));
        const fechar = opts.find((o) => /^Fechar/.test(o.t || "")) || { t: "Fechar", fn: null };
        // título diferente: o Gabinete do Reino não entra (ele se acrescenta ao menu com o título original)
        return chBase.call(this, `${title} (demo)`, "Na demo, três decretos para testar. No jogo completo tem gabinete, leis, guerra, corte, eleições e golpes.", fica.concat([fechar]));
      }
      return chBase.apply(this, arguments);
    };
  }
  // sem sair de Cinzaluz: as saídas da vila não levam a outro reino
  if (typeof simTravel === "function") {
    const stBase = simTravel;
    simTravel = function () {
      if (player && player.demoSim) return toast("Na demo do Simulador você fica em Cinzaluz. Os outros reinos chegam no jogo completo!", 2600), true;
      return stBase.apply(this, arguments);
    };
  }
}

if (DEMO) {
  // um espaço de jogo salvo só da demo
  if (typeof slotKey === "function") {
    const sk = slotKey;
    slotKey = (i) => sk(i) + "-demo";
  }
  // tela de título: só o Modo História, com o selo DEMO
  addEventListener("DOMContentLoaded", demoTitle);
  if (document.readyState !== "loading") demoTitle();
  function demoTitle() {
    const life = byId("btnLife");
    if (life) {
      const t = life.querySelector("span:not(.mode-ic)");
      if (t) t.textContent = "Demo de 8 minutos em Cinzaluz: trabalhar, conversar, comprar, comer, amor e família, a morte e o governo do reino.";
    }
    const sub = document.querySelector("#title .sub");
    if (sub && !byId("demoTag")) sub.insertAdjacentHTML("afterend", `<div id="demoTag" style="margin:6px auto;padding:4px 12px;border:2px solid #f2c14e;border-radius:8px;color:#f2c14e;font-weight:700;letter-spacing:.12em;width:max-content">DEMO · Prólogo e a primeira runa</div>`);
  }

  // começa do zero, guiada (os cartões de tutorial ficam ligados)
  const sgBase = startGame;
  startGame = function () {
    const r = sgBase.apply(this, arguments);
    if (player && player.name && lifeMode() && !player.demoSim) simStart();
    if (player && player.name && !lifeMode() && !player.demo) {
      player.demo = true;
      player.tutDone = false;
      player.tutAsked = true;
      player.tutStep = 0;
      player.gold = DEMO_GOLD;
      // na demo as seis runas e todos os feitiços já vêm liberados para testar
      player.runes = ORDER.slice();
      if (typeof SPELLS !== "undefined") player.spells = Object.keys(SPELLS);
      demoQuiet();
      saveGame();
      // a cena de abertura e depois o treino rápido
      setTimeout(() => demoIntro(false), 300);
    }
    return r;
  };

  // regiões fora da primeira parte ficam fechadas (no Simulador: só Cinzaluz)
  let lastOk = null;
  const zoneOk = (z) => (lifeMode() ? simZoneOk(z) : demoZoneOk(z));
  const ezBase = enterZone;
  enterZone = function () {
    if (player && (player.demo || player.demoSim) && !zoneOk(player.zone) && lastOk) {
      [player.zone, player.x, player.y] = lastOk;
      player.rx = player.x;
      player.ry = player.y;
      const r = ezBase.call(this, false);
      setTimeout(() => toast(lifeMode() ? "Na demo do Simulador você fica em Cinzaluz. Os outros reinos chegam no jogo completo!" : "Na demo, só a primeira parte está aberta: Cinzaluz e o Bosque. O resto do reino chega no jogo completo!", 3200), 50);
      return r;
    }
    return ezBase.apply(this, arguments);
  };
  if (typeof journey === "function") {
    const jBase = journey;
    journey = function (to) {
      if (player && (player.demo || player.demoSim) && !zoneOk(to)) return toast("Na demo, a viagem para outras regiões está fechada.", 2600);
      return jBase.apply(this, arguments);
    };
  }

  // avisa o próximo objetivo e termina a demo quando o Ent é libertado
  let lastStep = null;
  const upBase = update;
  update = function (dt) {
    upBase(dt);
    if (player && (player.demo || player.demoSim) && player.gold < DEMO_GOLD / 2) player.gold = DEMO_GOLD;
    if (player && player.demoSim && lifeMode()) {
      if (simZoneOk(player.zone)) lastOk = [player.zone, player.x, player.y];
      return simTick(dt);
    }
    if (!player || !player.name || lifeMode() || !player.demo) return;
    if (!player.fbSeen || player.fbSeen < 99) demoQuiet();
    if (demoZoneOk(player.zone)) lastOk = [player.zone, player.x, player.y];
    if (game.mode !== "world" || game.dialog) return;
    if (demoOver()) return demoEndScreen();
    const s = curStep();
    if (s && s.id !== lastStep) {
      if (lastStep) toast(`Próximo objetivo: ${s.t}`, 3400);
      lastStep = s.id;
    }
  };
}

/* ===================== CENA DE ABERTURA E TREINO RÁPIDO (as duas demos) ===================== */
// Antes de jogar: uma cena curta (noite em Cinzaluz, o mago de quem joga chegando)
// com a história em poucas frases e um quadro com os controles. Depois, um
// "Treino rápido" grande no alto da tela: andar, abrir a bolsa, ver as missões
// e a Jornada (ou o painel do Simulador). Na demo do Simulador o relógio dos
// 8 minutos só começa quando o treino acaba.
const DEMO_TOUCH = matchMedia("(pointer:coarse)").matches;
const kb = (k, touch) => (DEMO_TOUCH ? `<b>${touch}</b>` : `<kbd>${k}</kbd>`);
function demoTutSteps() {
  const sim = lifeMode();
  const andar = { t: DEMO_TOUCH ? "Ande: arraste o dedo no lado esquerdo da tela (o direcional aparece ali)." : "Ande pela vila com <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> ou as setas.", done: () => game.tutMoved >= 4, pulse: null };
  // no celular a bolsa, as missões e a Jornada ficam dentro do botão Menu
  const bolsa = { t: DEMO_TOUCH ? "Abra a bolsa: toque em <b>Menu</b> e depois em <b>Mochila</b>. Ali ficam a comida, as poções e as roupas. Depois feche no <b>✕</b>." : "Abra a bolsa: <kbd>I</kbd>. Ali ficam a comida, as poções e as roupas. Depois feche com <kbd>Esc</kbd>.", done: () => game.mode === "inv", pulse: DEMO_TOUCH ? "optb" : null };
  const missoes = { t: DEMO_TOUCH ? "Veja as missões: <b>Menu</b> e depois <b>Missões</b>. Mostra o que fazer agora e o que vem depois." : "Veja as missões: <kbd>Q</kbd>. Mostra o que fazer agora e o que vem depois.", done: () => game.mode === "quests", pulse: DEMO_TOUCH ? "optb" : null };
  if (!sim)
    return [
      andar,
      bolsa,
      ...(DEMO_TOUCH ? [] : [missoes]), // no celular da História, as missões ficam no alto da tela (o objetivo)
      { t: DEMO_TOUCH ? "Abra a sua Jornada: <b>Menu</b> e depois <b>Jornada</b>. É o diário de tudo o que você fez, salvou e escolheu." : "Abra a sua Jornada: <kbd>J</kbd>. É o diário de tudo o que você fez, salvou e escolheu.", done: () => game.mode === "jornada", pulse: DEMO_TOUCH ? "optb" : null },
      { t: `Converse: chegue perto de alguém e aperte ${kb("E", "o botão A")}.`, done: () => game.mode === "choice" || !!game.dialog, pulse: "tA" },
      { t: "Pronto! Agora siga a <b style='color:var(--gold)'>seta dourada</b>: ela sempre mostra o próximo passo da história.", done: () => game.tutT > 7, pulse: null },
    ];
  return [
    andar,
    bolsa,
    missoes,
    { t: "Olhe o painel no canto de cima: vida, ouro e as necessidades (fome, sede, energia, higiene e diversão). Se uma acabar, você passa mal.", done: () => game.tutT > 6, pulse: "hud" },
    { t: "Treino feito! O relógio de 8 minutos começou. A lista no alto mostra o que testar, e a <b style='color:var(--gold)'>seta dourada</b> leva até lá.", done: () => game.tutT > 6, pulse: null },
  ];
}
const demoTutOn = () => DEMO && player && (player.demo || player.demoSim) && !player.tutDone;
/** O treino do Simulador já passou da parte em que o relógio fica parado? */
const simTrainDone = () => player.tutDone || (player.tutStep || 0) >= demoTutSteps().length - 1;

if (DEMO) {
  const tsBase = tutSteps;
  tutSteps = function () {
    return player && (player.demo || player.demoSim) ? demoTutSteps() : tsBase.apply(this, arguments);
  };
  // o cartão fica grande, no alto e no meio; o botão da vez pisca (celular)
  const stBase = showTut;
  showTut = function (text, i, n) {
    stBase.apply(this, arguments);
    const el = byId("coach");
    if (!el || !(player.demo || player.demoSim)) return;
    el.classList.add("demo-coach");
    const h = el.querySelector(".tut-h");
    if (h && h.firstChild && !h.dataset.demo) {
      h.innerHTML = h.innerHTML.replace("Primeiros passos", "Treino rápido");
      h.dataset.demo = "1";
      const sk = byId("tutskip");
      if (sk)
        sk.onclick = () => {
          player.tutDone = true;
          saveGame();
          hideTut();
        };
    }
    const intro = byId("demoIntro");
    const show = !intro && !game.dialog && ["world", "inv", "quests", "jornada"].includes(game.mode);
    el.style.display = show ? "block" : "none";
    const st = demoTutSteps()[Math.min(i, n - 1)];
    document.querySelectorAll(".demo-pulsa").forEach((b) => b.classList.remove("demo-pulsa"));
    if (st && st.pulse && byId(st.pulse)) byId(st.pulse).classList.add("demo-pulsa");
  };
  const htBase = hideTut;
  hideTut = function () {
    document.querySelectorAll(".demo-pulsa").forEach((b) => b.classList.remove("demo-pulsa"));
    return htBase.apply(this, arguments);
  };
}

function demoIntro(sim, onEnd) {
  if (byId("demoIntro")) return;
  let mago = "";
  try {
    const frames = [0, 1].map((f) => {
      const cv = document.createElement("canvas");
      cv.width = cv.height = 16 * 16;
      drawRectsOn(cv, heroRects(player.look, "right", true, f), 16);
      return cv.toDataURL();
    });
    mago = frames;
  } catch (e) {}
  const runas = typeof runeSVG === "function" ? `<div class="runas">${ORDER.map((r) => `<span>${runeSVG(r, 40)}</span>`).join("")}</div>` : "";
  const nome = (player.name || "aprendiz").replace(/[<>&"]/g, "");
  const T = DEMO_TOUCH;
  const teclas = sim
    ? [["Andar", T ? "Dedo à esquerda" : "WASD / setas"], ["Interagir e menu pizza", T ? "Botão A" : "E"], ["Bolsa", T ? "Menu → Mochila" : "I"], ["Missões", T ? "Menu → Missões" : "Q"], ["Governar o reino", T ? "Menu → Governar" : "K"], ["Comer e beber", T ? "Barra de baixo" : "1 a 9"]]
    : [["Andar", T ? "Dedo à esquerda" : "WASD / setas"], ["Conversar e interagir", T ? "Botão A" : "E"], ["Bolsa", T ? "Menu → Mochila" : "I"], ["Missões", T ? "Objetivo no alto" : "Q"], ["Jornada", T ? "Menu → Jornada" : "J"], ["Mapa", T ? "Menu → Mapa" : "M"]];
  const cenas = sim
    ? [
        { f: "Amanhece em <b>Cinzaluz</b>, a capital do Reino de Aurélia. Os sinos tocam, o mercado abre, a fumaça sobe das chaminés.", dia: true },
        { f: `Hoje, <b>${nome}</b>, a vida é sua: trabalhar, fazer amigos, comprar, comer, namorar, ter um filho, ver como se morre em Cinzaluz... e, só nesta demo, usar a <b>coroa de Aurélia</b>.`, dia: true },
        { f: "Você tem <b>8 minutos</b>. O relógio só começa depois de um treino rápido de 1 minuto.", dia: true, teclas: true },
      ]
    : [
        { f: "Há trezentos anos, o mago <b>Vesper</b> aprisionou as seis runas. Desde então, o mundo esqueceu como cantar." },
        { f: /^aprendiz$/i.test(nome) ? "Na Vila de Cinzaluz, um jovem aprendiz ainda ouve o eco da magia perdida..." : `Na Vila de Cinzaluz, um jovem aprendiz chamado <b>${nome}</b> ainda ouve o eco da magia perdida...`, runas: true },
        { f: "Nesta demo, você treina, explora Cinzaluz e o Bosque e liberta o primeiro Guardião, o <b>Ent</b>. As seis runas já estão com você.", runas: true },
        { f: "Antes de começar, um treino rápido. Estes são os controles:", teclas: true },
      ];
  const el = document.createElement("div");
  el.id = "demoIntro";
  el.setAttribute("role", "dialog");
  el.setAttribute("aria-label", "Abertura da demo");
  el.innerHTML = `<div class="estrelas"></div><div class="lua"></div><div class="casas"></div>${mago ? `<img class="andando" alt="" src="${mago[0]}">` : ""}<div class="quadro"></div>`;
  document.body.appendChild(el);
  const img = el.querySelector(".andando");
  let fr = 0;
  const anim = img && setInterval(() => ((fr ^= 1), (img.src = mago[fr])), 260);
  let i = -1;
  const fim = () => {
    if (!byId("demoIntro")) return;
    clearInterval(anim);
    removeEventListener("keydown", teclado, true);
    el.remove();
    playSound && playSound(660, 0.12, "triangle");
    onEnd && onEnd();
  };
  const passo = () => {
    i++;
    if (i >= cenas.length) return fim();
    const c = cenas[i];
    el.classList.toggle("dia", !!c.dia);
    const ultima = i === cenas.length - 1;
    el.querySelector(".quadro").innerHTML =
      `<div class="selo">${sim ? "DEMO · SIMULADOR DE VIDA" : "DEMO · MODO HISTÓRIA"}</div>` +
      (c.runas ? runas : "") +
      `<div class="fala" key="${i}">${c.f}</div>` +
      (c.teclas ? `<div class="teclas">${teclas.map(([a, k]) => `<div class="tecla"><kbd>${k}</kbd><span>${a}</span></div>`).join("")}</div>` : "") +
      `<div class="pontos">${cenas.map((_, k) => `<i class="${k === i ? "on" : ""}"></i>`).join("")}</div>` +
      `<div class="botoes">${ultima ? "" : `<button class="secundario" id="diPular">Pular</button>`}<button class="principal" id="diSeguir">${ultima ? "Começar o treino" : "Continuar"}</button></div>`;
    byId("diSeguir").onclick = passo;
    if (byId("diPular")) byId("diPular").onclick = () => ((i = cenas.length - 2), passo());
    try {
      byId("diSeguir").focus();
    } catch (e) {}
    playSound && playSound(520 + i * 60, 0.08, "sine");
  };
  // enquanto a cena estiver aberta, o teclado não mexe no jogo de trás
  function teclado(e) {
    e.stopImmediatePropagation();
    e.preventDefault();
    if (e.repeat) return;
    const k = e.key.toLowerCase();
    if (k === "enter" || k === " " || k === "e" || k === "arrowright") passo();
    else if (k === "escape") ((i = cenas.length - 2), passo());
  }
  addEventListener("keydown", teclado, true);
  passo();
}
