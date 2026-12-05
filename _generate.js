"use strict";
/*
 * Générateur de site statique offline-first.
 * Scanne dossiers de ROOT, génère index.html par dossier (paginés > 50),
 * + root index.html + musique/player.html + README.md.
 *
 * Usage : node _generate.js
 */

const fs = require("fs");
const path = require("path");

const ROOT = __dirname;
const PER_PAGE = 50;

const IMG_EXT = new Set([".gif", ".jpg", ".jpeg", ".png", ".webp", ".bmp", ".svg", ".avif"]);
const VID_EXT = new Set([".mp4", ".webm", ".ogv", ".mov", ".m4v"]);
const AUD_EXT = new Set([".mp3", ".wav", ".ogg", ".m4a", ".flac", ".aac", ".opus"]);
const CUR_EXT = new Set([".cur", ".ani"]);
const TEX_EXT = new Set([".dds", ".tga", ".ktx", ".basis"]);
const TDM_EXT = new Set([".obj", ".fbx", ".glb", ".gltf", ".stl", ".3ds"]);

function classify(file) {
  const e = path.extname(file).toLowerCase();
  if (IMG_EXT.has(e)) return "image";
  if (VID_EXT.has(e)) return "video";
  if (AUD_EXT.has(e)) return "audio";
  if (CUR_EXT.has(e)) return "cursor";
  if (TEX_EXT.has(e)) return "texture";
  if (TDM_EXT.has(e)) return "model3d";
  return null;
}

function humanSize(n) {
  if (n < 1024) return n + " o";
  if (n < 1024 * 1024) return (n / 1024).toFixed(1) + " Ko";
  return (n / (1024 * 1024)).toFixed(2) + " Mo";
}

function urlEncodePath(p) {
  // encode each segment but keep separators
  return p.split("/").map(s => encodeURIComponent(s)).join("/");
}

function htmlEscape(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function relPrefix(depth) {
  return depth === 0 ? "" : "../".repeat(depth);
}

function depthOf(relDir) {
  if (!relDir || relDir === ".") return 0;
  return relDir.split(/[\\/]/).filter(Boolean).length;
}

function variant(seed) {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return (h % 7) + 1; // 1..7
}

function shapes() { return ["round", "rect", "square", "diamond", "trap", "hex"]; }

function headHTML(opts) {
  // opts: { title, depth, variant }
  const prefix = relPrefix(opts.depth);
  return `<!DOCTYPE html>
<html lang="fr" data-theme="dark">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="bb-depth" content="${opts.depth}">
<title>${htmlEscape(opts.title)}</title>
<script>
(function(){try{var t=localStorage.getItem('bb_theme');if(t)document.documentElement.setAttribute('data-theme',t);var f=parseInt(localStorage.getItem('bb_font')||'0',10);var L=['"UnifrakturCook","Pirata One","MedievalSharp","Cinzel",Georgia,serif','"Cinzel","Cormorant Garamond",Georgia,serif','"Cormorant Garamond","Times New Roman",serif','"Trebuchet MS","Lucida Sans Unicode",Verdana,sans-serif','"Courier New",Consolas,monospace'];if(!isNaN(f)&&f>=0&&f<L.length)document.documentElement.style.setProperty('--font-app',L[f]);}catch(e){}})();
</script>
<link rel="canonical" href="https://filedn.eu/llN3kr5vmyEBPIWCwFj3O6h/">
<link rel="icon" href="https://filedn.eu/llN3kr5vmyEBPIWCwFj3O6h/Site_Web/favicondepascal.png" type="image/png">
<link rel="icon" href="https://filedn.eu/llN3kr5vmyEBPIWCwFj3O6h/Site_Web/favicondepascal.ico" type="image/x-icon">
<link rel="stylesheet" type="text/css" href="https://filedn.eu/llN3kr5vmyEBPIWCwFj3O6h/Site_Web/style.css">
<script src="https://filedn.eu/llN3kr5vmyEBPIWCwFj3O6h/Site_Web/script.js"></script>
<script src="https://filedn.eu/llN3kr5vmyEBPIWCwFj3O6h/Site_Web/menu.js" defer></script>
<link rel="stylesheet" href="https://filedn.eu/llN3kr5vmyEBPIWCwFj3O6h/Site_Web/basedusite.css">
<link rel="stylesheet" href="${prefix}assets/styles.css">
<script src="${prefix}assets/app.js" defer></script>
</head>
<body data-variant="${opts.variant}">
<nav class="social-menu" aria-label="Réseaux sociaux">
  <ul>
    <li><a href="https://fr.pinterest.com/pascal509/mes-tableaux-tous-genre/" target="_blank" rel="noopener">Pinterest</a></li>
    <li><a href="https://www.flickr.com/photos/delfossepascal" target="_blank" rel="noopener">Flickr</a></li>
    <li><a href="https://www.tumblr.com/lestoilesdepascal" target="_blank" rel="noopener">Tumblr</a></li>
    <li><a href="https://x.com/PascalDelfossee" target="_blank" rel="noopener">X</a></li>
    <li><a href="https://www.youtube.com/c/DelfossePascal" target="_blank" rel="noopener">YouTube</a></li>
  </ul>
</nav>
<header class="bb-header">
  <div class="toolbar" role="toolbar" aria-label="Barre d'outils">
    <button id="btn-music" type="button">Musique</button>
    <button id="btn-font"  type="button">Police</button>
    <button id="btn-home"  type="button">Accueil</button>
    <button id="btn-theme" type="button">Mode</button>
  </div>
</header>
<main class="bb-content">`;
}

function footHTML() {
  return `</main>
</body>
</html>`;
}

function mediaCard(item, relPathFromPage) {
  // item: { name, full (rel to page, url-encoded), kind, size }
  const safeName = htmlEscape(item.name);
  const safeFull = item.full; // already URL-encoded
  let inner = "";
  if (item.kind === "image") {
    inner = `<img loading="lazy" src="${safeFull}" alt="${safeName}" data-lb-full="${safeFull}" data-lb-name="${safeName}" data-lb-kind="image" data-lb-info="${htmlEscape(humanSize(item.size))}">`;
  } else if (item.kind === "video") {
    inner = `<video controls preload="metadata" src="${safeFull}" data-lb-full="${safeFull}" data-lb-name="${safeName}" data-lb-kind="video" data-lb-info="${htmlEscape(humanSize(item.size))}"></video>`;
  } else if (item.kind === "audio") {
    inner = `<audio controls preload="metadata" src="${safeFull}"></audio>`;
  } else if (item.kind === "cursor") {
    inner = `<a href="${safeFull}" download style="display:block;text-align:center;padding:20px;font-size:1.5rem;border:1px solid var(--card-border);border-radius:10px;width:100%;background:rgba(0,0,0,0.3);color:var(--silver);text-decoration:none;">▼ ${safeName}</a>`;
  } else if (item.kind === "model3d") {
    inner = `<a href="${safeFull}" download style="display:block;text-align:center;padding:20px;font-size:1rem;border:1px solid var(--card-border);border-radius:10px;width:100%;background:rgba(0,0,0,0.3);color:var(--silver);text-decoration:none;">⬢ ${safeName}</a>`;
  } else if (item.kind === "texture") {
    inner = `<a href="${safeFull}" download style="display:block;text-align:center;padding:20px;font-size:1rem;border:1px solid var(--card-border);border-radius:10px;width:100%;background:rgba(0,0,0,0.3);color:var(--silver);text-decoration:none;">▤ ${safeName}</a>`;
  } else {
    inner = `<a href="${safeFull}" download>${safeName}</a>`;
  }
  return `<div class="media-card">${inner}<div class="meta"><span class="name">${safeName}</span>${htmlEscape(humanSize(item.size))}</div></div>`;
}

function pagination(currentPage, totalPages) {
  if (totalPages <= 1) return "";
  const links = [];
  const prev = currentPage > 1
    ? (currentPage === 2 ? "index.html" : `page-${currentPage - 1}.html`)
    : null;
  const next = currentPage < totalPages ? `page-${currentPage + 1}.html` : null;
  links.push(prev
    ? `<a href="${prev}">◀ Précédent</a>`
    : `<span class="disabled">◀ Précédent</span>`);
  for (let i = 1; i <= totalPages; i++) {
    const href = i === 1 ? "index.html" : `page-${i}.html`;
    if (i === currentPage) links.push(`<span class="current">${i}</span>`);
    else links.push(`<a href="${href}">${i}</a>`);
  }
  links.push(next
    ? `<a href="${next}">Suivant ▶</a>`
    : `<span class="disabled">Suivant ▶</span>`);
  return `<nav class="pagination" aria-label="Pagination">${links.join("")}</nav>`;
}

function buildFolderPage(folderRel, folderName, items, kindsSummary, depth, pageIdx, totalPages, sliceItems, isCursor) {
  const title = folderName + (totalPages > 1 ? ` — page ${pageIdx}` : "");
  const v = variant(folderName + ":" + pageIdx);
  const head = headHTML({ title: "Pascal — " + title, depth, variant: v });
  const homeRel = relPrefix(depth) + "index.html";
  const heroIntros = [
    "Galerie de visuels animés. Chaque vignette dévoile son secret au clic.",
    "Sélection mystique. Survolez, cliquez, plongez.",
    "Une fenêtre vers les images vivantes. Échap referme tout.",
    "Petits enchantements graphiques rangés à votre disposition.",
    "Collection présentée en grille, ordonnée par nom.",
    "Vignettes prêtes à l'aperçu plein écran via la lightbox.",
    "Cliquez une image : visionneuse, navigation par flèches, fermeture par Échap."
  ];
  const intro = heroIntros[(v - 1) % heroIntros.length];

  let body = `<nav class="crumbs"><a href="${homeRel}">Accueil</a> &raquo; ${htmlEscape(folderName)}${totalPages > 1 ? ` &raquo; page ${pageIdx}/${totalPages}` : ""}</nav>
<section class="hero">
  <h1>${htmlEscape(folderName)}</h1>
  <p>${htmlEscape(intro)} <br><small>${items.length} fichier${items.length > 1 ? "s" : ""} au total · ${kindsSummary}</small></p>
</section>`;

  if (isCursor) {
    body += `<div class="cursor-instructions">
<h3>Installation des curseurs sous Windows</h3>
<ol>
  <li>Faire un <strong>clic droit</strong> sur le fichier puis « Enregistrer la cible sous » (ou télécharger via le bouton).</li>
  <li>Ouvrir <em>Paramètres &rarr; Périphériques &rarr; Souris &rarr; Options souris supplémentaires</em>.</li>
  <li>Onglet <strong>Pointeurs</strong> &rarr; sélectionner un pointeur &rarr; <em>Parcourir</em> &rarr; choisir le <code>.cur</code> ou <code>.ani</code>.</li>
  <li>Cliquer <em>Appliquer</em> puis <em>OK</em>.</li>
</ol>
</div>`;
  }

  body += `<section class="media-grid">`;
  for (const it of sliceItems) body += mediaCard(it);
  body += `</section>`;
  body += pagination(pageIdx, totalPages);
  return head + body + footHTML();
}

function buildRootIndex(folders, hasMusic) {
  const head = headHTML({ title: "Pascal — Accueil mystique", depth: 0, variant: 1 });
  const shapeList = shapes();
  let tiles = "";
  folders.forEach((f, i) => {
    const sh = shapeList[i % shapeList.length];
    const thumb = f.thumb
      ? `<div class="thumb" style="background-image:url('${f.thumb}')"></div>`
      : `<div class="thumb" style="background:linear-gradient(135deg,#3b2e7a,#7a4dff)"></div>`;
    tiles += `<a class="tile ${sh}" href="${urlEncodePath(f.rel)}/index.html">${thumb}<span class="badge">${f.count}</span><span class="label">${htmlEscape(f.name)}</span></a>`;
  });
  let body = `<section class="hero">
  <h1>✦ Univers Visuel de Pascal ✦</h1>
  <p>Collection hors-ligne de visuels animés, sons et atmosphères. Tout est local — aucune connexion requise. Navigation parmi les grimoires ci-dessous, lecteur musique en fenêtre indépendante pour accompagner votre lecture.</p>
  ${hasMusic ? `<button type="button" class="music-cta" id="btn-music-hero" onclick="if(window.BB)window.BB.openMusicWindow();else document.getElementById('btn-music').click();">♪ Ouvrir le lecteur musique ♪</button>` : ""}
</section>
<h2 class="section-title">Les dossiers du grimoire</h2>
<section class="tile-grid">${tiles}</section>`;
  return head + body + footHTML();
}

function buildMusicPlayerPage(tracks) {
  // Special page : popup. Same head minus toolbar/social? Keep both for consistency but it's standalone.
  const head = headHTML({ title: "Lecteur musique — Pascal", depth: 1, variant: 5 });
  let list = "";
  tracks.forEach((t, i) => {
    list += `<li data-idx="${i}" data-src="${t.full}"><span class="t-name">${htmlEscape(t.name)}</span><span class="t-size">${htmlEscape(humanSize(t.size))}</span></li>`;
  });
  const body = `<section class="hero">
  <h1>♫ Lecteur de musique ♫</h1>
  <p>Cette fenêtre reste ouverte pendant que vous naviguez. Fermez-la pour stopper la lecture.</p>
</section>
<section style="max-width:520px;margin:0 auto;background:var(--card-bg);border:1px solid var(--card-border);padding:18px;border-radius:14px;box-shadow:var(--shadow);">
<audio id="player" controls style="width:100%;margin-bottom:12px;"></audio>
<div style="display:flex;gap:8px;justify-content:center;margin-bottom:12px;flex-wrap:wrap;">
  <button type="button" id="prev-trk" style="padding:8px 14px;border-radius:8px;background:var(--accent-2);color:white;border:none;cursor:pointer;font-family:var(--font-app);">◀ Précédent</button>
  <button type="button" id="next-trk" style="padding:8px 14px;border-radius:8px;background:var(--accent-2);color:white;border:none;cursor:pointer;font-family:var(--font-app);">Suivant ▶</button>
  <button type="button" id="shuffle-trk" style="padding:8px 14px;border-radius:8px;background:var(--accent);color:white;border:none;cursor:pointer;font-family:var(--font-app);">⇄ Aléatoire</button>
</div>
<ol id="playlist" style="list-style:decimal inside;padding:0;margin:0;max-height:380px;overflow:auto;">${list}</ol>
</section>
<style>
#playlist li{padding:8px 10px;border-radius:6px;cursor:pointer;display:flex;justify-content:space-between;gap:10px;border:1px solid transparent;}
#playlist li:hover{background:rgba(122,77,255,0.15);}
#playlist li.active{background:var(--accent);color:white;border-color:var(--accent);}
#playlist .t-size{font-size:0.8rem;color:var(--muted);}
#playlist li.active .t-size{color:rgba(255,255,255,0.8);}
</style>
<script>
(function(){
  var pl = document.getElementById("playlist");
  var audio = document.getElementById("player");
  var lis = pl.querySelectorAll("li");
  var cur = 0;
  function play(i){
    if(!lis.length) return;
    cur = ((i % lis.length) + lis.length) % lis.length;
    lis.forEach(function(li){ li.classList.remove("active"); });
    lis[cur].classList.add("active");
    audio.src = lis[cur].getAttribute("data-src");
    audio.play().catch(function(){});
    lis[cur].scrollIntoView({block:"nearest"});
  }
  lis.forEach(function(li){
    li.addEventListener("click", function(){ play(parseInt(li.getAttribute("data-idx"),10)); });
  });
  document.getElementById("prev-trk").addEventListener("click", function(){ play(cur-1); });
  document.getElementById("next-trk").addEventListener("click", function(){ play(cur+1); });
  document.getElementById("shuffle-trk").addEventListener("click", function(){ play(Math.floor(Math.random()*lis.length)); });
  audio.addEventListener("ended", function(){ play(cur+1); });
  if(lis.length){ play(0); audio.pause(); } // load first but don't autoplay
})();
</script>`;
  return head + body + footHTML();
}

// --------------- SCAN ---------------
function scanRoot() {
  // Two-level scan : root entries are dirs; each may contain subdirs (image/* and musique/*)
  const top = fs.readdirSync(ROOT, { withFileTypes: true })
    .filter(d => d.isDirectory() && !d.name.startsWith(".") && d.name !== "assets" && d.name !== "node_modules");
  const folders = [];
  for (const t of top) {
    const topPath = path.join(ROOT, t.name);
    const sub = fs.readdirSync(topPath, { withFileTypes: true });
    const subDirs = sub.filter(d => d.isDirectory());
    const subFiles = sub.filter(d => d.isFile()).map(d => d.name);
    // If this top-level dir contains files directly, treat it as a leaf
    if (subFiles.length > 0) {
      const items = subFiles.map(f => fileInfo(path.join(t.name, f))).filter(Boolean);
      if (items.length) folders.push({ rel: t.name, name: t.name, items });
    }
    // Add each subdir as a separate folder
    for (const sd of subDirs) {
      const sdRel = path.join(t.name, sd.name).replace(/\\/g, "/");
      const fls = fs.readdirSync(path.join(ROOT, sdRel), { withFileTypes: true })
        .filter(d => d.isFile()).map(d => d.name);
      const items = fls.map(f => fileInfo(sdRel + "/" + f)).filter(Boolean);
      if (items.length) folders.push({ rel: sdRel, name: sd.name, items });
    }
  }
  return folders;
}

function fileInfo(relPath) {
  const abs = path.join(ROOT, relPath);
  let st;
  try { st = fs.statSync(abs); } catch(e){ return null; }
  if (!st.isFile()) return null;
  const k = classify(path.basename(relPath));
  if (!k) return null;
  return {
    name: path.basename(relPath),
    rel: relPath.replace(/\\/g, "/"),
    size: st.size,
    kind: k
  };
}

function kindsSummary(items) {
  const m = {};
  for (const it of items) m[it.kind] = (m[it.kind] || 0) + 1;
  const labelMap = { image: "image", video: "vidéo", audio: "audio", cursor: "curseur", texture: "texture", model3d: "modèle 3D" };
  return Object.keys(m).map(k => m[k] + " " + labelMap[k] + (m[k] > 1 ? "s" : "")).join(", ");
}

// --------------- WRITE ---------------
function main() {
  const folders = scanRoot();
  console.log("Dossiers détectés :", folders.length);

  // Tri stable par nom
  folders.sort((a, b) => a.name.localeCompare(b.name, "fr"));

  for (const f of folders) {
    const depth = depthOf(f.rel);
    const dirAbs = path.join(ROOT, f.rel);
    // items already have rel from ROOT; convert to rel from this folder (just basename, since they all live IN the folder)
    // Actually fileInfo uses the relPath under ROOT. The link from a page inside the folder should just be the filename URL-encoded.
    const itemsLocal = f.items.map(it => ({
      name: it.name,
      full: encodeURIComponent(it.name),
      size: it.size,
      kind: it.kind
    }));
    // Stable name sort
    itemsLocal.sort((a, b) => a.name.localeCompare(b.name, "fr", { numeric: true }));
    const totalPages = Math.max(1, Math.ceil(itemsLocal.length / PER_PAGE));
    const isCursor = itemsLocal.some(i => i.kind === "cursor");
    const summary = kindsSummary(itemsLocal);
    for (let p = 1; p <= totalPages; p++) {
      const slice = itemsLocal.slice((p - 1) * PER_PAGE, p * PER_PAGE);
      const html = buildFolderPage(f.rel, f.name, itemsLocal, summary, depth, p, totalPages, slice, isCursor);
      const out = p === 1 ? "index.html" : `page-${p}.html`;
      fs.writeFileSync(path.join(dirAbs, out), html, "utf8");
    }
    // Pick a thumb : first image-kind item
    const thumb = itemsLocal.find(i => i.kind === "image");
    f.thumb = thumb ? urlEncodePath(f.rel) + "/" + thumb.full : null;
    f.count = itemsLocal.length;
    console.log(" -", f.rel, "→", itemsLocal.length, "items,", totalPages, "page(s)");
  }

  // Music player page
  const musiqueFolder = folders.find(f => f.rel === "musique");
  const hasMusic = musiqueFolder && musiqueFolder.items.some(i => i.kind === "audio");
  if (hasMusic) {
    const tracks = musiqueFolder.items
      .filter(i => i.kind === "audio")
      .map(i => ({ name: i.name, full: encodeURIComponent(i.name), size: i.size }))
      .sort((a, b) => a.name.localeCompare(b.name, "fr", { numeric: true }));
    const html = buildMusicPlayerPage(tracks);
    fs.writeFileSync(path.join(ROOT, "musique", "player.html"), html, "utf8");
    console.log(" - musique/player.html →", tracks.length, "pistes");
  }

  // Root index — use only top-level dirs as tile entries (one per top dir), but here we already have flat list of all subdirs which is preferable for navigation. Actually expose ALL folders so user can jump anywhere.
  const tiles = folders
    .filter(f => f.rel !== "musique") // music has its own button
    .map(f => ({
      rel: f.rel, name: f.name,
      thumb: f.thumb, count: f.count
    }));
  // Add a music tile too, leading to musique/index.html (the playlist gallery)
  if (musiqueFolder) {
    tiles.push({
      rel: musiqueFolder.rel,
      name: "Musique (galerie)",
      thumb: null,
      count: musiqueFolder.count
    });
  }
  const rootHTML = buildRootIndex(tiles, hasMusic);
  fs.writeFileSync(path.join(ROOT, "index.html"), rootHTML, "utf8");
  console.log("Root index.html écrit (", tiles.length, "tuiles).");

  console.log("OK.");
}

main();
