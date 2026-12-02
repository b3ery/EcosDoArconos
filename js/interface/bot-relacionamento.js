/**
 * ECOS DO ARCANO — bot-relacionamento.js
 * Bot de teste para o Simulador: um personagem inventado (o "Bot Cupido",
 * que não é ninguém da turma) que já chega casado com quem joga, para testar
 * rápido as mecânicas de beijo e de filhos sem precisar namorar do zero.
 *  - Liga e desliga pelo painel TESTES (F9), só no Simulador.
 *  - Segue quem joga pela vila. Aperte E nele para o menu de teste:
 *    beijo no rosto, beijo apaixonado, todas as interações (menu em pizza),
 *    e ter UM filho agora (só para mostrar que dá para ter filhos).
 *    O menu do casal de verdade (o mesmo de casa) continua em "Todas as interações".
 *  - Desligar devolve o cônjuge de antes (se havia); os filhos ficam.
 * Modifica (envolve): crewDrawList, characterAt, targetAt, interactAt, update.
 */

"use strict";

const BOT_ID = "botCupido";
function botDefine() {
  if (NPCS[BOT_ID]) return;
  NPCS[BOT_ID] = {
    nome: "Bot Cupido, personagem de teste",
    robe: "#e86ab0",
    hat: null,
    hair: "#7a3a5a",
    talk: () => [["Bot Cupido", pickOne(["Bip! Pronto para testar o amor.", "Sou só um teste, mas o carinho é de verdade. Bip.", "Beijo, filho ou os dois? Escolhe aí."])]],
  };
  FRIENDS[BOT_ID] = { fav: "flor", r80: ["flor", 1] };
  if (typeof PERSONALITIES !== "undefined") PERSONALITIES[BOT_ID] = "gentil";
  if (typeof NPC_GENDER !== "undefined") NPC_GENDER[BOT_ID] = "f";
  if (typeof ROMANCE !== "undefined" && !ROMANCE.includes(BOT_ID)) ROMANCE.push(BOT_ID);
}
const botOn = () => !!(player && player.relBot && lifeMode() && typeof DEMO !== "undefined" && DEMO);

/** Liga o bot: casado com quem joga, amizade cheia, do lado do jogador. */
function relBotStart() {
  if (!lifeMode()) return toast("O bot de relacionamento é do Simulador de Vida.", 2400);
  botDefine();
  if (!player.relBot) player.relBot = { prevSpouse: player.spouse && player.spouse !== BOT_ID ? player.spouse : null, prevMarried: player.married || null, kids0: (player.kids || []).length };
  player.spouse = BOT_ID;
  player.married = player.married && player.spouse === BOT_ID ? player.married : player.day;
  player.rel[BOT_ID] = 100;
  player.kids = player.kids || [];
  game.relBot = { x: player.x, y: player.y + 1, rx: player.x, ry: player.y + 1, dir: "down", zone: player.zone };
  saveGame();
  toast("Bot Cupido chegou, já casado com você. Aperte E nele para testar beijos e filhos.", 4200);
}
function relBotStop(msg) {
  if (!player.relBot) return;
  const prev = player.relBot.prevSpouse;
  player.spouse = prev || null;
  player.married = prev ? player.relBot.prevMarried : null;
  delete player.rel[BOT_ID];
  player.relBot = null;
  game.relBot = null;
  saveGame();
  if (msg) return toast(msg, 3600);
  toast(prev ? `Bot desligado. ${NPCS[prev] ? NPCS[prev].nome.split(",")[0] : "Seu cônjuge"} voltou a ser seu cônjuge.` : "Bot desligado. Os filhos continuam na família.", 3200);
}

/** Roda uma interação de verdade do jogo (a mesma do menu em pizza). */
function relBotInter(key) {
  const B = game.relBot;
  game.pieAnchor = B ? { x: B.x, y: B.y } : null;
  // depois do beijo, volta para ESTE menu (com "Ter um filho"), não para o menu em pizza geral
  game.relBotBack = true;
  if (typeof doInteraction === "function" && INTER_BY_KEY[key]) doInteraction(BOT_ID, key);
}
{
  const oipBase = openInterPanel;
  openInterPanel = function (id) {
    if (id === BOT_ID && game.relBotBack) {
      game.relBotBack = false;
      return relBotMenu();
    }
    return oipBase.apply(this, arguments);
  };
}
/** Beijo com a MESMA cena do jogo normal (os dois de perto, corações); depois volta ao menu do bot. */
function relBotKiss(key) {
  game.simKiss = true;
  game.relBotAfterAff = true;
  if (typeof hidePie === "function") hidePie();
  game.pieAnchor = null;
  playAffection(key, { id: BOT_ID });
}
/** Ter um filho agora: usa a conversa de verdade do casal, sem esperar 1 dia desde o último bebê. */
function relBotBaby() {
  player.kids.forEach((k) => {
    if (!k.adopted && k.born >= player.day) k.born = player.day - 1;
  });
  familyMenu({ kind: "spouse", id: BOT_ID });
  // o menu do casal é dividido em categorias: "ter um filho" fica dentro de "Família"
  const acha = (re) => (game.choice || []).findIndex((o) => re.test(o.t));
  let i = acha(/ter um filho/i);
  if (i < 0 && acha(/^Família/i) >= 0) {
    pickChoice(acha(/^Família/i));
    i = acha(/ter um filho/i);
  }
  if (i >= 0) pickChoice(i);
  else toast("A opção de ter filho não apareceu (veja o menu do casal).", 2400);
}
/** Menu do bot: no máximo 7 opções (com mais, o jogo agrupa em categorias e esconde as de teste). */
function relBotMenu() {
  // fecha o menu em pizza de interações que estiver aberto (senão ele fica desenhado por cima)
  if (typeof hidePie === "function") hidePie();
  if (typeof closeInterPanel === "function" && game.ipId) closeInterPanel();
  game.ipId = null;
  const B = game.relBot;
  game.pieAnchor = B ? { x: B.x, y: B.y } : null;
  // o teste é de UM filho: depois que ele nasce, a opção some
  const meu = player.kids.slice(player.relBot.kids0 || 0);
  const filho = meu[0];
  const n = player.kids.length;
  choice("Bot Cupido (teste)", `Casado com você desde o dia ${player.married}. Amizade ${friendship(BOT_ID)}/100 · Filhos: ${n ? player.kids.map((k) => `${k.name} (${kidStage(k).n})`).join(", ") : "nenhum ainda"}.`, [
    { t: "Beijo apaixonado", icon: "heart", fn: () => relBotKiss("kiss") },
    { t: "Beijo na testa", icon: "blush", fn: () => relBotKiss("forehead") },
    { t: "Todas as interações (menu em pizza)", icon: "chat", fn: () => ((game.relBotBack = false), (game.pieAnchor = B ? { x: B.x, y: B.y } : null), openInterPanel(BOT_ID)) },
    ...(filho ? [] : [{ t: "Ter um filho agora", icon: "gift", fn: relBotBaby }]),
    { t: "Desligar o bot", icon: "door", fn: relBotStop },
    { t: "Fechar", fn: null },
  ]);
}

{
  // segue quem joga, um passo atrás
  const upBase = update;
  update = function (dt) {
    upBase(dt);
    if (!botOn()) return;
    botDefine();
    let B = game.relBot;
    if (!B || B.zone !== player.zone) B = game.relBot = { x: player.x, y: player.y + 1, rx: player.x, ry: player.y + 1, dir: "down", zone: player.zone };
    const d = Math.abs(B.x - player.x) + Math.abs(B.y - player.y);
    if (d > 2 && game.mode === "world") {
      B.t = (B.t || 0) + dt;
      if (B.t > 0.18) {
        B.t = 0;
        const dx = Math.sign(player.x - B.x),
          dy = Math.sign(player.y - B.y);
        const nx = Math.abs(player.x - B.x) >= Math.abs(player.y - B.y) ? B.x + dx : B.x,
          ny = nx === B.x ? B.y + dy : B.y;
        if (walkable(player.zone, nx, ny) && !(nx === player.x && ny === player.y)) {
          B.dir = nx > B.x ? "right" : nx < B.x ? "left" : ny > B.y ? "down" : "up";
          B.x = nx;
          B.y = ny;
        } else if (d > 6) ((B.x = player.x), (B.y = player.y + 1));
      }
    }
    if (game.relBotAfterAff && !game.affection && game.mode === "world" && !game.dialog) ((game.relBotAfterAff = false), relBotMenu());
    B.rx += (B.x - B.rx) * Math.min(1, dt * 10);
    B.ry += (B.y - B.ry) * Math.min(1, dt * 10);
  };
  const cdBase = crewDrawList;
  crewDrawList = function (list, t) {
    cdBase(list, t);
    const B = game.relBot;
    if (!botOn() || !B || B.zone !== player.zone) return;
    list.push({
      y: B.ry,
      draw: () => {
        const X = B.rx * TILE,
          Y = B.ry * TILE;
        ctx.fillStyle = "rgba(0,0,0,.25)";
        ctx.beginPath();
        ctx.ellipse(X + 16, Y + 30, 9, 3, 0, 0, 7);
        ctx.fill();
        const moving = Math.abs(B.x - B.rx) + Math.abs(B.y - B.ry) > 0.05;
        drawSprite(wizardRects("#e86ab0", null, "#7a3a5a", null, B.dir, moving ? Math.floor(t * 6) % 2 : 0), X, Y, 2, false);
        if (typeof drawPixelIcon === "function") drawPixelIcon("heart", X + 16, Y - 8 + Math.sin(t * 3) * 2);
      },
    });
  };
  const atBot = (x, y) => botOn() && game.relBot && game.relBot.zone === player.zone && game.relBot.x === x && game.relBot.y === y;
  const caBase = characterAt;
  characterAt = function (x, y) {
    return atBot(x, y) || caBase.apply(this, arguments);
  };
  const tgBase = targetAt;
  targetAt = function (x, y) {
    if (atBot(x, y)) return "Bot Cupido (teste de beijos e filhos)";
    return tgBase.apply(this, arguments);
  };
  const iaBase = interactAt;
  interactAt = function (x, y) {
    if (atBot(x, y)) return relBotMenu();
    return iaBase.apply(this, arguments);
  };
  // o nome do bot volta junto com o jogo salvo
  addEventListener("load", () => setTimeout(() => player && player.relBot && botDefine(), 0));
}

// nos cards do painel TESTES (F9): na aba Apresentação (a primeira) e na Começo, só no Simulador
// só na demo da apresentação: o jogo completo não ganha o card
if (typeof DEV_ACTIONS !== "undefined" && typeof DEMO !== "undefined" && DEMO) {
  const card = ["Relacionamento: bot de beijos e filho", "heart", () => (closeDevPanel(), player.relBot ? relBotMenu() : relBotStart()), () => !!(player && player.relBot), "vida"];
  if (DEV_ACTIONS.demo) DEV_ACTIONS.demo.push(card);
}
