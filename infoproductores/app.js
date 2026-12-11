(() => {
  const S = window.SITE || {};
  const reduzir = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const celular = matchMedia("(max-width: 760px)").matches;


  /*  ── Desplazamiento que reproduce el video ───────────────────────────────────────────  */
  const cine = document.querySelector(".cine");
  const canvas = cine && cine.querySelector(".cine-canvas");
  if (cine && canvas && S.frames && S.frames.total) {
    const ctx = canvas.getContext("2d");
    const total = S.frames.total;
    const padrao = celular ? S.frames.mobile : S.frames.desktop;
    const src = (i) => padrao.replace("{n}", String(i + 1).padStart(4, "0"));
    const quadros = new Array(total);
    const momentos = [...cine.querySelectorAll(".momento")];
    let alvo = 0, atual = 0, desenhado = -1;
    const salto = /[?&]salto/.test(location.search);

    const carregar = (i) => {
      if (quadros[i]) return quadros[i];
      const img = new Image();
      img.decoding = "async";
      img.src = src(i);
      img.onload = () => { if (Math.round(atual) === i || desenhado === -1) desenhar(i, true); };
      return (quadros[i] = img);
    };

    // Carga en pasadas (1 cada 8, luego 1 cada 4…) para cubrir toda la película temprano
    carregar(0);
    if (!reduzir) {
      const fila = [];
      for (const passo of [8, 4, 2, 1]) for (let i = 0; i < total; i += passo) if (!fila.includes(i)) fila.push(i);
      let k = 0, liberado = false;
      const primeiraPassada = Math.ceil(total / 8); // 1 de cada 8 fotogramas: la película completa, en baja densidad
      const lote = () => {
        for (let n = 0; n < 6 && k < fila.length && (liberado || k < primeiraPassada); n++) carregar(fila[k++]);
        if (k < fila.length && (liberado || k < primeiraPassada)) setTimeout(lote, 40);
      };
      // El resto de fotogramas solo cuando la persona empieza a moverse por la página
      const liberar = () => {
        if (liberado) return; liberado = true; lote();
        ["scroll", "pointerdown", "touchstart", "keydown", "wheel"].forEach((ev) => removeEventListener(ev, liberar));
      };
      ["scroll", "pointerdown", "touchstart", "keydown", "wheel"].forEach((ev) => addEventListener(ev, liberar, { passive: true }));
      // Espera a que la página termine de cargar para no competir con el texto y los estilos
      const iniciar = () => setTimeout(lote, 300);
      if (document.readyState === "complete") iniciar(); else addEventListener("load", iniciar, { once: true });
    }

    const pronto = (i) => quadros[i] && quadros[i].complete && quadros[i].naturalWidth;
    const maisProximo = (i) => {
      for (let d = 0; d < total; d++) {
        if (pronto(i - d)) return i - d;
        if (pronto(i + d)) return i + d;
      }
      return -1;
    };

    const ajustar = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(canvas.clientWidth * dpr);
      canvas.height = Math.round(canvas.clientHeight * dpr);
      desenhado = -1;
      desenhar(Math.round(atual), true);
    };

    const encuadre = (p) => p <= 0.45 ? 0.94 : p >= 0.56 ? 0.8 : 0.94 - (p - 0.45) / 0.11 * 0.14;

    function desenhar(i, forcar) {
      const j = maisProximo(i);
      if (j < 0 || (j === desenhado && !forcar)) return;
      const img = quadros[j];
      const cw = canvas.width, ch = canvas.height;
      // Pantalla vertical: encuadre más abierto para que el logo y el móvil del vídeo no se corten
      const vertical = cw / ch < 1;
      const escala = vertical
        // logo (primera mitad): se ve casi todo el ancho · proceso: zoom sobre el móvil
        ? Math.min(ch / img.naturalHeight, cw / (img.naturalWidth * encuadre(j / (total - 1))))
        : Math.max(cw / img.naturalWidth, ch / img.naturalHeight); // "cubierta"
      if (vertical) { ctx.fillStyle = "#0A0D22"; ctx.fillRect(0, 0, cw, ch); }
      const w = img.naturalWidth * escala, h = img.naturalHeight * escala;
      const y = vertical ? ch * 0.36 - h / 2 : (ch - h) / 2;
      ctx.drawImage(img, (cw - w) / 2, y, w, h);
      if (vertical) { // funde los bordes superior e inferior del vídeo con el fondo
        const f = h * 0.22;
        for (const [a, b] of [[y, y + f], [y + h, y + h - f]]) {
          const g = ctx.createLinearGradient(0, a, 0, b);
          g.addColorStop(0, "rgba(10,13,34,1)"); g.addColorStop(1, "rgba(10,13,34,0)");
          ctx.fillStyle = g; ctx.fillRect(0, Math.min(a, b) - 1, cw, f + 2);
        }
      }
      desenhado = j;
    }

    const progresso = () => {
      const r = cine.getBoundingClientRect();
      const curso = cine.offsetHeight - innerHeight;
      return Math.min(1, Math.max(0, -r.top / (curso || 1)));
    };

    const atualizarMomentos = (p) => {
      for (const m of momentos) {
        const de = parseFloat(m.dataset.de || 0), ate = parseFloat(m.dataset.ate || 1);
        m.classList.toggle("ativo", p >= de && (p < ate || (ate >= 1 && p >= 1)));
      }
      cine.classList.toggle("andou", p > 0.02);
    };

    const quadro = () => {
      alvo = progresso() * (total - 1);
      atual += (alvo - atual) * 0.18; // suaviza: sensación de película, no de diapositiva
      if (Math.abs(alvo - atual) < 0.05) atual = alvo;
      if (salto) atual = alvo; // ?salto: sin suavizado (solo para capturas de prueba)
      desenhar(Math.round(atual));
      atualizarMomentos(atual / (total - 1));
      // Solo sigue animando mientras falte llegar al fotograma del scroll: en reposo no gasta procesador
      if (atual !== alvo) requestAnimationFrame(quadro); else rodando = false;
    };
    let rodando = false;
    const acordar = () => { if (!rodando) { rodando = true; requestAnimationFrame(quadro); } };

    addEventListener("resize", () => { ajustar(); if (!reduzir) acordar(); });
    ajustar();
    if (reduzir) atualizarMomentos(0);
    else { addEventListener("scroll", acordar, { passive: true }); acordar(); }
  }

  /*  ── Parallax leve en las artes ────────────────────────────────────────────  */
  const artes = reduzir ? [] : [...document.querySelectorAll(".arte")];
  if (artes.length) {
    const mover = () => {
      for (const a of artes) {
        const r = a.parentElement.getBoundingClientRect();
        if (r.bottom < 0 || r.top > innerHeight) continue;
        const c = (r.top + r.height / 2 - innerHeight / 2) / innerHeight;
        a.style.transform = `translate3d(0, ${(c * -60).toFixed(1)}px, 0) scale(1.08)`;
      }
    };
    addEventListener("scroll", () => requestAnimationFrame(mover), { passive: true });
    mover();
  }

  /*  ── Topo, revelar y año ────────────────────────────────────────────────  */
  const topo = document.querySelector(".topo");

  /*  ── Menú móvil ─────────────────────────────────────────────────────────  */
  const botao = topo && topo.querySelector(".menu-botao");
  const menu = topo && topo.querySelector(".menu");
  if (botao && menu) {
    const telaMenu = matchMedia("(max-width: 860px)");
    const sincronizar = () => { menu.inert = telaMenu.matches && !topo.classList.contains("aberto"); };
    const abrirMenu = (abrir, devolverFoco) => {
      topo.classList.toggle("aberto", abrir);
      document.body.classList.toggle("menu-aberto", abrir);
      botao.setAttribute("aria-expanded", String(abrir));
      botao.setAttribute("aria-label", abrir ? "Cerrar menú" : "Abrir menú");
      sincronizar();
      if (abrir) menu.querySelector("a").focus({ preventScroll: true });
      else if (devolverFoco) botao.focus({ preventScroll: true });
    };
    botao.addEventListener("click", () => abrirMenu(!topo.classList.contains("aberto"), true));
    menu.addEventListener("click", (e) => { if (e.target.closest("a")) abrirMenu(false, false); });
    addEventListener("keydown", (e) => { if (e.key === "Escape" && topo.classList.contains("aberto")) abrirMenu(false, true); });
    (telaMenu.addEventListener ? telaMenu.addEventListener("change", () => { if (!telaMenu.matches) abrirMenu(false, false); sincronizar(); }) : null);
    sincronizar();
  }
  const whats = document.querySelector(".whats");
  let formNaTela = false; // el botón flotante se retrae para no cubrir el "Enviar"
  const aoRolar = () => {
    topo && topo.classList.toggle("rolou", scrollY > 40);
    whats && whats.classList.toggle("visivel", scrollY > innerHeight * 0.6 && !formNaTela);
  };
  const formEl = document.querySelector(".form");
  if (formEl) new IntersectionObserver(([e]) => { formNaTela = e.isIntersecting; aoRolar(); }).observe(formEl);
  addEventListener("scroll", aoRolar, { passive: true });
  aoRolar();

  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add("visto"); io.unobserve(e.target); }
  }), { threshold: 0.18 });
  document.querySelectorAll(".revelar").forEach((el) => io.observe(el));
  document.querySelectorAll("[data-ano]").forEach((el) => (el.textContent = new Date().getFullYear()));

  /*  ── WhatsApp ───────────────────────────────────────────────────────────  */
  if (whats && S.whatsapp) {
    const num = String(S.whatsapp.numero || "").replace(/\D/g, "");
    whats.href = `https://wa.me/${num}?text=${encodeURIComponent(S.whatsapp.mensagem || "")}`;
    document.querySelectorAll("[data-whats]").forEach((a) => (a.href = whats.href));
  }

  /*  ── Formulario → correo electrónico ────────────────────────────────────────────────  */
  const form = document.querySelector(".form");
  if (form && S.contato) {
    const status = form.querySelector(".form-status");
    const botao = form.querySelector("button[type=submit]");
    const avisar = (txt, tipo) => { status.textContent = txt; status.className = `form-status campo--inteiro ${tipo || ""}`; };

    form.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      if (form.elements._honey.value) return; // robot
      let valido = true;
      form.querySelectorAll("[required]").forEach((c) => {
        const ok = c.type === "email" ? /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.value) : c.value.trim().length > 1;
        c.closest(".campo").classList.toggle("erro", !ok);
        if (!ok) valido = false;
      });
      if (!valido) return avisar("Revisa los campos marcados en rojo.", "falha");

      const dados = Object.fromEntries(new FormData(form));
      delete dados._honey;
      const assunto = S.contato.assunto || `Nuevo contacto por el sitio web ${S.nome || ""}`;
      let url, corpo;
      if (S.contato.web3formsChave) {
        url = "https://api.web3forms.com/submit";
        corpo = { access_key: S.contato.web3formsChave, subject: assunto, from_name: S.nome, ...dados };
      } else {
        url = `https://formsubmit.co/ajax/${encodeURIComponent(S.contato.email)}`;
        corpo = { _subject: assunto, _template: "table", _captcha: "false", ...dados };
      }

      botao.disabled = true;
      avisar("Enviando…");
      try {
        const r = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify(corpo),
        });
        const j = await r.json().catch(() => ({}));
        if (!r.ok || j.success === false || j.success === "false") throw new Error(j.message || r.status);
        form.reset();
        avisar("¡Listo! Recibimos tu solicitud. Te escribimos hoy.", "ok");
      } catch (e) {
        console.warn("Fallo en el envío del formulario:", e);
        avisar("No se pudo enviar ahora. Escríbenos por WhatsApp y te atendemos al momento.", "falha");
      } finally {
        botao.disabled = false;
      }
    });
  }
})();

/*  ══ te atiendo · planes, arma tu plan, calculadora y demo de chat ══  */
(() => {
  const S = window.SITE || {};
  const num = String((S.whatsapp && S.whatsapp.numero) || "").replace(/\D/g, "");
  const wa = (txt) => `https://wa.me/${num}?text=${encodeURIComponent(txt)}`;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const fmt = (n) => "$" + Math.round(n).toLocaleString("es-ES");
  let trimestral = true; // por defecto: trimestral

  /* ── Planes: Trimestral / Mensual ── */
  const periodo = $("#periodo"), planos = $(".planos");
  const linksPlano = () => $$("[data-plano]").forEach((a) => {
    a.href = wa(`Hola, quiero contratar el plan ${a.dataset.plano} (${trimestral ? "trimestral" : "mensual"}) de te atiendo.`);
  });
  const aplicarPeriodo = () => {
    if (periodo) {
      periodo.classList.toggle("mensal", !trimestral);
      $$("button", periodo).forEach((b) => {
        const on = (b.dataset.periodo === "tri") === trimestral;
        b.classList.toggle("ativo", on); b.setAttribute("aria-pressed", String(on));
      });
    }
    if (planos) {
      planos.classList.toggle("mensal", !trimestral);
      $$(".plano[data-mes]", planos).forEach((p) => { $(".preco-valor", p).textContent = "$" + (trimestral ? p.dataset.tri : p.dataset.mes); });
    }
    linksPlano();
    arma && arma();
  };
  if (periodo) $$("button", periodo).forEach((b) => b.addEventListener("click", () => { trimestral = b.dataset.periodo === "tri"; aplicarPeriodo(); }));

  /* ── Arma tu plan ── */
  let arma = null;
  const fPlano = $("#arma-plano"), fCont = $("#arma-contatos");
  if (fPlano && fCont) {
    const BASE = { esencial: [150, 97], pro: [257, 197], empresa: [697, 697] };
    const NOME = { esencial: "Esencial", pro: "Pro", empresa: "Empresa" };
    const INC = { esencial: 0, pro: 1, empresa: 2 };
    const IMPL = { esencial: "+ $350 de implementación (pago único)", pro: "+ $547 de implementación (pago único)", empresa: "+ implementación a medida" };
    const CUSTO = [0, 49, 69], ROT = ["10.000", "50.000", "100.000"];
    const st = { agentes: 0, canais: 0, tier: 1 };
    const plano = () => (fPlano.querySelector("input:checked") || {}).value || "pro";

    const tiers = () => {
      const p = plano(), base = INC[p];
      if (st.tier < base) st.tier = base;
      fCont.querySelectorAll("label").forEach((l) => l.remove());
      for (let i = base; i < 3; i++) {
        const l = document.createElement("label");
        l.innerHTML = `<input type="radio" name="contatos" value="${i}" ${i === st.tier ? "checked" : ""}><span>${ROT[i]} · ${i === base ? "incluido" : "+$" + (CUSTO[i] - CUSTO[base])}</span>`;
        l.querySelector("input").addEventListener("change", () => { st.tier = i; arma(); });
        fCont.appendChild(l);
      }
    };
    arma = () => {
      const p = plano(), base = INC[p];
      const mes = BASE[p][trimestral ? 1 : 0] + st.agentes * 10 + st.canais * 10 + ($("#marca-branca").checked ? 15 : 0) + (CUSTO[st.tier] - CUSTO[base]);
      $("#agentes").textContent = st.agentes; $("#canais").textContent = st.canais;
      $("#arma-titulo").textContent = `TU PLAN ${NOME[p].toUpperCase()} · ${trimestral ? "TRIMESTRAL" : "MENSUAL"}`;
      $("#arma-desde").textContent = p === "empresa" ? "desde" : "";
      $("#arma-mes").textContent = fmt(mes);
      $("#arma-total").textContent = trimestral ? `Total a pagar: ${fmt(mes * 3)} cada 3 meses` : "Se cobra cada mes";
      $("#arma-impl").textContent = IMPL[p];
      $("#arma-cta").href = wa(`Hola, armé mi plan en la web: ${NOME[p]} (${trimestral ? "trimestral" : "mensual"}), ${ROT[st.tier]} contactos, ${st.agentes} agentes extra, ${st.canais} canales extra${$("#marca-branca").checked ? ", marca blanca" : ""}. Total ${fmt(mes)}/mes. Quiero contratarlo.`);
    };
    fPlano.addEventListener("change", () => { st.tier = INC[plano()]; tiers(); arma(); });
    $$("[data-alvo]").forEach((b) => b.addEventListener("click", () => { const k = b.dataset.alvo; st[k] = Math.max(0, st[k] + Number(b.dataset.passo)); arma(); }));
    $("#marca-branca").addEventListener("change", arma);
    tiers();
  }

  /* ── Calculadora de ahorro ── */
  const cP = $("#c-pessoas"), cS = $("#c-salario"), cH = $("#c-horas");
  if (cP && cS && cH) {
    const NOS = 197;
    const calc = () => {
      const pe = +cP.value, su = +cS.value, h = +cH.value;
      const humano = pe * su * 1.3, ahorro = Math.max(0, humano - NOS);
      $("#c-pessoas-v").textContent = pe + (pe === 1 ? " persona" : " personas");
      $("#c-salario-v").textContent = fmt(su); $("#c-horas-v").textContent = h + " h";
      $("#c-pct").textContent = (humano ? Math.round(ahorro / humano * 100) : 0) + "%";
      $("#c-economia").textContent = fmt(ahorro); $("#c-ano").textContent = "= " + fmt(ahorro * 12) + " al año";
      $("#c-humano").textContent = fmt(humano); $("#c-horas-humano").textContent = "~" + pe * h * 22 + " h/mes";
    };
    [cP, cS, cH].forEach((i) => i.addEventListener("input", calc));
    calc();
  }

  /* ── Demo de chat ── */
  const corpo = $("#chat-demo"), opc = $("#chat-opcoes");
  if (corpo && opc) {
    const NEG = {
      clinica: ["Clínica, consultorio o estética", "¿Tienen cita para mañana?", "¡Sí! 😊 Tengo 10:00 o 16:30. ¿Cuál te reservo?", "✅ Cita agendada"],
      tienda: ["Tienda o e-commerce", "¿Hacen envíos a mi ciudad?", "Sí, llega en 48 h 📦 ¿Te paso el link de pago?", "✅ Pedido pagado"],
      restaurante: ["Restaurante o comida", "¿Tienen delivery?", "¡Claro! 🍕 ¿Qué te preparamos hoy?", "✅ Pedido tomado"],
      inmobiliaria: ["Inmobiliaria", "¿Sigue disponible el departamento?", "Sí 🏠 ¿Lo quieres ver el sábado o el lunes?", "✅ Visita agendada"],
      servicios: ["Servicios u otro negocio", "¿Cuánto cuesta?", "Depende de lo que necesites. ¿Me cuentas un poco? 🙌", "✅ Cliente calificado"],
    };
    const inicial = corpo.innerHTML, botoes = opc.innerHTML;
    const espera = (ms) => new Promise((r) => setTimeout(r, ms));
    const bolha = (t, c) => { const d = document.createElement("div"); d.className = "bolha " + c; d.textContent = t; corpo.appendChild(d); corpo.scrollTop = corpo.scrollHeight; };
    const ligar = () => $$("button[data-negocio]", opc).forEach((b) => b.addEventListener("click", () => rodar(b.dataset.negocio)));
    const rodar = async (k) => {
      const n = NEG[k]; opc.innerHTML = "";
      bolha(n[0], "bolha--cliente"); await espera(700);
      bolha("Mira, así atendería a tu cliente a las 11 p.m. 👇", "bolha--ia"); await espera(900);
      bolha(n[1], "bolha--cliente"); await espera(900);
      bolha(n[2], "bolha--ia"); await espera(700);
      bolha(n[3], "bolha--ok"); await espera(500);
      opc.innerHTML = `<a href="${wa(`Hola, tengo un negocio de tipo "${n[0]}" y quiero mi diagnóstico gratis.`)}" target="_blank" rel="noopener">Quiero mi diagnóstico gratis</a><button type="button" data-reset>↺ Probar otro negocio</button>`;
      $("[data-reset]", opc).addEventListener("click", () => { corpo.innerHTML = inicial; opc.innerHTML = botoes; ligar(); });
    };
    ligar();
  }

  aplicarPeriodo();
})();

/*  ══ Mensajes de WhatsApp por botón y carruseles sin salto ══  */
(() => {
  const S = window.SITE || {};
  const num = String((S.whatsapp && S.whatsapp.numero) || "").replace(/\D/g, "");
  document.querySelectorAll("[data-wa-msg]").forEach((a) => (a.href = `https://wa.me/${num}?text=${encodeURIComponent(a.dataset.waMsg)}`));
  document.querySelectorAll(".carrossel-trilha").forEach((t) => { if (!t.dataset.dup) { t.dataset.dup = 1; t.innerHTML += t.innerHTML; } });
})();

/*  ══ te atiendo · vídeos del producto (se reproducen solo cuando se ven) y parallax de fragmentos ══  */
(() => {
  const reduzir = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const videos = [...document.querySelectorAll("video.video-produto")];
  if (videos.length && "IntersectionObserver" in window) {
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      const v = e.target;
      if (e.isIntersecting) {
        if (v.preload !== "auto") { v.preload = "auto"; v.load(); }
        if (!reduzir) v.play().catch(() => {});
      } else v.pause();
    }), { threshold: 0.35 });
    videos.forEach((v) => {
      io.observe(v);
      if (reduzir) { v.controls = true; }
    });
  }
  const frags = reduzir ? [] : [...document.querySelectorAll(".fragmento")];
  if (frags.length) {
    let pedido = false;
    const mover = () => {
      pedido = false;
      for (const f of frags) {
        const r = f.parentElement.getBoundingClientRect();
        if (r.bottom < -200 || r.top > innerHeight + 200) continue;
        const c = (r.top + r.height / 2 - innerHeight / 2) / innerHeight;
        f.style.translate = `0 ${(c * -70).toFixed(1)}px`;
      }
    };
    addEventListener("scroll", () => { if (!pedido) { pedido = true; requestAnimationFrame(mover); } }, { passive: true });
    mover();
  }
})();

/*  ── Pausa las animaciones decorativas que no están en pantalla ── */
(() => {
  const vivos = document.querySelectorAll(".app-movil, .respaldo, .estado, .app-ia, .plano--destaque, .carrossel-trilha, .cine-dica");
  if (!vivos.length || !("IntersectionObserver" in window)) return;
  const io = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle("parado", !e.isIntersecting)), { rootMargin: "100px" });
  vivos.forEach((v) => { v.classList.add("parado"); io.observe(v); });
})();

/*  ── WhatsApp flotante: burbuja "escribiendo…" con mensajes que se teclean ──  */
(() => {
  const whats = document.querySelector(".whats");
  if (!whats) return;
  const S = window.SITE || {};
  const reduzir = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const msgs = (S.whatsapp && S.whatsapp.saudacoes) || ["¡Hola! 👋 ¿En qué te ayudamos?", "Escríbenos y te respondemos al momento."];
  let fechado = false;
  try { fechado = sessionStorage.getItem("ta-chat-fechado") === "1"; } catch (e) {}

  const chat = document.createElement("div");
  chat.className = "whats-chat";
  chat.innerHTML =
    '<button type="button" class="whats-chat-x" aria-label="Cerrar mensaje">×</button>' +
    '<a class="whats-chat-corpo" rel="noopener" target="_blank">' +
    '<span class="whats-chat-topo"><b></b>te atiendo · <em>en línea</em></span>' +
    '<span class="whats-chat-digitando" aria-hidden="true"><i></i><i></i><i></i></span>' +
    '<span class="whats-chat-texto" aria-live="polite"></span></a>';
  document.body.appendChild(chat);
  const corpo = chat.querySelector(".whats-chat-corpo");
  corpo.href = whats.href;
  const texto = chat.querySelector(".whats-chat-texto");
  const estado = chat.querySelector(".whats-chat-topo em");
  const selo = document.createElement("span");
  selo.className = "whats-selo"; selo.setAttribute("aria-hidden", "true"); selo.textContent = "1";
  whats.appendChild(selo);

  const espera = (ms) => new Promise((r) => setTimeout(r, ms));
  const podeMostrar = () => !fechado && whats.classList.contains("visivel") && !document.body.classList.contains("com-cookies");
  const aguardarVisivel = async () => { while (!podeMostrar()) await espera(500); };

  chat.querySelector(".whats-chat-x").addEventListener("click", () => {
    fechado = true; chat.classList.remove("aberto");
    try { sessionStorage.setItem("ta-chat-fechado", "1"); } catch (e) {}
  });
  corpo.addEventListener("click", () => { corpo.href = whats.href; });

  const ciclo = async () => {
    await espera(1500);
    for (let i = 0; ; i = (i + 1) % msgs.length) {
      await aguardarVisivel();
      corpo.href = whats.href;
      texto.textContent = ""; chat.classList.add("aberto", "digitando"); estado.textContent = "escribiendo…";
      await espera(reduzir ? 300 : 1700);
      if (fechado) return;
      chat.classList.remove("digitando"); estado.textContent = "en línea";
      const m = msgs[i];
      if (reduzir) texto.textContent = m;
      else for (const ch of Array.from(m)) { texto.textContent += ch; await espera(28 + Math.random() * 40); }
      whats.classList.add("chegou"); selo.classList.add("ativo");
      setTimeout(() => whats.classList.remove("chegou"), 900);
      await espera(7000);
      chat.classList.remove("aberto");
      if (fechado) return;
      await espera(14000);
    }
  };
  ciclo();
  // si el botón se oculta (formulario o aviso de cookies), la burbuja también
  setInterval(() => { if (!podeMostrar()) chat.classList.remove("aberto"); }, 400);
})();
