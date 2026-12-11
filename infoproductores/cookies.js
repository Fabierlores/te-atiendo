/*  Consentimiento de cookies: el píxel de Whop solo se carga si el visitante acepta.
    La elección se guarda en este navegador; "Configurar cookies" (pie) la reabre.  */
(() => {
  const CHAVE = "ta-cookies"; // "si" | "no"
  const LEGAL = "https://ventas.teatiendo.es/legal#cookies";

  const carregarWhop = () => {
    if (window.whop) return;
    /* Píxel de Whop (código oficial) */
    !function(w,d,s,u,n,a,b){if(w[n])return;a=w[n]={q:[],t:+new Date,s:[],o:u,track:function(){a.q.push([+new Date].concat([].slice.call(arguments)))},setScope:function(){a.s=[].slice.call(arguments).filter(function(x){return typeof x==="string"});a.q.push([+new Date,"setScope"].concat(a.s))},scope:function(){var c=[].slice.call(arguments);return{track:function(){a.q.push([+new Date].concat([].slice.call(arguments)).concat([{__scope:c}]))}}}};b=d.createElement(s);b.async=1;b.src=u+"/s.js";d.getElementsByTagName(s)[0].parentNode.insertBefore(b,d.getElementsByTagName(s)[0])}(window,document,"script","https://t.whop.tw","whop");
    whop.setScope("biz_4wy3HWN4zwLfQq");
    whop.track("page");
  };

  let escolha = null;
  try { escolha = localStorage.getItem(CHAVE); } catch (e) {}
  if (escolha === "si") carregarWhop();

  const montar = () => {
    if (document.querySelector(".cookies")) return;
    const aviso = document.createElement("section");
    aviso.className = "cookies";
    aviso.setAttribute("role", "dialog");
    aviso.setAttribute("aria-live", "polite");
    aviso.setAttribute("aria-label", "Aviso de cookies");
    aviso.innerHTML =
      '<p><strong>Usamos cookies</strong> para medir las visitas y mejorar nuestros anuncios. ' +
      'Solo las activamos si aceptas. <a href="' + LEGAL + '" target="_blank" rel="noopener">Más sobre las cookies</a></p>' +
      '<div class="cookies-botoes">' +
      '<button type="button" data-cookies="no">Rechazar</button>' +
      '<button type="button" data-cookies="si">Aceptar</button>' +
      "</div>";
    aviso.addEventListener("click", (e) => {
      const b = e.target.closest("[data-cookies]");
      if (!b) return;
      const v = b.getAttribute("data-cookies");
      try { localStorage.setItem(CHAVE, v); } catch (err) {}
      if (v === "si") carregarWhop();
      aviso.classList.remove("visivel");
      document.body.classList.remove("com-cookies");
      setTimeout(() => aviso.remove(), 600);
    });
    document.body.appendChild(aviso);
    document.body.classList.add("com-cookies");
    requestAnimationFrame(() => requestAnimationFrame(() => aviso.classList.add("visivel")));
  };

  const iniciar = () => {
    if (escolha !== "si" && escolha !== "no") montar();
    document.querySelectorAll("[data-config-cookies]").forEach((a) =>
      a.addEventListener("click", (e) => {
        e.preventDefault();
        try { localStorage.removeItem(CHAVE); } catch (err) {}
        if (window.whop) { location.reload(); return; } // retirar un consentimiento dado: recargar sin el píxel
        montar();
      })
    );
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar);
  else iniciar();
})();
