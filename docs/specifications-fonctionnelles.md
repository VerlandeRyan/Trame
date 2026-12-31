# Spécifications fonctionnelles (MVP)

> Statut : brouillon v0.1 — 2026-10-09 — les points « à trancher » sont listés en section 4

Rôles : **Visiteur** (non connecté), **Utilisateur** (connecté via Google), **Administrateur**. Le vocabulaire est défini en section 6 (glossaire), les données dans le [modèle](modele-de-donnees.md).

## 1. User stories et critères d'acceptation

### Découverte
**US-15 — Consulter l'accueil** (visiteur, utilisateur)
- Blocs : « À la une » (carrousel de 3 œuvres, populaires de la semaine puis nouveautés) ; « Populaire » (les plus ajoutées à une liste sur 30 jours, ou depuis toujours sous 3 œuvres ajoutées sur la période) ; ajoutées au catalogue ; mieux notées (seuil RG-04) ; « Une œuvre manque à Trame ? » (lien vers US-09). Chaque couverture d'une rangée permet d'ajouter l'œuvre à sa liste, et « Tout voir » ouvre le Catalogue trié comme la rangée.
- **Deux accueils selon la connexion.** Visiteur : mur de couvertures, titre, phrase sur Trame, recherche et « Créer ma liste de lecture ». Connecté : « Bon retour, pseudo » avec le résumé de sa liste (recherche au-dessus sur grand écran) et la rangée « Reprendre » (œuvres en cours, bouton +1, lien « Ma liste »). Si la liste est vide, un message d'accueil seul remplace cette rangée.
- **Navigation** : au bureau, un menu latéral (Accueil, Catalogue, Ma liste, Paramètres, groupe Administration d'un admin, compte) ; en dessous de 1024 px, quatre onglets (Accueil, Catalogue, Ma liste, Profil ou Connexion). Les entrées d'une page qui n'existe pas encore restent visibles, grisées.
- « À la une » : les 3 œuvres les plus ajoutées à une liste sur les 7 derniers jours, complétées au besoin par les plus récentes du catalogue, de sorte que le bloc n'est jamais vide. Pastille « Populaire cette semaine » (et nombre de lecteurs) à partir de 3 ajouts, sinon « À découvrir ».
- Le carrousel passe à l’œuvre suivante toutes les 6 s, s’arrête au survol de la carte, au focus clavier ou avec son bouton pause, ne bouge pas seul si l’animation est réduite, et reste utilisable au clavier. Mise en avant éditoriale ou sponsorisée : hors MVP.

**US-01 — Rechercher une œuvre** (visiteur, utilisateur)
- La recherche se fait depuis l'accueil et le Catalogue (entrée de navigation présente sur toutes les pages), ainsi que depuis la page introuvable.
- La recherche porte sur titre (et titres alternatifs), auteur, éditeur/plateforme ; elle est insensible à la casse et aux accents et tolère une faute de frappe légère.
- Les résultats apparaissent pendant la saisie à partir de 2 caractères, avec couverture, titre, type, auteur (les deux noms pour un duo, « Collectif » à partir de trois).
- Chaque mot saisi doit correspondre à un titre, un auteur, un éditeur, un format ou un genre (« aube manga » trouve Aube Fictive). Sans résultat complet, les œuvres qui contiennent au moins un mot sont proposées, avec une mention « résultats approchants ».
- La page de résultats, « Catalogue », annonce le nombre d'œuvres qu'il contient ; sans texte de recherche, elle les liste des plus récemment ajoutées aux plus anciennes.
- Appuyer sur Entrée (ou « Voir les N résultats ») ouvre cette page : grille paginée par 20, nombre total, filtres Format, Genre, Statut de publication, Langue originale et Type avec le nombre d'œuvres par valeur, tri (pertinence, plus récentes, les plus suivies, les mieux notées, titre A → Z).
- « Les plus suivies » : ajouts à une liste sur 30 jours, puis depuis toujours. « Les mieux notées » : moyenne à partir de 10 notes (RG-04), les autres œuvres ensuite par titre ; la moyenne s'affiche sur les couvertures avec ce tri seulement. Un tri ne retire aucune œuvre.
- Un filtre accepte plusieurs valeurs (« en cours » ou « en pause ») ; les valeurs d'un même filtre s'additionnent (OU), sauf les genres où chaque genre choisi doit être présent (ET : « fantasy » et « humour ») ; les filtres entre eux se combinent. Un groupe sans valeur pour la recherche en cours n'est pas affiché.
- L'URL de la page porte la recherche, les filtres, le tri et la page : elle se partage et n'est pas indexée par les moteurs.
- Chaque résultat indique la langue d'origine (étiquette « EN » devant le titre) quand elle diffère de la langue de l'interface.
- Au bureau, chaque filtre est un menu, et ce qui est choisi s'affiche en pastilles retirables. Au mobile, les filtres s'ouvrent dans une feuille basse ; le bouton « Filtres » porte le nombre de choix, et la feuille a « Effacer ».
- Sans résultat : message clair et bouton « Proposer une œuvre » (US-09), inactif tant que US-09 n'existe pas.
- Les œuvres archivées n'apparaissent jamais.

**US-02 — Consulter une fiche œuvre**
- L'URL est `/work/{id}-{slug}` (`/en/work/…` en anglais : le préfixe de langue seul change) ; seul `{id}` est lu ; un slug erroné redirige vers l'URL canonique.
- La fiche affiche : couverture, titre (dans la langue de l'interface si disponible, sinon le titre original), titres alternatifs avec leur langue, langue originale, type, statut de publication, synopsis (avec sa langue et sa source, un synopsis traduit automatiquement est signalé), nombre de chapitres et de tomes (« ? » tant que l'œuvre est en cours), auteurs (avec rôle), éditeurs/plateformes, genres, liens « lire » et « acheter », œuvres liées regroupées par type de relation, nombre de membres qui l'ont dans leur liste (profils privés inclus, toujours affiché, « Membres 0 » compris ; décompte par statut hors MVP), note moyenne à partir de 10 notes (RG-04).
- Connecté, la fiche montre mon entrée de liste (statut, compteurs, note, dates de début et de fin) et permet de l'ajouter ou la modifier.
- La page est rendue côté serveur avec titre, description, balisage structuré et balises de partage.

**US-03 — Consulter une page auteur et une page éditeur/plateforme**
- Liste des œuvres liées, liens externes de l'auteur (sites et réseaux, en icônes, repliés au-delà de 3 personnes sur une fiche œuvre), nombre d'œuvres.

### Compte
**US-04 — Se connecter avec Google**
- Connexion en un clic ; un compte déjà connu est connecté directement et revient à la page où il se trouvait (langue comprise).
- À la première connexion, **aucun compte n'est créé tant que le handle n'est pas choisi** : l'utilisateur a 10 minutes. S'il abandonne ou laisse expirer, rien n'est enregistré et il peut recommencer.
- Handle : 3 à 30 caractères (lettres, chiffres, `_` et `-`), casse choisie conservée (« Ryan »), unique sans tenir compte de la casse ; les mots réservés et offensants sont refusés sans en donner la raison.
- Aucun mot de passe stocké ; seuls l'e-mail et l'identifiant Google sont conservés (jamais le nom Google). Session en cookie `httpOnly`, 30 jours, prolongée à chaque visite.
- Le changement de pseudo après la première connexion est traité à part (#105).

**US-12 — Supprimer mon compte**
- Bouton dans le profil avec confirmation ; supprime l'identité et la liste de lecture (voir exigences non fonctionnelles, RGPD).

### Suivi
**US-05 — Ajouter une œuvre à ma liste**
- Depuis une fiche, choix du statut (En cours, Terminé, À lire, En pause, Abandonné). Depuis la recherche, « Ajouter » met l'œuvre en « À lire » ; le statut se change ensuite sur la fiche ou dans Ma liste.
- Un visiteur qui choisit « Ajouter » est invité à se connecter ; à son retour, l'œuvre est ajoutée une fois, avec un « Annuler » (détail : [accueil-recherche](web/accueil-recherche.md)).
- Une seule entrée par couple (utilisateur, œuvre).
- Chaque statut a une couleur propre, toujours accompagnée de son libellé.

**US-06 — Mettre à jour ma progression**
- Compteurs **chapitres lus** et **tomes lus** modifiables indépendamment (saisie directe et boutons +1 / −1).
- Aucune validation croisée entre les deux compteurs ; un avertissement discret (non bloquant) si une valeur dépasse le nombre connu de chapitres/tomes parus.
- Note de 1 à 10, facultative et retirable.
- Les dates de début et de fin sont proposées automatiquement lors des changements de statut vers En cours / Terminé, et modifiables.
- Progresser sur une œuvre « À lire », « En pause » ou « Abandonné » demande avant de la passer en « En cours » (rien n'est enregistré si on annule). Atteindre le total connu de chapitres ou de tomes (« ? » tant que l'œuvre est en cours) propose de la passer en « Terminé » ; refuser garde le statut et enregistre quand même le compteur.
- Passer en « Terminé » à la main (fiche œuvre, liste, fenêtre de modification) avec un compteur sous le total paru connu propose de le mettre à ce total (« Compteurs au total ? ») : confirmer met seulement les compteurs en dessous et le statut, « Garder mes compteurs » enregistre le statut seul, fermer n'enregistre rien. Rien n'est proposé sans total connu ni si les compteurs y sont déjà.
- La saisie de lecture (statut, chapitres lus, tomes lus, note, dates, retirer de ma liste) existe en plusieurs briques, qui partagent leur logique de confirmation (`useReadingPrompt`) et d'écriture immédiate (`useOptimisticWrite`) : sur la fiche œuvre, le menu de statut et le panneau « Ma progression » ; dans la liste, le sélecteur de statut, la fenêtre « Modifier ma lecture » et la grille ; sur l'accueil, le +1 de « Reprendre la lecture ». Détail dans [docs/web/fiche-oeuvre.md](web/fiche-oeuvre.md) et [docs/web/liste-et-profil.md](web/liste-et-profil.md).

**US-07 — Consulter ma liste de lecture**
- Filtre par statut, tri (dernière mise à jour, titre, note), recherche dans ma liste ; bascule Liste / Grille.
- En grille, une pastille sur chaque couverture compte au choix les chapitres ou les tomes (interrupteur « Compter ») ; des boutons −1 / +1 la modifient, et au doigt glisser vers la gauche fait +1, vers la droite −1 (la couverture suit le doigt). L'ombre de la couverture a la couleur du statut.
- Chargement continu par pages de 50 (`pageSize` ≤ 50).
- Les totaux « chapitres lus » et « tomes lus » sont affichés séparément, jamais additionnés.
- Une œuvre archivée disparaît de la liste mais l'entrée est conservée ; elle réapparaît si l'œuvre est restaurée.

**US-08 — Profil public**
- URL `/u/{handle}` ; affiche les statistiques séparées (œuvres suivies, note moyenne donnée, répartition par statut), les œuvres les mieux notées et les dernières mises à jour (les entrées de la liste classées par `library_entry.updated_at` décroissant, une ligne par œuvre ; le journal de lecture servira à l'historique détaillé).
- Un lien mène à la page « Ma liste de lecture » : même page que US-07, en lecture seule pour un tiers, et seulement si le profil est public (la visibilité est celle du profil entier, pas par entrée).
- Le profil est **public par défaut** ; l'utilisateur peut le passer en privé à tout moment.
- Son propre profil, s'il est public, propose de copier son lien de partage ; la carte du compte du menu latéral (l'onglet « Profil » au mobile) y mène. Trouver et consulter le profil d'un autre membre (recherche de membres, page communauté) est hors MVP.

### Contribution
**US-09 — Proposer une œuvre manquante** (utilisateur)
- Formulaire : titre, type, auteur(s), éditeur/plateforme (facultatif), langue originale, au moins un lien **ou** une couverture, synopsis (facultatif, dans la langue originale).
- À la saisie du titre, une liste « c'est l'une de ces œuvres ? » évite les doublons.
- La soumission est créée en attente ; l'utilisateur voit son état (en attente / acceptée / refusée).
- Facultatif : un ou plusieurs liens avec une œuvre existante (type de relation : suite, préquelle, spin-off, même univers, contient ; RG-17).
- Limite de fréquence pour les nouveaux comptes.

**US-13 — Signaler un contenu** (utilisateur) : bouton « Signaler » sur une fiche ; le signalement est transmis à l'administrateur.

### Administration
**US-10 — Traiter les soumissions** (administrateur) : liste triée par complétude, comparaison avec les doublons candidats, actions Corriger, Accepter (crée un **brouillon** de fiche, éditable avant publication) / Refuser (avec motif court ; pour un doublon, l'œuvre dupliquée est indiquée). Les corrections avant décision sont historisées (qui, quand, avant/après).

**US-11 — Gérer le catalogue** (administrateur) : créer, modifier, publier, archiver et restaurer une œuvre, une personne, un éditeur/plateforme ; gérer relations, genres, liens et couvertures ; consulter les archives. À la création : « Enregistrer en brouillon » ou « Publier » (RG-23). Les champs obligatoires sont ceux de RG-22. À la saisie du nom ou du titre (création et renommage), un avertissement **non bloquant** liste les fiches du même nom, brouillons et archives compris (casse, accents et espaces superflus ignorés), avec un lien vers chacune : des homonymes légitimes existent. Archiver une personne ou un éditeur/plateforme encore lié à des œuvres non archivées est refusé (`PERSON_HAS_WORKS`, `PUBLISHER_HAS_WORKS`) tant que les liens ne sont pas retirés.

**US-14 — Demander le retrait d'un contenu** (auteur, éditeur ou tout visiteur) : page de contact dédiée ; objectif de traitement sous 48 h.

## 2. Règles de gestion
| Réf | Règle |
|---|---|
| RG-01 | Une entrée de liste est unique par (utilisateur, œuvre). |
| RG-02 | Les compteurs sont des entiers ≥ 0 et **indépendants** : aucune règle de cohérence entre chapitres et tomes. |
| RG-03 | Aucune statistique n'additionne chapitres et tomes. |
| RG-04 | La note est un entier de 1 à 10, facultatif. La note moyenne d'une œuvre n'est affichée qu'à partir de **10 notes** pour éviter les moyennes non significatives ; en dessous, seul le nombre de notes est indiqué. |
| RG-05 | Une « saison 2 » d'un webcomic reste la **même fiche** (les chapitres continuent). Une série clairement distincte reçoit sa propre fiche, reliée par une relation. |
| RG-06 | Un recueil est une fiche de type `anthology` reliée aux œuvres incluses par la relation `contains`. |
| RG-07 | Une œuvre publiée en ligne puis éditée en papier reste **une seule fiche** (ex. Les Veilleurs du Phare) : `chapters` pour la partie en ligne, `volumes` pour le papier. |
| RG-08 | Dédoublonnage sans ISBN : titre normalisé + recherche floue, proposé à l'utilisateur et vérifié par l'administrateur. |
| RG-09 | Toute suppression d'une fiche publiée est un archivage, réservé à l'administrateur ; une fiche archivée disparaît des listes et de la recherche publique mais reste restaurable. Seuls un brouillon et une fiche déjà archivée se suppriment définitivement (RG-23). |
| RG-10 | Un doublon accepté par erreur est archivé (pas de fusion dans le MVP) ; ses membres retrouvent l'œuvre conservée par la recherche. |
| RG-11 | Les liens externes sont en `https://`. |
| RG-12 | Les œuvres pour adultes ne sont **pas référencées** dans le MVP (hors périmètre) ; l'administrateur refuse leur soumission. Pas de champ « public » ni de gestion d'âge. |
| RG-14 | Chapitres et tomes sont des **entiers**. Les chapitres intermédiaires (10.5), postfaces et bonus ne sont pas comptés (ex. 92 épisodes, postface exclue). |
| RG-15 | Seules les parutions **déjà sorties** sont renseignées ; Trame n'est pas un calendrier de sorties (voir MangaCollec). |
| RG-16 | Un hors-série qui paraît aussi dans un recueil reste **une seule fiche**, reliée au recueil (`contains`) et à la série d'origine (`spin_off`). |
| RG-17 | Deux œuvres sont reliées par **une seule relation principale** (ex. `spin_off` pour Marées Rouges – Avant la Digue, même s'il est aussi une préquelle) ; la chronologie se précise dans le synopsis. |
| RG-18 | Tant qu'une œuvre est **en cours**, ses totaux (`chapters`, `volumes`) restent **vides** et s'affichent « ? » (ex. « chapitres 100/? · tomes 12/? »). Ils sont renseignés quand l'œuvre est terminée. Aucun avertissement de dépassement n'est affiché quand le total est inconnu. |
| RG-13 | La couverture n'est affichée que si `cover_consent` est vrai ou si l'administrateur l'a explicitement validée. |
| RG-19 | Une œuvre a une **langue originale** obligatoire. Elle est visible et suivable par tout utilisateur, quelle que soit la langue de l'interface ; aucune disponibilité par pays n'est calculée (ADR 0007). |
| RG-20 | Le **titre** affiché est celui de la langue de l'interface s'il existe, sinon le titre original. Les autres titres (traduit, international, ancien, court) restent recherchables. |
| RG-23 | **Brouillon** : une fiche créée « en brouillon » n'est visible que dans l'administration (ni listes, ni recherche, ni page publique) ; elle n'exige que le titre original (œuvre) ou le nom (personne, éditeur), les autres champs de RG-22 ne s'appliquent qu'à la publication (création publiée, ou remplacement qui porte `published: true`, dans la même écriture que la modification). Publier demande une confirmation et est à sens unique (pas de dépublication) ; publier une fiche incomplète est refusé (`VALIDATION_ERROR`). **Références** : un brouillon peut citer des fiches publiées ou en brouillon (personnes, éditeurs, œuvres liées) ; une œuvre publiée, ou qu'on publie, ne peut citer un brouillon (`DRAFT_REFERENCE`) : il faut le publier d'abord ou le retirer de la fiche. Une œuvre brouillon liée à une œuvre publiée n'apparaît pas dans les relations de la fiche publique de celle-ci. **Archivage** : un brouillon ne s'archive pas (`DRAFT_NOT_ARCHIVABLE`) ; une personne ou un éditeur encore lié à une œuvre non archivée, brouillon comprise, ne s'archive pas non plus (`PERSON_HAS_WORKS`, `PUBLISHER_HAS_WORKS`). **Suppression** : un brouillon ou une fiche archivée se supprime définitivement (`DELETE`, confirmation « irréversible », administrateur seul, sans délai ni trace en base), sauf si elle est encore citée (`RECORD_IN_USE` : personne ou éditeur crédité sur une œuvre, œuvre liée à une autre) ; une fiche publiée non archivée ne se supprime pas (`NOT_REMOVABLE`), elle s'archive d'abord. Supprimer une œuvre efface aussi les entrées de liste de lecture et le journal des membres qui la suivaient. **Administration** : pastille « Brouillon » (listes, fiche, propositions des sélecteurs de relations, d'où les archives sont exclues), brouillons en tête de liste par défaut (tri « Brouillons d'abord »), filtre d'état, bandeau « Brouillons à terminer » avec un lien par type, et bandeau « non visible du public » sur la fiche. Les œuvres publiées avant cette règle, qui peuvent être incomplètes, ne sont pas migrées : elles se complètent à leur prochain enregistrement. **Échecs d'écriture** : voir `docs/conventions-projet.md` (une panne se rejoue par « Réessayer », un refus s'affiche dans le formulaire). |
| RG-22 | **Champs obligatoires** de l'administration (marqués d'une étoile rouge dans les formulaires ; l'enregistrement d'une fiche publiée, ou la publication, est refusé sinon, `VALIDATION_ERROR` ; un brouillon n'exige que RG-23) : œuvre = titre, langue originale, type, statut, au moins un format, un auteur, un éditeur ou une plateforme et un synopsis dans la langue originale ; chaque ligne de titre alternatif = langue, type et titre ; de synopsis = langue, source et texte ; de crédit = personne et rôle ; de relation = œuvre liée et relation ; de lien = type et adresse ; personne et éditeur = nom et genre. Le pseudo l'est aussi à l'inscription. Tout le reste est facultatif. |
| RG-21 | Le **synopsis** affiché est celui de la langue de l'interface (officiel de préférence, puis saisi, puis automatique), sinon celui de la langue originale. Un synopsis traduit automatiquement est signalé comme tel. |

## 3. Cas limites
- **Les Veilleurs du Phare** : webtoon en ligne puis tomes papier chez Éditions du Phare → une fiche, deux éditeurs/plateformes, deux liens, `chapters` et `volumes`.
- **Lecteur qui a lu la version en ligne puis acheté le tome 1** : `chapters_read = 40`, `volumes_read = 1` — aucune incohérence.
- **Œuvre sans éditeur ni couverture** : valide si au moins un lien existe.
- **Titre qui change** : l'URL reste valide (seul l'`id` compte).
- **Recueil dont une œuvre est archivée** : la relation reste mais l'œuvre archivée n'est pas affichée.
- **Pseudonymes** : une `person` par nom d'usage au départ ; une table d'alias sera ajoutée seulement si le besoin apparaît.

## 4. Décisions produit prises (2026-10-09)
- Profil **public par défaut** (handle seulement, jamais l'e-mail), avec un interrupteur « privé ».
- Note moyenne affichée à partir de **10 notes**.
- **Pas d'œuvres pour adultes** dans le MVP : pas de champ « public », pas de floutage ni de confirmation d'âge. Priorité à la facilité d'accès des œuvres populaires et indépendantes.
- Journal de lecture (`reading_event`) **dans le MVP**.
- Pseudonymes : une `person` par nom d'usage ; alias plus tard si besoin.
- Contenu multilingue (2026-10-12, ADR 0007, #53) : l'API accepte `lang` (liste de langues dans la configuration de l'API) ; sans `lang`, titre et synopsis sont dans la langue originale. Un titre `short` ou `former` n'est jamais choisi comme titre affiché mais reste recherchable.
- Connexion et pseudo (2026-10-20, #22) : compte créé seulement au choix du handle (attente de 10 minutes, sans trace en cas d'abandon) ; handle avec la casse choisie, unicité insensible à la casse, mots réservés et offensants refusés ; seuls l'e-mail et l'identifiant Google sont conservés.

## 5. Points encore ouverts
Décidés au démarrage du ticket concerné :
- Changement de pseudo : historique des anciens handles, redirection de l'ancien profil, limite de fréquence (#105).
- Export des données et visibilité des notes d'un profil public (#34).
- Soumission : règles de la limite de fréquence, motifs de refus et de signalement prédéfinis, preuve du retrait (#31, #32, #33).
- Le proposant voit-il le motif de refus et peut-il le contester ? (#32).
- Textes légaux (#35).
- Faut-il faire converger les briques de saisie de lecture (US-06) en un seul composant, ou garder une brique par écran ?

Le reste relève de choix techniques, traités en ADR au démarrage du code.

## 6. Glossaire
Vocabulaire fonctionnel en français ; noms techniques (tables, colonnes) en anglais, détaillés dans le [modèle de données](modele-de-donnees.md).

| Terme | Définition | Nom technique |
|---|---|---|
| **Œuvre / fiche** | Un titre du catalogue ; une œuvre = une fiche, quel que soit le nombre de supports | `work` |
| **Type** | Structure de l'histoire : **série**, **one-shot**, **anthologie** (recueil d'histoires, d'un ou plusieurs auteurs). Indépendant du format et du genre | `work.type` (`series`, `oneshot`, `anthology`) |
| **Format** | Tradition ou mode de publication et de lecture : manga, manhwa, BD, webtoon (défilement vertical), webcomic… Plusieurs par œuvre | `genre` (`category = format`), `work_genre` |
| **Genre** | Thème de l'œuvre : fantasy, humour, science-fiction… Plusieurs par œuvre | `genre` (`category = theme`), `work_genre` |
| **Chapitre / épisode** | Unité de lecture en ligne ou en prépublication | `work.chapters`, `library_entry.chapters_read` |
| **Tome / volume** | Unité de lecture papier reliée | `work.volumes`, `library_entry.volumes_read` |
| **Statut de publication** | À venir, en cours, terminée, en pause, abandonnée | `work.status` |
| **Auteur / crédit** | Personne ou collectif lié à une œuvre avec un rôle (scénario, dessin, couleur, autre) | `person`, `work_credit` |
| **Éditeur / plateforme** | Maison d'édition, plateforme de lecture (ex. Webtoon) ou auto-édition | `publisher` |
| **Relation** | Lien entre deux œuvres (suite, préquelle, spin-off, même univers, contient…) | `work_relation` |
| **Archiver** | Retirer une fiche des listes sans la détruire (admin) ; restaurable | `deleted_at`, `deleted_by` |
| **Liste / entrée** | « Ma liste » : l'ensemble des œuvres suivies par un utilisateur ; une entrée est le suivi d'une œuvre (statut de lecture, compteurs, note, dates) | `library_entry` |
| **Compteurs** | « Chapitres lus » et « tomes lus », **indépendants** : jamais mappés ni additionnés | `chapters_read`, `volumes_read` |
| **Journal de lecture** | Historique en ajout seul des progressions | `reading_event` |
| **Soumission** | Proposition d'œuvre par un utilisateur, en attente de décision de l'administrateur | `submission` |
| **Handle** | Identifiant public unique, utilisé dans l'URL du profil | `app_user.handle` |
