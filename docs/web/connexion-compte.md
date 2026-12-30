# Web — Connexion, inscription et déconnexion

Comportement côté front (Nuxt) de la connexion Google, de l'inscription (choix du pseudo) et de la déconnexion (#104, US-04). Le « quoi » fonctionnel est dans les [spécifications](../specifications-fonctionnelles.md) (US-04) ; les routes `/auth` sont dans [architecture.md](../architecture.md) §3. Composants : [composants.md](composants.md).

## Session
`plugins/auth.ts` lit `GET /auth/me` au rendu serveur, seulement si le cookie de session est présent (délai maximal de 3 s ; le `Set-Cookie` de prolongation est renvoyé au navigateur) dans `useAuth()` (`useState('auth')` : `anonymous | pending | authenticated`, `createAccount`, `signOut('logout' | 'cancel')`).

## Fenêtre de connexion
- `auth/SignInModal` : montée une fois dans `layouts/default.vue`, ouverte par `useSignInModal()` depuis « Se connecter » (menu latéral) et les gestes réservés aux membres (« Créer ma liste de lecture », « Ajouter »…) ; feuille basse au mobile via `useNarrowScreen`.
- « Continuer avec Google » est un **lien** (`UiButton href`, navigation complète) vers `/api/v1/auth/google?returnTo=<page courante>` ; `returnTo` est toujours revalidé par `safeReturnTo` (chemin du site seulement).
- **Fenêtre** : `UiModal plain` (sans filet, titre à l'encre en Big Shoulders, croix de 40 px à zone tactile de 44 px), tailles de la maquette 15 ; boutons pleine largeur en `UiButton block`.
- **Langue** : l'API ramène sur `/en/signup/handle` et `/en/?auth_error=` quand le `returnTo` commence par `/en` (le parcours reste dans la langue de la page d'origine).

## Page « Connexion » (`/signin`)
- Page complète ouverte par l'onglet « Connexion » d'un visiteur au mobile : éventail de couvertures vides (décor), titre, bouton Google, puis la langue et le thème, qui n'ont pas d'autre place sous 1024 px.
- L'onglet passe la page lue (`/signin?from=…`) : Google y ramène, dans la langue affichée ; sans elle, ou pour une adresse hors du site, retour à l'accueil.
- Un membre est renvoyé à l'accueil (middleware `visitor`).

## Choix du pseudo
- L'API ramène sur `/signup/handle` (`pages/signup/handle.vue`, layout `signup` : barre du logo seule).
- Validation locale 3–30 `[A-Za-z0-9_-]` (`isValidHandle`), erreurs `HANDLE_TAKEN` / `HANDLE_NOT_ALLOWED` lues dans la réponse de `POST /auth/handle` (**pas de « pseudo disponible » en direct** : pas de route de vérification, écart assumé avec la maquette 15).
- `SIGNUP_EXPIRED` ⇒ accueil avec avis ; « Annuler l'inscription » ⇒ `POST /auth/cancel`. Sans inscription en attente la page renvoie à l'accueil.

## Déconnexion
- « Se déconnecter » est dans les Paramètres (`auth/SignOutRow`), avec confirmation `UiConfirm`, puis retour à l'accueil.
- Un échec de déconnexion ou d'abandon est annoncé, jamais silencieux.
- Depuis une fiche d'administration modifiée, c'est le départ vers les Paramètres qui demande « Quitter sans enregistrer ? » ([administration.md](administration.md)).

## Avis (`auth/Notice`)
- Affiché dans le layout par défaut : avis de `/?auth_error=` (`cancelled` ou code d'erreur) puis nettoyage de l'URL.
- Il affiche aussi l'avis posé par le code (`useAuthNotice()` : « Tu es déconnecté » en vert après une déconnexion, « Déconnexion impossible… » en rouge si elle échoue), qui disparaît à la navigation suivante (sauf `keepOnce`, posé avant une redirection : il survit à ce changement d'adresse seulement, `auth/Notice` ne l'efface qu'au suivant).
- Le bandeau lui-même est `auth/NoticeBar` : il se ferme seul (5 s, 10 s pour une erreur, comme les annonces), avec une barre de décompte, en pause tant que la souris le survole ou que le focus y est ; la croix a le même survol que celle des annonces (mixins `countdown-bar` et `dismiss-button`, composable `useAutoDismiss`, partagés avec `ui/ToastItem`). `auth/Notice` suit l'adresse : sans `auth_error`, plus d'avis de ce type. `safeReturnTo` retire ce paramètre du `returnTo`, sinon l'avis revenait après une connexion faite depuis la page qui l'affichait.
- Teintes : jaune = information (annulations), vert = réussite, rouge = erreur (codes d'erreur de l'API, échecs).
