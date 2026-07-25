/* ===================================================================
   Convite Rebeca & Paulo
   - Livro: arraste (segure e mova) para virar a página
   - Confirmar presença: pesquisa a lista vinda de uma planilha Google
     (via Apps Script), lista os nomes parecidos e, ao confirmar,
     marca confirmacao = true direto na planilha.
   =================================================================== */

(function () {
  "use strict";

  /* =============================================================
     1) MÚSICA — começa a tocar ao abrir o link
     Os navegadores bloqueiam som automático. Então: tenta com som;
     se bloquear, toca sem som (permitido) e liga o som já no gesto
     de arrastar a capa para a primeira página (ou em qualquer outra
     interação, como atalho de teclado). O botão no canto controla.
     ============================================================= */
  (function musicaDeFundo() {
    const audio = document.getElementById("musica");
    const botao = document.getElementById("btnSom");
    const book = document.getElementById("book");
    if (!audio || !botao) return;

    audio.volume = 0.55;
    let escolhaDoUsuario = false;   // se ele mexer no botão, respeitamos
    let liberado = false;

    function pintar() {
      const mudo = audio.muted || audio.paused;
      botao.classList.toggle("mudo", mudo);
      botao.setAttribute("aria-pressed", String(!mudo));
      botao.title = mudo ? "Ligar a música" : "Desligar a música";
    }

    async function tocar(comSom) {
      audio.muted = !comSom;
      try { await audio.play(); } catch {}
      return !audio.paused;
    }

    // liga o som (uma única vez), a não ser que o convidado já tenha
    // desligado manualmente pelo botão
    async function liberarSom() {
      if (liberado || escolhaDoUsuario) return;
      liberado = true;
      botao.classList.remove("aguardando");
      audio.muted = false;
      try { await audio.play(); } catch {}
      pintar();
    }

    (async function iniciar() {
      if (await tocar(true)) { liberado = true; pintar(); return; }   // deu certo com som

      await tocar(false);                            // bloqueado: sem som
      botao.classList.add("aguardando");
      pintar();

      // qualquer interação (arrastar o livro, teclado, clicar em algo) libera o som
      const eventos = ["pointerdown", "touchstart", "keydown"];
      function onPrimeiraInteracao(e) {
        if (e && e.target && e.target.closest && e.target.closest("#btnSom")) return;
        eventos.forEach((ev) => document.removeEventListener(ev, onPrimeiraInteracao, true));
        liberarSom();
      }
      eventos.forEach((ev) => document.addEventListener(ev, onPrimeiraInteracao, true));
    })();

    // garantia direta: o próprio gesto de arrastar a capa (pointerdown no
    // livro) já libera o som, sem depender só do listener genérico acima
    if (book) book.addEventListener("pointerdown", liberarSom, true);

    botao.addEventListener("click", async () => {
      escolhaDoUsuario = true;
      liberado = true;
      botao.classList.remove("aguardando");
      if (audio.paused || audio.muted) {
        audio.muted = false;
        try { await audio.play(); } catch {}
      } else {
        audio.pause();
      }
      pintar();
    });

    audio.addEventListener("play", pintar);
    audio.addEventListener("pause", pintar);
    audio.addEventListener("volumechange", pintar);   // muted também dispara aqui
    pintar();
  })();

  /* =============================================================
     2) LIVRO — arraste para virar a página
     ============================================================= */
  const book = document.getElementById("book");
  const paginas = Array.from(book.children);
  const total = paginas.length;
  const dica = document.getElementById("dica");
  let atual = 0;

  function aplicar() {
    paginas.forEach((p, i) => {
      p.style.transform = "";
      p.classList.toggle("virada", i < atual);
      p.classList.toggle("ativa", i === atual);
      p.style.zIndex = i < atual ? 100 + i : total - i;
    });
  }
  function irPara(indice) {
    atual = Math.max(0, Math.min(total - 1, indice));
    aplicar();
  }
  aplicar();

  // ---- arrasto que segue o ponteiro (mouse e toque) ----
  let arrastando = false, x0 = 0, dir = 0, folha = null, larg = 0;

  book.addEventListener("pointerdown", (e) => {
    if (!modal.hidden) return;
    // não iniciar arrasto (nem capturar o ponteiro) sobre botões/links/campos,
    // senão o clique deles é engolido.
    if (e.target.closest("button, a, input, .btn")) return;
    arrastando = true;
    x0 = e.clientX;
    dir = 0;
    folha = null;
    larg = book.offsetWidth || 1;
    book.classList.add("arrastando");
    if (dica) dica.classList.add("some");
    try { book.setPointerCapture(e.pointerId); } catch {}
  });

  book.addEventListener("pointermove", (e) => {
    if (!arrastando) return;
    const dx = e.clientX - x0;

    if (dir === 0) {
      if (dx < -6 && atual < total - 1) { dir = 1; folha = paginas[atual]; }
      else if (dx > 6 && atual > 0) { dir = -1; folha = paginas[atual - 1]; }
      else return;
      folha.style.zIndex = 200;
    }

    let prog;
    if (dir === 1) {                       // virando para frente
      prog = Math.min(Math.max(-dx / larg, 0), 1);
      folha.style.transform = `rotateY(${-prog * 180}deg)`;
    } else {                               // voltando
      prog = Math.min(Math.max(dx / larg, 0), 1);
      folha.style.transform = `rotateY(${-180 + prog * 180}deg)`;
    }
  });

  function soltar(e) {
    if (!arrastando) return;
    arrastando = false;
    book.classList.remove("arrastando");
    if (dir !== 0 && folha) {
      const dx = e.clientX - x0;
      const prog = dir === 1 ? -dx / larg : dx / larg;
      irPara(prog > 0.3 ? atual + dir : atual);   // passou de 30% -> completa
    }
    folha = null; dir = 0;
  }
  book.addEventListener("pointerup", soltar);
  book.addEventListener("pointercancel", soltar);

  // teclado (opcional)
  document.addEventListener("keydown", (e) => {
    if (!modal.hidden) return;
    if (e.key === "ArrowRight") irPara(atual + 1);
    if (e.key === "ArrowLeft") irPara(atual - 1);
  });

  /* =============================================================
     3) COPIAR PIX
     ============================================================= */
  const copiarPix = document.getElementById("copiarPix");
  const pixChave = document.getElementById("pixChave").textContent.trim();
  copiarPix.addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(pixChave); }
    catch {
      const t = document.createElement("textarea");
      t.value = pixChave; document.body.appendChild(t); t.select();
      document.execCommand("copy"); t.remove();
    }
    copiarPix.textContent = "Chave copiada ✓";
    copiarPix.classList.add("copiado");
    setTimeout(() => { copiarPix.textContent = "Copiar chave"; copiarPix.classList.remove("copiado"); }, 2200);
  });

  /* =============================================================
     4) CONVIDADOS (Google Sheets via Apps Script)
     A planilha e a fonte de verdade. O doGet devolve a lista em JSON;
     o doPost recebe { nome } e marca confirmacao = true na linha certa.
     ============================================================= */
  const PLANILHA_URL =
    "https://script.google.com/macros/s/AKfycbya6WEkwsjzRRYsGYucmZHHLL4wzWNJG_FIRWYcYsSZ6vxEAkL3zHwE3hcPu0xkPB8rjg/exec";

  // Lista local (usada na pesquisa). Carregada da planilha ao abrir a pagina.
  let lista = [
    { nome: "Paulo", confirmado: false },
    { nome: "Rebeca", confirmado: false },
    { nome: "Fulano", confirmado: false },
  ];

  const semAcento = (t) => (t || "").trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

  (async function carregar() {
    try {
      const r = await fetch(PLANILHA_URL, { cache: "no-store" });
      if (r.ok) {
        const dados = await r.json();
        if (Array.isArray(dados) && dados.length) lista = dados;
      }
    } catch {}
  })();

  // Confirma na planilha (o Apps Script acha a linha e marca confirmacao = true).
  async function gravar(reg) {
    const r = await fetch(PLANILHA_URL, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" }, // evita preflight de CORS
      body: JSON.stringify({ nome: reg.nome }),
    });
    const dados = await r.json();
    if (!dados.ok) { const e = new Error(dados.erro || "falhou"); throw e; }
  }

  /* ---------- MODAL ---------- */
  const modal = document.getElementById("modal");
  const inputNome = document.getElementById("inputNome");
  const btnPesquisar = document.getElementById("btnPesquisar");
  const resultados = document.getElementById("resultados");
  const feedback = document.getElementById("feedback");

  function abrirModal() {
    modal.hidden = false;
    inputNome.value = "";
    inputNome.disabled = false;
    resultados.innerHTML = "";
    feedback.textContent = ""; feedback.className = "feedback";
    setTimeout(() => inputNome.focus(), 50);
  }
  function fecharModal() { modal.hidden = true; }

  document.getElementById("abrirConfirmar").addEventListener("click", abrirModal);
  document.getElementById("fecharModal").addEventListener("click", fecharModal);
  modal.addEventListener("click", (e) => { if (e.target === modal) fecharModal(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !modal.hidden) fecharModal(); });

  // Pesquisa nomes parecidos
  function pesquisar() {
    feedback.textContent = ""; feedback.className = "feedback";
    resultados.innerHTML = "";
    const q = semAcento(inputNome.value);
    if (!q) { feedback.textContent = "Digite seu nome."; feedback.classList.add("erro"); return; }

    const achados = lista.filter((r) => {
      const n = semAcento(r.nome);
      return n.includes(q) || q.includes(n);
    });
    if (!achados.length) {
      feedback.textContent = "Nenhum nome parecido encontrado. Confira a grafia ou fale com os noivos.";
      feedback.classList.add("erro");
      return;
    }
    achados.forEach((reg) => resultados.appendChild(criarLinha(reg)));
  }

  function criarLinha(reg) {
    const linha = document.createElement("div");
    linha.className = "res-item" + (reg.confirmado ? " confirmado" : "");

    const nome = document.createElement("span");
    nome.className = "res-nome";
    nome.textContent = reg.nome;

    const btn = document.createElement("button");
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
    feedback.textContent = ""; feedback.className = "feedback";
    try {
      await gravar(reg);
      reg.confirmado = true;
      linha.classList.add("confirmado");
      btn.textContent = "Confirmado ✓";
      alert(`${reg.nome}, presença confirmada!`);
    } catch (e) {
      btn.disabled = false;
      btn.textContent = "Confirmar";
      feedback.className = "feedback erro";
      feedback.textContent = "Não foi possível confirmar agora. Verifique sua internet e tente de novo.";
    }
  }

  btnPesquisar.addEventListener("click", pesquisar);
  inputNome.addEventListener("keydown", (e) => { if (e.key === "Enter") pesquisar(); });
})();
