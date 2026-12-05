// Recibe el formulario de la web y lo reenvía por correo vía FormSubmit desde el servidor.
// Así el envío no depende de que la red del visitante (antivirus, filtros) deje llegar a formsubmit.co.
const DESTINO = "faustolores@gmail.com"; // fijo aquí: nadie puede usar este endpoint para escribir a otro correo
const SITIO = "https://te-atiendo.vercel.app/"; // FormSubmit activa el formulario para este origen

module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(405).json({ success: false, message: "Método no permitido" });
  let dados = req.body || {};
  if (typeof dados === "string") { try { dados = JSON.parse(dados); } catch { dados = {}; } }
  if (dados._honey) return res.status(200).json({ success: true }); // robot: se descarta sin avisar

  const limpo = {};
  for (const [k, v] of Object.entries(dados)) {
    if (k.startsWith("_") || typeof v !== "string") continue;
    limpo[String(k).slice(0, 60)] = v.slice(0, 3000);
  }
  if (!Object.keys(limpo).length) return res.status(400).json({ success: false, message: "Formulario vacío" });
  const assunto = String(dados._subject || "Nueva solicitud desde la web · te atiendo").slice(0, 150);

  try {
    const r = await fetch(`https://formsubmit.co/ajax/${encodeURIComponent(DESTINO)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json", Origin: SITIO.slice(0, -1), Referer: SITIO },
      body: JSON.stringify({ _subject: assunto, _template: "table", _captcha: "false", ...limpo }),
    });
    const j = await r.json().catch(() => ({}));
    const ok = r.ok && j.success !== false && j.success !== "false";
    if (!ok) console.error("FormSubmit rechazó el envío:", r.status, j);
    return res.status(ok ? 200 : 502).json({ success: ok, message: j.message || "" });
  } catch (e) {
    console.error("No se pudo contactar con FormSubmit:", e);
    return res.status(502).json({ success: false, message: "Servicio de correo no disponible" });
  }
};
