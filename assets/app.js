/* ================================================
   Site Pascal — app.js (offline-first, local)
   Délégation document → survit à menu.js réécrivant header.innerHTML
   ================================================ */
(function () {
  "use strict";

  // ---------- Restauration thème + police au plus tôt ----------
  try {
    var savedTheme = localStorage.getItem("bb_theme");
    if (savedTheme) document.documentElement.setAttribute("data-theme", savedTheme);
  } catch (e) {}

  var FONTS = [
    '"UnifrakturCook","Pirata One","MedievalSharp","Cinzel",Georgia,serif',
    '"Cinzel","Cormorant Garamond",Georgia,serif',
    '"Cormorant Garamond","Times New Roman",serif',
    '"Trebuchet MS","Lucida Sans Unicode",Verdana,sans-serif',
    '"Courier New",Consolas,monospace'
  ];
  var FONT_NAMES = ["Calligraphique", "Romaine", "Élégante", "Moderne", "Mono"];

  function applyFont(idx) {
    document.documentElement.style.setProperty("--font-app", FONTS[idx]);
  }
  try {
    var savedFont = parseInt(localStorage.getItem("bb_font") || "0", 10);
    if (isNaN(savedFont) || savedFont < 0 || savedFont >= FONTS.length) savedFont = 0;
    applyFont(savedFont);
  } catch (e) {}

  // ---------- Chemin racine via meta bb-depth ----------
  function computeHome() {
    var meta = document.querySelector('meta[name="bb-depth"]');
    var d = meta ? parseInt(meta.getAttribute("content") || "0", 10) : 0;
    if (isNaN(d) || d < 0) d = 0;
    return (d === 0 ? "" : "../".repeat(d)) + "index.html";
  }

  // ---------- Actions toolbar ----------
  function toggleTheme() {
    var cur = document.documentElement.getAttribute("data-theme");
    var next = cur === "light" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", next);
    try { localStorage.setItem("bb_theme", next); } catch (e) {}
  }
  function cycleFont() {
    var cur = 0;
    try { cur = parseInt(localStorage.getItem("bb_font") || "0", 10) || 0; } catch (e) {}
    var next = (cur + 1) % FONTS.length;
    applyFont(next);
    try { localStorage.setItem("bb_font", String(next)); } catch (e) {}
    // toast
    showToast("Police : " + FONT_NAMES[next]);
  }
  function openMusicWindow() {
    var meta = document.querySelector('meta[name="bb-depth"]');
    var d = meta ? parseInt(meta.getAttribute("content") || "0", 10) : 0;
    if (isNaN(d) || d < 0) d = 0;
    var prefix = d === 0 ? "" : "../".repeat(d);
    var url = prefix + "musique/player.html";
    var w = window.open(url, "bb_music_player", "width=520,height=720,menubar=no,toolbar=no,location=no,status=no,resizable=yes,scrollbars=yes");
    if (w && w.focus) w.focus();
  }

  function showToast(msg) {
    var el = document.getElementById("bb-toast");
    if (!el) {
      el = document.createElement("div");
      el.id = "bb-toast";
      el.style.cssText = "position:fixed;bottom:20px;left:50%;transform:translateX(-50%);background:rgba(122,77,255,0.95);color:white;padding:10px 18px;border-radius:24px;font-family:var(--font-app);z-index:10000;box-shadow:0 6px 20px rgba(0,0,0,0.5);transition:opacity .3s;opacity:0;";
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.style.opacity = "1";
    clearTimeout(el._t);
    el._t = setTimeout(function(){ el.style.opacity = "0"; }, 1800);
  }

  // ---------- Délégation : survit à menu.js (header.innerHTML = ...) ----------
  document.addEventListener("click", function (e) {
    if (!e.target || !e.target.closest) return;
    var btn = e.target.closest("#btn-music, #btn-font, #btn-home, #btn-theme");
    if (!btn) return;
    e.preventDefault();
    switch (btn.id) {
      case "btn-music": openMusicWindow(); break;
      case "btn-font":  cycleFont(); break;
      case "btn-home":  window.location.href = computeHome(); break;
      case "btn-theme": toggleTheme(); break;
    }
  });

  // ---------- LIGHTBOX ----------
  var lb = null, lbImg = null, lbVideo = null, lbInfo = null;
  var lbItems = [];
  var lbIndex = 0;

  function ensureLightbox() {
    if (lb) return;
    lb = document.createElement("div");
    lb.className = "lightbox";
    lb.innerHTML = ''
      + '<button class="lb-close" type="button" aria-label="Fermer">×</button>'
      + '<button class="lb-nav lb-prev" type="button" aria-label="Précédent">◀</button>'
      + '<img alt="" style="display:none;">'
      + '<video controls style="display:none;"></video>'
      + '<div class="lb-info"></div>'
      + '<button class="lb-nav lb-next" type="button" aria-label="Suivant">▶</button>';
    document.body.appendChild(lb);
    lbImg = lb.querySelector("img");
    lbVideo = lb.querySelector("video");
    lbInfo = lb.querySelector(".lb-info");

    lb.addEventListener("click", function (e) {
      if (e.target === lb) closeLightbox();
    });
    lb.querySelector(".lb-close").addEventListener("click", closeLightbox);
    lb.querySelector(".lb-prev").addEventListener("click", function(e){ e.stopPropagation(); navLightbox(-1); });
    lb.querySelector(".lb-next").addEventListener("click", function(e){ e.stopPropagation(); navLightbox(1); });
  }

  function showLightbox(idx) {
    ensureLightbox();
    if (!lbItems.length) return;
    lbIndex = ((idx % lbItems.length) + lbItems.length) % lbItems.length;
    var it = lbItems[lbIndex];
    lbImg.style.display = "none";
    lbVideo.style.display = "none";
    try { lbVideo.pause(); } catch(e){}
    if (it.kind === "video") {
      lbVideo.src = it.full;
      lbVideo.style.display = "";
    } else {
      lbImg.src = it.full;
      lbImg.alt = it.name || "";
      lbImg.style.display = "";
    }
    lbInfo.textContent = (it.name || "") + (it.info ? " · " + it.info : "") + " (" + (lbIndex+1) + "/" + lbItems.length + ")";
    lb.classList.add("open");
  }
  function closeLightbox() {
    if (!lb) return;
    lb.classList.remove("open");
    try { lbVideo.pause(); } catch(e){}
    lbImg.src = "";
    lbVideo.src = "";
  }
  function navLightbox(delta) {
    showLightbox(lbIndex + delta);
  }

  // Délégation clic sur media-card[data-lb-full]
  document.addEventListener("click", function (e) {
    if (!e.target || !e.target.closest) return;
    var el = e.target.closest("[data-lb-full]");
    if (!el) return;
    // collect items (cache once per page)
    if (!lbItems.length) {
      var all = document.querySelectorAll("[data-lb-full]");
      lbItems = Array.prototype.map.call(all, function (n) {
        return {
          full: n.getAttribute("data-lb-full"),
          name: n.getAttribute("data-lb-name") || "",
          info: n.getAttribute("data-lb-info") || "",
          kind: n.getAttribute("data-lb-kind") || "image"
        };
      });
    }
    var all2 = document.querySelectorAll("[data-lb-full]");
    var idx = Array.prototype.indexOf.call(all2, el);
    if (idx < 0) idx = 0;
    showLightbox(idx);
  });

  // Clavier
  document.addEventListener("keydown", function (e) {
    if (!lb || !lb.classList.contains("open")) return;
    if (e.key === "Escape") closeLightbox();
    else if (e.key === "ArrowLeft") navLightbox(-1);
    else if (e.key === "ArrowRight") navLightbox(1);
  });

  // Petit indicateur global pour les tests
  window.BB = {
    cycleFont: cycleFont,
    toggleTheme: toggleTheme,
    openMusicWindow: openMusicWindow,
    computeHome: computeHome,
    fonts: FONT_NAMES
  };
})();
