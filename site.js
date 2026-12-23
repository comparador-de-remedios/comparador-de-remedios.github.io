// Site de entrada do Comparador de remédios. Só mostra as páginas certas e pede
// ao comparador para abrir: não recebe remédios, preços nem CEP, e não guarda nada.

// Endereço do comparador na loja do Chrome. Vazio = ainda não publicado.
const LOJA = "";

const $ = (id) => document.getElementById(id);
const raiz = document.documentElement;
// A extensão (ponte.js) escreve a versão dela aqui.
const instalado = () => !!raiz.dataset.comparador;
const peloAtalho = new URLSearchParams(location.search).has("atalho");

let convite = null, esperandoDesde = 0, abaDaLoja = null, criando = false, atalhoFeito = false;
window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); convite = e; });
window.addEventListener("appinstalled", atalhoCriado);

function mostrar(id) { document.querySelectorAll(".vista").forEach((v) => { v.hidden = v.id !== id; }); }

function decidir() {
  if (criando) return;
  if (instalado()) {
    // Estava esperando a loja: mostra "Executado" e espera a pessoa clicar em Continuar.
    if (esperandoDesde) { concluir(); return; }
    if (!$("concluida").hidden) return;
    if (peloAtalho) abrir(); else mostrar("atalho");
    return;
  }
  $("semComparador").hidden = !peloAtalho;
  mostrar(location.hash === "#instalar" ? "instalar" : "entrada");
}

// ---------- Abrir o comparador ----------
let vigia = null;
function abrir() {
  mostrar("abrindo");
  $("naoAbriu").hidden = true;
  // Pelo atalho, o comparador fecha esta janelinha depois de abrir.
  document.dispatchEvent(new CustomEvent("comparador:abrir", { detail: peloAtalho || matchMedia("(display-mode: standalone)").matches ? "fechar" : "" }));
  clearTimeout(vigia);
  vigia = setTimeout(() => { $("naoAbriu").hidden = false; }, 5000);
}
document.addEventListener("comparador:aberto", () => { clearTimeout(vigia); criando = false; if (!$("abrindo").hidden) mostrar("atalho"); });
document.querySelectorAll("[data-abrir]").forEach((b) => b.addEventListener("click", () => { clearInterval(contando); abrir(); }));
$("tentar").addEventListener("click", () => location.reload());

// ---------- Instalar ----------
// O site só sabe duas coisas: se a loja abriu e se a instalação terminou. Os
// botões dos passos 2 e 3 ficam na loja, que é do Google.
let relogio = null;
function fim(passo, ok) {
  const f = document.querySelector("#" + passo + " .fim");
  f.textContent = ok === null ? "" : ok ? "✓ Executado" : "✗ Falhou";
  f.className = "fim" + (ok === null ? "" : ok ? " ok" : " ruim");
}
function pararEspera() { clearInterval(relogio); relogio = null; esperandoDesde = 0; $("espera").hidden = $("demorou").hidden = true; }

// Abre a loja na metade direita da tela e deixa os passos na parte livre.
function irParaLoja() {
  if (abaDaLoja && !abaDaLoja.closed) { abaDaLoja.focus(); return true; }
  const largura = Math.max(640, Math.round(screen.availWidth * 0.5)), x = (screen.availLeft || 0) + screen.availWidth - largura;
  abaDaLoja = window.open(LOJA, "loja-do-comparador", `popup,width=${largura},height=${screen.availHeight},left=${x},top=${screen.availTop || 0}`);
  if (!abaDaLoja) return false;
  const livre = (x - window.screenX) * window.innerWidth / window.outerWidth - 60;
  $("instalar").style.maxWidth = livre > 420 ? livre + "px" : "";
  document.body.classList.toggle("ao-lado", livre > 420);
  return true;
}
function fecharLoja() {
  $("instalar").style.maxWidth = ""; document.body.classList.remove("ao-lado");
  if (abaDaLoja) { try { abaDaLoja.close(); } catch (e) { /* a loja não deixa: fica aberta */ } abaDaLoja = null; }
}
function concluir() {
  pararEspera();
  fim("passo2", true); fim("passo3", true);
  $("abrirLoja").disabled = true;
  document.querySelector("#passo1 .inicio").hidden = $("soFigura").hidden = true;
  $("concluida").hidden = false; $("concluida").scrollIntoView({ block: "center" });
}
$("continuar").addEventListener("click", () => { $("concluida").hidden = true; fecharLoja(); mostrar("atalho"); window.scrollTo(0, 0); });
function voltarAoInicio() {
  $("concluida").hidden = true; $("abrirLoja").disabled = false;
  pararEspera();
  ["passo1", "passo2", "passo3"].forEach((p) => fim(p, null));
  $("passo2").hidden = $("passo3").hidden = $("soFigura").hidden = $("bloqueada").hidden = $("semLoja").hidden = true;
  document.querySelector("#passo1 .inicio").hidden = true;
  fecharLoja();
  location.hash = ""; decidir(); window.scrollTo(0, 0);
}
$("abrirLoja").addEventListener("click", () => {
  if (!LOJA) { $("semLoja").hidden = false; return; }
  const abriu = irParaLoja();
  if (abriu || !esperandoDesde) fim("passo1", abriu);
  $("bloqueada").hidden = abriu;
  document.querySelector("#passo1 .inicio").hidden = false;
  if (!abriu || esperandoDesde) return;
  $("passo2").hidden = $("passo3").hidden = $("espera").hidden = false;
  esperandoDesde = Date.now();
  const bate = () => {
    const s = Math.floor((Date.now() - esperandoDesde) / 1000);
    $("relogio").textContent = "aguardando há " + Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
    if (s >= 120 && $("demorou").hidden) { $("demorou").hidden = false; $("demorou").scrollIntoView({ block: "center" }); }
  };
  bate(); relogio = setInterval(bate, 1000);
});
document.querySelectorAll(".inicio").forEach((b) => b.addEventListener("click", voltarAoInicio));
document.querySelectorAll(".figura").forEach((f) => f.addEventListener("click", () => { $("soFigura").hidden = false; }));
$("jaInstalei").addEventListener("click", () => location.reload());

// ---------- Atalho ----------
$("criarAtalho").addEventListener("click", async () => {
  if (!convite) { $("semConvite").hidden = false; return; }
  const c = convite; convite = null;
  c.prompt();
  if ((await c.userChoice).outcome === "accepted") atalhoCriado();
  // Cancelou: o Chrome manda outro convite, e o botão continua valendo.
});
let contando = null;
function atalhoCriado() {
  if (atalhoFeito || !instalado()) return;
  atalhoFeito = criando = true;
  mostrar("atalho");
  $("criar").hidden = true; $("pronto").hidden = false;
  let falta = 8;
  contando = setInterval(() => { falta--; $("contagem").textContent = falta; if (falta <= 0) { clearInterval(contando); abrir(); } }, 1000);
}

// A extensão avisa quando chega, mesmo com esta página já aberta.
document.addEventListener("comparador:instalado", decidir);
window.addEventListener("hashchange", decidir);
decidir();

if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");
