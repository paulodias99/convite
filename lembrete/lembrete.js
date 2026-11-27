/* ===================================================================
   /lembrete — Rebeca & Paulo
   1) contagem regressiva até o casamento
   2) confirmação de presença (mesma planilha Google do convite)
   3) lista de presentes simbólica — todo item termina no Pix
   =================================================================== */

(function () {
  "use strict";

  /* ---------- CONFIGURAÇÃO (edite aqui) ---------- */

  // data/hora do casamento no horário de Fortaleza (UTC-3)
  const DATA_CASAMENTO = new Date("2027-01-10T16:00:00-03:00");

  const PIX_CHAVE = "85988581570";

  // mesma URL do Apps Script usada em ../script.js
  const PLANILHA_URL =
    "https://script.google.com/macros/s/AKfycbya6WEkwsjzRRYsGYucmZHHLL4wzWNJG_FIRWYcYsSZ6vxEAkL3zHwE3hcPu0xkPB8rjg/exec";

  // Lista de presentes: troque nomes, emojis e valores à vontade.
  // valor: null = o convidado escolhe quanto quer dar.
  const PRESENTES = [
    // detalhe (opcional) = linha menor embaixo do nome
    { emoji: "🍕", nome: "Noite de pizza em família", valor: 100 },
    { emoji: "🛒", nome: "Primeira compra do mês", valor: 120 },
    { emoji: "🍽️", nome: "Jantar romântico", valor: 150 },
    { emoji: "👶", nome: "Babá para as crianças", detalhe: "para os papais curtirem", valor: 180 },
    { emoji: "🎨", nome: "Reforma do quarto da Alice e do Efraim", valor: 200 },
    { emoji: "⛽", nome: "Gasolina da lua de mel", valor: 250 },
    { emoji: "🏖️", nome: "Passeio na lua de mel", valor: 300 },
    { emoji: "🏨", nome: "Uma diária da lua de mel", valor: 400 },
    { emoji: "😅", nome: "Ajude o Paulo a pagar a festa", detalhe: "ele não negou nada à Rebeca", valor: 500 },
    { emoji: "💛", nome: "Presente do seu jeito", valor: null },
  ];

  const $ = (id) => document.getElementById(id);
  const reais = (v) => "R$ " + v.toLocaleString("pt-BR");

  /* =============================================================
     1) CONTAGEM REGRESSIVA
     ============================================================= */
  (function contagem() {
    const caixa = $("contagem"), fim = $("contagemFim"), saudacao = $("saudacao");
    const dois = (n) => String(n).padStart(2, "0");
    let timer = null;

    function tique() {
      const falta = DATA_CASAMENTO - Date.now();

      if (falta <= 0) {
        clearInterval(timer);
        caixa.hidden = true;
        fim.hidden = false;
        // até 12h depois do início ainda é "o dia"; depois disso, já casamos
        const ehHoje = falta > -12 * 3600 * 1000;
        fim.textContent = ehHoje ? "É hoje!" : "Casamos!";
        saudacao.textContent = ehHoje
          ? "O grande dia chegou"
          : "Obrigado por fazer parte da nossa história";
        return;
      }

      const s = Math.floor(falta / 1000);
      const dias = Math.floor(s / 86400);
      $("cDias").textContent = dias;
      $("cHoras").textContent = dois(Math.floor((s % 86400) / 3600));
      $("cMin").textContent = dois(Math.floor((s % 3600) / 60));
      $("cSeg").textContent = dois(s % 60);

      if (dias === 0) saudacao.textContent = "É amanhã… ou melhor, é já já!";
      else if (dias <= 7) saudacao.textContent = "É nesta semana! Falta muito pouco";
    }

    tique();
    timer = setInterval(tique, 1000);
  })();

  /* =============================================================
     2) CONFIRMAÇÃO DE PRESENÇA (Google Sheets via Apps Script)
     ============================================================= */
  const inputNome = $("inputNome");
  const btnPesquisar = $("btnPesquisar");
  const resultados = $("resultados");
  const feedback = $("feedback");

  const semAcento = (t) => (t || "").trim().toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

  let lista = null; // null = não carregou
  const carregando = (async function carregar() {
    try {
      const r = await fetch(PLANILHA_URL, { cache: "no-store" });
      if (r.ok) {
        const dados = await r.json();
        if (Array.isArray(dados) && dados.length) lista = dados;
      }
    } catch {}
  })();

  function avisar(texto, tipo) {
    feedback.textContent = texto;
    feedback.className = "feedback" + (tipo ? " " + tipo : "");
  }

  async function pesquisar() {
    avisar("");
    resultados.innerHTML = "";
    const q = semAcento(inputNome.value);
    if (!q) { avisar("Digite seu nome.", "erro"); inputNome.focus(); return; }

    if (!lista) {
      btnPesquisar.disabled = true;
      avisar("Buscando a lista de convidados…");
      await carregando;
      btnPesquisar.disabled = false;
      avisar("");
    }
    if (!lista) {
      avisar("Não conseguimos carregar a lista agora. Verifique sua internet e recarregue a página.", "erro");
      return;
    }

    const achados = lista.filter((r) => {
      const n = semAcento(r.nome);
      return n.includes(q) || q.includes(n);
    });
    if (!achados.length) {
      avisar("Nenhum nome parecido encontrado. Confira a grafia ou fale com os noivos.", "erro");
      return;
    }
    achados.forEach((reg) => resultados.appendChild(criarLinha(reg)));
    if (achados.every((r) => r.confirmado)) {
      avisar("Sua presença já está confirmada. Até lá! 💛", "ok");
    }
  }

  function criarLinha(reg) {
    const linha = document.createElement("div");
    linha.className = "res-item" + (reg.confirmado ? " confirmado" : "");

    const nome = document.createElement("span");
    nome.className = "res-nome";
    nome.textContent = reg.nome;

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn-mini";
    if (reg.confirmado) {
      btn.textContent = "Confirmado ✓";
      btn.disabled = true;
    } else {
      btn.textContent = "Confirmar";
      btn.addEventListener("click", () => confirmar(reg, linha, btn));
    }

    linha.appendChild(nome);
    linha.appendChild(btn);
    return linha;
  }

  async function confirmar(reg, linha, btn) {
    btn.disabled = true;
    btn.textContent = "...";
    avisar("");
    try {
      const r = await fetch(PLANILHA_URL, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" }, // evita preflight de CORS
        body: JSON.stringify({ nome: reg.nome }),
      });
      const dados = await r.json();
      if (!dados.ok) throw new Error(dados.erro || "falhou");

      reg.confirmado = true;
      linha.classList.add("confirmado");
      btn.textContent = "Confirmado ✓";
      avisar(`${reg.nome}, presença confirmada! Esperamos você. 💛`, "ok");
    } catch {
      btn.disabled = false;
      btn.textContent = "Confirmar";
      avisar("Não foi possível confirmar agora. Verifique sua internet e tente de novo.", "erro");
    }
  }

  btnPesquisar.addEventListener("click", pesquisar);
  inputNome.addEventListener("keydown", (e) => { if (e.key === "Enter") pesquisar(); });

  // link personalizado: /lembrete/?nome=Maria já abre com o nome pesquisado
  const nomeDoLink = new URLSearchParams(location.search).get("nome");
  if (nomeDoLink) {
    inputNome.value = nomeDoLink;
    pesquisar();
  }

  /* =============================================================
     3) LISTA DE PRESENTES → PIX
     ============================================================= */
  const modal = $("modalPresente");
  const mpFeedback = $("mpFeedback");
  const aviso = $("avisoCopiado");
  let presenteAtual = null;
  let focoAnterior = null;

  const listaEl = $("listaPresentes");
  PRESENTES.forEach((p) => {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "presente" + (p.valor == null ? " livre" : "");
    card.innerHTML =
      '<span class="presente-emoji" aria-hidden="true"></span>' +
      '<span class="presente-nome"></span>' +
      '<span class="presente-valor"></span>' +
      '<span class="presente-cta">Presentear</span>';
    card.children[0].textContent = p.emoji;
    card.children[1].textContent = p.nome;
    if (p.detalhe) {
      const d = document.createElement("span");
      d.className = "presente-detalhe";
      d.textContent = p.detalhe;
      card.children[1].after(d);
    }
    card.querySelector(".presente-valor").textContent = p.valor == null ? "Você escolhe" : reais(p.valor);
    card.addEventListener("click", () => abrirPresente(p));
    listaEl.appendChild(card);
  });

  function abrirPresente(p) {
    presenteAtual = p;
    focoAnterior = document.activeElement;
    $("mpEmoji").textContent = p.emoji;
    $("mpNome").textContent = p.nome;
    $("mpValor").textContent = p.valor == null ? "Valor livre" : reais(p.valor);
    $("mpValorPasso").textContent = p.valor == null ? "o valor que desejar" : "o valor de " + reais(p.valor);
    mpFeedback.textContent = "";
    modal.hidden = false;
    document.body.style.overflow = "hidden";
    modal.querySelector("[data-copiar]").focus();
  }
  function fecharPresente() {
    modal.hidden = true;
    presenteAtual = null;
    document.body.style.overflow = "";
    if (focoAnterior) focoAnterior.focus();
  }
  $("mpFechar").addEventListener("click", fecharPresente);
  modal.addEventListener("click", (e) => { if (e.target === modal) fecharPresente(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !modal.hidden) fecharPresente(); });

  async function copiar(texto) {
    try { await navigator.clipboard.writeText(texto); }
    catch {
      const t = document.createElement("textarea");
      t.value = texto; t.setAttribute("readonly", "");
      t.style.position = "fixed"; t.style.opacity = "0";
      document.body.appendChild(t); t.select();
      document.execCommand("copy"); t.remove();
    }
  }

  let avisoTimer = null;
  document.querySelectorAll("[data-copiar]").forEach((btn) => {
    const original = btn.textContent;
    btn.addEventListener("click", async () => {
      await copiar(PIX_CHAVE);
      btn.textContent = "Chave copiada ✓";
      btn.classList.add("copiado");
      setTimeout(() => { btn.textContent = original; btn.classList.remove("copiado"); }, 2500);

      aviso.textContent = "Chave Pix copiada ✓ Agora é só colar no app do banco";
      aviso.classList.add("visivel");
      clearTimeout(avisoTimer);
      avisoTimer = setTimeout(() => aviso.classList.remove("visivel"), 3200);

      if (presenteAtual && !modal.hidden) {
        mpFeedback.textContent = "Muito obrigado pelo carinho! 💛";
      }
    });
  });
})();
