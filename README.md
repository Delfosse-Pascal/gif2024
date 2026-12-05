# Site Pascal — Galerie hors-ligne

<!-- bloc-github:debut -->
> 📦 **Dépôt GitHub de la collection « gif2024 »** — fichiers texte uniquement ; les médias restent sur le site.

- 🌐 **Site en ligne** : <https://filedn.eu/llN3kr5vmyEBPIWCwFj3O6h/gif2024/index.html>
- 💾 **En local** : copiez le dossier complet (avec les médias) et double-cliquez sur `index.html`.

## 📁 Contenu du dossier

| Dossier | Contenu (premier niveau) |
|---|---|
| racine | HTML : 1 · code : 1 · sous-dossiers (non versionnés) : 3 |
| `assets/` | code : 2 |
| `image/` | sous-dossiers (non versionnés) : 14 |
| `musique/` | HTML : 2 · audio : 7 |

## 🚫 Ce que ce dépôt GitHub contient (et ne contient pas)

- Seuls les **fichiers texte** (HTML, CSS, JS, JSON, Markdown, TXT, scripts) de la racine et des sous-dossiers directs sont versionnés, 10 Mo maximum par fichier.
- **Ne sont pas versionnés** : images, audio, vidéos, polices, curseurs, PDF et ebooks, archives, exécutables, ainsi que tous les sous-dossiers de 2e niveau et plus.
- Un clone du dépôt ne contient donc pas les médias : la consultation complète se fait en ligne ou avec une copie locale du dossier.
<!-- bloc-github:fin -->


Site statique HTML/CSS/JS pur, navigable directement via `file://` ou via un petit serveur HTTP local. Aucune dépendance Node/npm à l'exécution, pas de framework.

---

## Ouvrir le site

### Option 1 — Double-clic
Ouvrir `index.html` à la racine dans un navigateur récent (Chrome, Firefox ou Edge).

### Option 2 — Serveur local (recommandé)
Certains navigateurs limitent le `file://` (chemins relatifs, lecture audio). Lancer un mini serveur :

```powershell
cd F:\Public_Folder\gif2024
python -m http.server 8766
```

Puis ouvrir `http://localhost:8766/`.

---

## Structure du site

```
/
├─ index.html                ← entrée principale (tuiles vers chaque dossier)
├─ README.md                 ← ce fichier
├─ _generate.js              ← générateur (relancer après ajout de médias)
├─ assets/
│  ├─ styles.css             ← styles locaux (offline-first)
│  └─ app.js                 ← logique toolbar + lightbox + thème + police
├─ image/
│  ├─ Divers/                ← 54 GIF, paginé (index.html + page-2.html)
│  ├─ Entre ciel et terre/   ← 60 GIF
│  ├─ Gifs Animés _ Alphabet - (page 1/   ← 135 GIF, 3 pages
│  ├─ Gifs Animés _ Alphabet - (page 2/   ← 140 GIF, 3 pages
│  ├─ ...                     (pages 3 à 6)
│  ├─ GIFS ANIMES - (page 1)/  ← 77 GIF
│  ├─ GIFS ANIMES - (page 2)/  ← 81 GIF
│  ├─ GIFS ANIMES - Entre ciel et terre_files/  ← 69 GIF
│  ├─ Gifs Romance/           ← 24 GIF
│  ├─ Jumbo Gif/              ← 117 GIF, 3 pages
│  └─ Zodiaque/               ← 24 GIF
└─ musique/
   ├─ index.html              ← galerie audio (lecteurs HTML5 inline)
   ├─ player.html             ← lecteur popup (fenêtre nommée bb_music_player)
   └─ Musique (1..7).mp3
```

Chaque sous-dossier contenant des médias dispose de son `index.html`. Si plus de 50 fichiers, pagination automatique en `page-2.html`, `page-3.html`, etc.

---

## Fonctionnalités

### Barre d'outils (toutes pages)
Quatre boutons centrés sur une ligne :

| Bouton | Effet |
|--------|-------|
| **Musique** | Ouvre `musique/player.html` dans une fenêtre indépendante nommée `bb_music_player`. La fenêtre reste vivante quand vous changez de page → lecture continue. |
| **Police** | Cycle entre 5 polices (calligraphique, romaine, élégante, moderne, mono). Choix persisté dans `localStorage` (`bb_font`). |
| **Accueil** | Retour à `/index.html` racine via chemin relatif calculé depuis `<meta name="bb-depth">`. |
| **Mode** | Bascule clair/sombre. Persisté (`bb_theme`), restauré avant rendu pour éviter le flash. |

### Lightbox
Cliquer une image l'ouvre en plein écran. Navigation au clavier (← →) ou avec les flèches latérales. Fermeture par Échap, par le bouton ×, ou en cliquant en dehors de l'image.

### Lecteur musique (popup)
- Playlist cliquable, boutons Précédent / Suivant / Aléatoire.
- Enchaînement automatique des pistes.
- La fenêtre porte un nom fixe : si on reclique « Musique » depuis une autre page, c'est la même fenêtre qui revient au premier plan (pas de double instance).

### Charte
Violet sombre, noir, bleu nuit, argent. Motifs runiques discrets en fond. Chaque page reçoit une variante de gradient pour ne pas être identique à la précédente.

---

## Ressources externes injectées

Le site charge en parallèle les ressources du CDN `filedn.eu` (style.css, script.js, menu.js, basedusite.css) et les ressources locales (`assets/styles.css`, `assets/app.js`). **Si Internet est coupé, le site reste pleinement fonctionnel** : le CSS local couvre la mise en page, le JS local gère toutes les interactions.

### Points techniques (notes §5bis du cahier des charges)

- **`menu.js` du CDN** injecte un `<nav class="menu">` à l'intérieur du premier `<header>` via `header.innerHTML = menuContent + header.innerHTML`. Cette réécriture détruit tout event listener attaché directement aux boutons enfants. Notre `app.js` contourne cela en utilisant la **délégation sur `document`** plutôt que `addEventListener` sur les boutons.
- **Layout du `<header>`** : la nav injectée et la toolbar partagent le même conteneur. Le CSS force `display: flex; flex-direction: column !important;` pour empiler proprement social-menu / nav injectée / toolbar sur 3 lignes distinctes.
- **`basedusite.css` du CDN** peut imposer des `float` / `display: inline` sur `<header>`, `<nav>`, `<li>`. Sélecteurs spécifiques `body > header.bb-header …` + `!important` pour écraser.
- **Restauration thème / police synchrone** dans `<head>` avant tout rendu : évite le flash de thème clair sur fond sombre.

---

## Régénération du site

Après ajout / suppression de médias, relancer :

```powershell
cd F:\Public_Folder\gif2024
node _generate.js
```

Le script scanne toute l'arborescence, repère les médias (image, vidéo, audio, curseur, modèle 3D, texture), recrée tous les `index.html` et le lecteur musique.

---

## Curseurs Windows

Si un dossier contient des `.cur` ou `.ani`, sa page affichera automatiquement la procédure d'installation :

1. Clic droit sur le fichier → « Enregistrer la cible sous ».
2. Paramètres → Périphériques → Souris → Options souris supplémentaires.
3. Onglet **Pointeurs** → sélectionner un pointeur → **Parcourir** → choisir le `.cur`/`.ani`.
4. Appliquer puis OK.

(Aucun dossier de ce type n'est présent actuellement dans `gif2024`.)

---

## Compatibilité testée

- Chrome / Edge récents : OK
- Firefox récent : OK
- Mode hors-ligne (CDN bloqué) : OK — le site reste navigable
- Noms de fichiers avec espaces / parenthèses / accents : OK (encodage `encodeURIComponent` sur tous les liens médias)

---

## Liens sociaux

Présents en haut de chaque page : Pinterest, Flickr, Tumblr, X, YouTube.
