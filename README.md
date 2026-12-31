# Elle fut ma rose

Site personnel, statique et contemplatif, destiné à Lévana.  
La lecture avance phrase après phrase, puis dévoile le poème *Elle fut ma rose*.

Le projet n’utilise que HTML, CSS et JavaScript natifs. Aucun backend, aucune base de données, aucune API externe, et aucun serveur Node.js n’est nécessaire en production.

## Structure

```
elle-fut-ma-rose/
├── index.html              Page unique
├── css/style.css           Mise en forme et ambiance
├── js/content.js           Textes des dix scènes
├── js/app.js               Narration, interactions, poème
├── fonts/                  Polices hébergées localement
├── audio/her.m4a           Première chanson
├── audio/if-the-world-was-ending.m4a  Deuxième chanson, sans l’intro
├── audio/365.mp3           Troisième chanson
├── favicon.svg
├── .nojekyll               Évite le traitement Jekyll sur GitHub Pages
└── .github/workflows/pages.yml
```

Les chemins sont relatifs (`./css/style.css`, `./js/app.js`, `../fonts/...`) afin de fonctionner aussi bien à la racine d’un domaine que dans un sous-répertoire GitHub Pages (`https://compte.github.io/nom-du-depot/`).

## Lancer le site en local

Ouvrir directement `index.html` fonctionne, mais un petit serveur local est plus fiable pour les polices et les chemins relatifs.

Dans le dossier du projet :

```bash
python -m http.server 8080
```

Puis ouvrir [http://localhost:8080](http://localhost:8080).

Avec Node.js, uniquement pour le confort local :

```bash
npx --yes serve .
```

## Publier sur GitHub Pages

### 1. Créer le dépôt

1. Créer un dépôt GitHub, par exemple `elle-fut-ma-rose`.
2. Y envoyer le contenu de ce dossier (`index.html` doit se trouver à la racine du dépôt, ou dans `/docs` si vous choisissez cette option).

```bash
git init
git add .
git commit -m "Publier Elle fut ma rose"
git branch -M main
git remote add origin https://github.com/COMPTE/elle-fut-ma-rose.git
git push -u origin main
```

### 2. Activer GitHub Pages

Deux possibilités, au choix.

**Depuis la branche (le plus simple)**  
Dans le dépôt : *Settings → Pages → Build and deployment*.  
Source : *Deploy from a branch*.  
Branche : `main`, dossier `/ (root)`.

**Avec GitHub Actions**  
Dans *Settings → Pages*, choisir *GitHub Actions* comme source.  
Le workflow `.github/workflows/pages.yml` publie alors le site à chaque push sur `main`.

### 3. Adresse du site

- Site de compte : `https://COMPTE.github.io/`
- Site de projet : `https://COMPTE.github.io/elle-fut-ma-rose/`

La première publication peut prendre une ou deux minutes.

## Lecture

- Au chargement, le visiteur choisit d’abord une chanson.
- Un premier clic lance un extrait. Une confirmation demande ensuite s’il faut commencer avec ce titre.
- Ensuite, la première phrase apparaît.
- Un clic, un tap, un défilement vers le bas, ou les touches Entrée / Espace / flèche bas font avancer la lecture.
- Pendant l’apparition du texte, une première interaction termine l’animation sans changer de scène.
- Après la dixième scène, le poème se lit au défilement naturel.
- En fin de lecture, *Relire* permet de recommencer.
- Si le système demande moins d’animations (`prefers-reduced-motion`), le texte s’affiche sans apparition progressive.
- Après confirmation, la chanson choisie tourne en boucle pendant la navigation. *If the World Was Ending* commence à la première note de piano. Un bouton discret en haut à droite permet de couper le son. *Relire* ramène au choix de chanson.

## Licence des polices

Les fichiers du dossier `fonts/` proviennent de Cormorant Garamond et Outfit, distribuées sous SIL Open Font License.
