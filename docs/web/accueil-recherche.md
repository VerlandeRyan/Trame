# Web — Accueil, recherche, 404

Comportement côté front (Nuxt) des écrans `/`, `/search` et de la page d'erreur. Le « quoi » fonctionnel est dans les [spécifications](../specifications-fonctionnelles.md) (US-01, US-15). Règles de conception générales (survol, zones de clic, animations) : [conventions §12](../conventions-projet.md). Composants : [composants.md](composants.md).

## Catalogue et recherche (US-01)
- `layout/SearchBox` : combobox ARIA (suggestions dès 2 caractères après 200 ms, 3 lignes + « Voir les N résultats », flèches/Entrée/Échap, clic extérieur ; une erreur d'API ferme le menu sans message) sur l'accueil, la 404 et la page `/search`. La coque n'en a pas : le Catalogue est toujours à un geste.
- Une suggestion : couverture `xs`, titre, puis « Format · Auteur » (à partir de trois auteurs, « Collectif », sauf si la saisie en désigne un ou deux : ils sont nommés). Les mots tapés sont en gras (début de mot, casse et accents ignorés, `splitByQueryHits`), le code de la langue originale précède le titre quand elle diffère de celle de l'interface. Sans résultat, le panneau dit « Aucune œuvre ne correspond à « x ». » (annoncé, sans option) ; des résultats approchants sont signalés au-dessus de la liste.

### Page `/search` (`pages/search.vue`)
- L'**URL est la source de vérité** (`q`, `type`, `format`, `genre`, `status`, `originalLanguage`, `page`) ; valeurs invalides ignorées (`parseSearchQuery`), **plusieurs valeurs par groupe** (liste séparée par des virgules dans l'URL ; OU dans un groupe sauf les genres en ET, ET entre groupes), changer un filtre revient à la page 1.
- Deux appels : `GET /works` (liste) et `GET /works/facets` (compteurs, hors `lang` et `page`).
- En-tête : « Catalogue », puis le champ `layout/SearchBox` (`variant="hero"`, `tall` : 54 px) : sa croix, ou Entrée sur un champ vidé, retire aussi le texte cherché et garde les filtres.
- Filtres, dans l'ordre Format, Genre, Publication, Langue originale, Type (`FILTER_KEYS`) ; un groupe sans valeur n'est pas affiché :
  - à partir de 768 px, `search/FilterBar` : un menu `ui/MultiSelect` par groupe, avec le nombre d'œuvres par valeur (champ « Chercher un genre » à partir de 7 genres, « Aucun genre trouvé » si rien ne correspond), puis « Effacer » ; les choix sont rappelés en pastilles, au libellé non cliquable ;
  - au mobile, le bouton « Filtres » (avec le nombre de choix) ouvre une feuille basse `UiModal placement="bottom"` : `search/Filters` et `search/FilterGroup` (groupes repliables, Format et Genre ouverts d'abord ainsi que ceux qui ont un choix, « Tout replier » / « Tout déplier » en tête ; boutons à bascule, désactivés au-delà de 10 choix ; un groupe replié dit ce qui est choisi ; champ « Chercher un genre » à partir de 7 genres), pied « Effacer » et « Voir N œuvres ». La feuille se ferme au passage en largeur bureau.
- Résultats : « N œuvres » et le tri, puis une grille de `work/Card` (`dense`, `show-language`) sur trois colonnes au mobile, à colonnes d'au moins 150 px à partir de 768 px ; `ui/Pagination` par liens.
- **Accueil, changement de langue ou de session** : la page n'est pas recréée, elle relit ses blocs en place. `home/BodySkeleton` remplace alors l'œuvre à la une et les rayons (après 150 ms), `.home__body` porte `aria-busy`. Pour un membre, `ContinueReading` (`isLoading`) remplace ses cartes par des cartes squelettes dans la même boîte (titre et lien restent réels). Les textes de l'en-tête viennent des clés de traduction : ils changent sans chargement.
- **Rechargement** (filtre, tri, page, nouvelle recherche) : la zone des résultats (`aria-busy`) montre un `work/CardSkeleton` par résultat affiché avant le rechargement (20 au plus, 5 si la liste était vide) à la place de la grille, à l'emprise d'une carte ; le décompte garde sa valeur précédente jusqu'à l'arrivée des données. Le premier affichage est rendu côté serveur : pas de squelette.
- Le texte cherché (2 caractères au moins) a sa propre pastille, loupe comprise, avant celles des filtres : sa croix retire le texte et garde les filtres (le tri « Pertinence » repasse à « Ajoutées récemment »). Elle ne compte pas dans le nombre de « Filtres ». « Effacer » garde le texte.
- Au mobile, « Filtres » est à gauche et le tri à droite, sur une ligne et à la même hauteur, sans pastilles ; au bureau, le décompte est à gauche et le tri à droite.
- Tri par `ui/Select` (menu stylé, texte « Trier par Pertinence ▾ » au bureau, le tri choisi seul au mobile ; `relevance`, `recent`, `popular`, `rating`, `title` ; avec `rating`, l'API donne la moyenne et `work/Card` l'affiche) : `sort` dans l'URL seulement s'il diffère de la pertinence, envoyé à la liste mais jamais aux compteurs ; le menu de suggestions se rouvre au clic ou au focus du champ.
- Page en `noindex`.
- « Proposer une œuvre » (US-09) est visible mais inactif.
- **Ajout à la liste** : chaque couverture porte un « + ».
  - Œuvre absente de la liste : « + » l'ajoute en « À lire » et le confirme par un toast avec « Annuler ». Œuvre déjà dans la liste : plus aucun bouton (le statut se change sur la fiche ou dans Ma liste).
  - Les œuvres de la page déjà dans la liste sont lues en un appel (`GET /me/entries/listed`) avec les résultats, qui s'affichent ensemble (pas de clignotement d'une page à l'autre). Si cette lecture échoue, un connecté ne voit aucun « + » et reçoit un toast « Réessayer » : jamais un ajout qui écraserait le statut d'une œuvre déjà suivie.
  - Visiteur : « + » ouvre la connexion ; au retour sur la recherche, l'œuvre choisie est ajoutée une seule fois (10 minutes), avec le même toast.
  - Écriture à effet immédiat (`useResultLibrary`) ; un échec rétablit l'état d'avant et propose « Réessayer ».
- Logique pure dans `utils/search.ts`.
- Tests de page : `clearNuxtData()` avant chaque test, les données étant partagées par leur clé.

## Accueil (US-15)
`pages/home.vue` (`path: '/'`) charge en parallèle `GET /works/featured`, `/works/popular`, `/works?sort=recent&pageSize=12` et `/works/top-rated` ; **un bloc vide ou dont l'appel échoue est masqué** (`loadOrFallback`), jamais d'erreur affichée.

### En-tête visiteur
`home/VisitorHero` : mur des couvertures de la page (64 images répétées, décor `aria-hidden`, fondu en trame dans le fond ; absent sans couverture), puis une plaque avec le titre, une phrase sur Trame, la recherche et « Créer ma liste de lecture » (ouvre la connexion).

### Accueil connecté
- Un membre (`useAuth` `authenticated`, lu au rendu serveur : pas de clignotement ; `pending` garde l'accueil visiteur) voit « Bon retour, pseudo » et le résumé de sa liste (« 4 lectures en cours, 2 qui attendent leur tour. »). La recherche n'est au-dessus qu'à partir de 1024 px : en dessous, l'onglet Catalogue la porte.
- `home/ContinueReading` (« Reprendre » : `GET /me/entries?status=reading&sort=updated&pageSize=12`) : une rangée qui défile de `home/ResumeCard` (couverture, titre, auteur, « N chapitres sur M » si le total est connu, barre, **+1**), lien « Ma liste ».
- Le +1 compte un chapitre (un tome pour une œuvre suivie par tomes, `incrementUnit`), passe par `useContinueReading` (file `useRequestQueue`, `PUT /works/:id/entry`, affichage immédiat, retour à l'état d'avant en cas d'échec) et par `useReadingPrompt` : atteindre le total connu demande « Tu as fini cette œuvre ? » ; une œuvre qui n'est plus « En cours » quitte la rangée, sans être remplacée.
- **Liste vide** (aucune œuvre, tous statuts : somme de `statusCounts`) : « Bienvenue sur Trame, pseudo » et « Ta liste est vide… », sans autre bloc à la place de « Reprendre ».
- Une panne de `/me/entries` masque la rangée (`null`) sans jamais afficher « liste vide » ; rien en cours mais une liste non vide : « Bon retour » sans rangée.
- La clé `useAsyncData` de la page contient l'état membre/visiteur. Tests de page : `enableAutoUnmount`, sinon une page restée montée relit ses données quand la connexion change.

### Blocs
- `home/Featured` : carrousel qui passe à l’œuvre suivante toutes les 6 s (le trait de l’œuvre affichée se remplit) ; le survol de la carte, le focus clavier ou le bouton pause l’arrêtent (au clavier, la pause puis les traits viennent avant la carte, tout en s’affichant sous elle), il attend tant qu’il est hors de l’écran, et il reste immobile si l’animation est réduite. Un trait par œuvre, et précédent/suivant à partir de 1024 px (au-dessous, on glisse). Couverture de 108 px au mobile (badge, titre et auteur à côté, le reste dessous), 180 px au bureau avec le texte en haut et le bouton en bas, au niveau du bas de la couverture. La carte porte la même trame que « Reprendre » et que le bloc « Une œuvre manque ». Badge « Populaire cette semaine » et ligne des lecteurs si `isPopular`, sinon badge « À découvrir » sans ligne des lecteurs.
- « Populaire en ce moment » (avant les nouveautés) : les œuvres les plus ajoutées à une liste depuis 30 jours, avec leur rang et « +N ce mois-ci ». Sous 3 œuvres sur la période, le rayon devient « Populaire » et classe tous les ajouts (« N ajouts »).
- Chaque rayon a son « Tout voir » vers `/search` trié de la même façon (`popular`, `recent`, `rating`).
- « Ajoutées au catalogue » et « Les mieux notées » : `home/Row` (rangée qui défile ; flèches à partir de 1024 px, chacune grisée en bout de rayon) de `work/Card`. « À la une » et les rangées partagent leur en-tête, `home/SectionHead`.
- **« + » sur une couverture** : ajoute l'œuvre en « À lire », avec le même composable et les mêmes règles que la recherche (`useResultLibrary`) ; absent pour une œuvre déjà dans la liste (`GET /me/entries/listed`), et un visiteur se connecte d'abord.
- « Une œuvre manque » : `home/MissingWork` (bouton inactif, US-09).
- `home/Explore` (formats et genres) n'est plus sur l'accueil ; il reste dans la galerie `/components`.
- La page annule les marges de `<main>` (`--main-pad-*`) pour que le mur touche les bords.
- Logique pure et types dans `utils/home.ts`.

### Cibles tactiles
Les flèches des sections et les pastilles d'Explorer gardent la taille dessinée avec une **zone tactile de 44 px invisible** (`::after`).

### Animations et geste
- Toutes dans `@media (prefers-reduced-motion: no-preference)` : le carrousel passe par un `<Transition mode="out-in">` dont le sens (variables `--slide-shift`, ±40 px, et `--slide-tilt`) suit le clic (suivant, précédent, trait) ; rien n'apparaît en fondu à l'arrivée sur la page (cela fausserait le contraste mesuré par axe-core).
- Le carrousel se **fait glisser au doigt** (`pointerdown`/`pointerup` de `featured__stage`, `touch-action: pan-y`, `swipeDirection` dans `utils/home.ts` : seuil de 40 px, geste plutôt horizontal ; la souris est ignorée).
- Au doigt, flèches, pastilles et chips prennent leur couleur de survol à l'appui (`:active`).

## Page 404 (`app/error.vue`)
Grand « 404 » en Big Shoulders Display, titre (`h1`), même texte d'aide au bureau et au mobile, champ de recherche (`LayoutSearchBox`), bouton « Retour à l'accueil », le tout dans un cadre (`UiPanel`) aux coins du panneau d'état. Les autres erreurs passent par `UiStatePanel tone="error"`. La « fiche retirée » attend un code d'erreur API dédié.
