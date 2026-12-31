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

## Avis de connexion (`useAuthAnnouncements`)
- Un avis est une annonce de la pile commune ([annonces](annonces.md)), sans bouton, qui se ferme aussi à la page suivante.
- Retour de Google : `useSignInReturnAnnouncement()` (layout par défaut) lit `/?auth_error=` (`cancelled`, `signup_cancelled` ou code d'erreur), l'annonce dans le navigateur puis retire le paramètre de l'adresse. `safeReturnTo` le retire aussi du `returnTo`.
- Déconnexion : `auth/SignOutRow` annonce « Tu es déconnecté » une fois la redirection faite, ou « Déconnexion impossible… » si elle échoue.
- Teintes : information (annulations), réussite (déconnexion), erreur (codes d'erreur de l'API, échecs).
