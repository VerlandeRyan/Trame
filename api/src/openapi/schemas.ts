/**
 * Response schemas of the public API. `satisfies` ties each schema to the service type, and
 * `strictObject` makes the contract test fail if a response gains an undocumented field.
 */
import { z } from 'zod';
import {
  CREDIT_ROLES,
  EXTERNAL_LINK_KINDS,
  GENRE_CATEGORIES,
  PERSON_KINDS,
  PUBLISHER_KINDS,
  RELATION_KINDS,
  SYNOPSIS_SOURCES,
  TITLE_KINDS,
  WORK_STATUSES,
  WORK_TYPES,
} from '../domain/catalogue-enums.js';
import { LIBRARY_STATUSES, PROFILE_VISIBILITIES, USER_ROLES } from '../domain/user-enums.js';
import { ERROR_CODES, type ErrorBody } from '../errors.js';
import type { GenreRecord } from '../repositories/genre.repository.js';
import type { LibraryEntry } from '../repositories/library.repository.js';
import type { PopularWork, WorkFacets, WorkSummary } from '../repositories/work.repository.js';
import type { AuthStatus } from '../services/auth.service.js';
import type { HealthStatus } from '../services/health.service.js';
import type { LibraryPage } from '../services/library.service.js';
import type { Profile } from '../services/profile.service.js';
import type {
  FeaturedItem,
  ListedWork,
  TopRatedWork,
  WorkDetail,
  WorkPage,
} from '../services/work.service.js';

const workType = z.enum(WORK_TYPES);
const workStatus = z.enum(WORK_STATUSES);
const externalLinkKind = z.enum(EXTERNAL_LINK_KINDS);
const personKind = z.enum(PERSON_KINDS);
const publisherKind = z.enum(PUBLISHER_KINDS);
const creditRole = z.enum(CREDIT_ROLES);
const titleKind = z.enum(TITLE_KINDS);
const relationKind = z.enum(RELATION_KINDS);

/** A work as shown on a list card. */
const workSummary = z.strictObject({
  id: z.number().int(),
  title: z.string().describe('Titre dans la langue demandée, sinon titre original.'),
  originalTitle: z.string(),
  originalLanguage: z.string().describe('Code ISO 639.'),
  type: workType,
  status: workStatus,
  formats: z.array(z.string()).describe('Codes des formats, triés.'),
  coverPath: z.string().nullable(),
  authors: z
    .array(z.string())
    .describe('Noms des auteurs, du rôle principal au secondaire, une fois par personne.'),
}) satisfies z.ZodType<WorkSummary>;

/** A page of the catalogue list. */
export const workPageSchema = z.strictObject({
  items: z.array(
    workSummary.extend({
      ratingAverage: z
        .number()
        .optional()
        .describe(
          'Moyenne sur une décimale ; seulement avec `sort=rating`, à partir de 10 notes (RG-04).',
        ),
    }) satisfies z.ZodType<ListedWork>,
  ),
  page: z.number().int(),
  pageSize: z.number().int(),
  total: z.number().int().describe('Nombre total d’œuvres correspondant à la recherche.'),
  approximate: z
    .boolean()
    .describe('Aucune œuvre ne contient tous les mots : la liste donne celles qui en ont un.'),
}) satisfies z.ZodType<WorkPage>;

/** Number of works per value of one filter. */
const facetCounts = z.array(z.strictObject({ code: z.string(), count: z.number().int() }));

/** Facet counts of every filter group. */
export const workFacetsSchema = z
  .strictObject({
    type: facetCounts,
    status: facetCounts,
    format: facetCounts,
    genre: facetCounts,
    originalLanguage: facetCounts,
  })
  .describe(
    'Œuvres par valeur de filtre ; chaque groupe ignore son propre filtre (sauf `genre`, en ET).',
  ) satisfies z.ZodType<WorkFacets>;

/** The home "featured" works. */
export const featuredListSchema = z
  .strictObject({
    items: z.array(
      workSummary.extend({
        synopsis: z
          .string()
          .nullable()
          .describe('Synopsis dans la langue demandée, sinon dans la langue originale.'),
        recentAdditions: z
          .number()
          .int()
          .describe(
            'Ajouts à une liste depuis 7 jours (0 si aucun), pour « N lecteurs l’ont ajoutée ».',
          ),
        isPopular: z
          .boolean()
          .describe('Vrai à partir de 3 ajouts récents : pastille « Populaire cette semaine ».'),
      }) satisfies z.ZodType<FeaturedItem>,
    ),
  })
  .describe('Jusqu’à 3 œuvres, la plus ajoutée à une liste récemment d’abord ; vide si aucune.');

/** The home "popular" works. */
export const popularListSchema = z
  .strictObject({
    isRecent: z
      .boolean()
      .describe(
        'Vrai si le classement porte sur 30 jours ; faux s’il porte sur tous les ajouts, faute de 3 œuvres ajoutées sur la période.',
      ),
    items: z.array(
      workSummary.extend({
        additions: z.number().int().describe('Ajouts à une liste sur la période classée.'),
      }) satisfies z.ZodType<PopularWork>,
    ),
  })
  .describe('Jusqu’à 12 œuvres, la plus ajoutée à une liste d’abord ; vide si aucune.');

/** The home "top rated" works. */
export const topRatedListSchema = z
  .strictObject({
    items: z.array(
      workSummary.extend({
        ratingCount: z.number().int(),
        ratingAverage: z.number().describe('Moyenne sur une décimale.'),
      }) satisfies z.ZodType<TopRatedWork>,
    ),
  })
  .describe(
    'Jusqu’à 12 œuvres ayant au moins 10 notes, les mieux notées d’abord ; vide si aucune.',
  );

/** An external link. */
const link = z.strictObject({
  kind: externalLinkKind,
  url: z.string(),
  label: z.string().nullable(),
});

/** Full detail of one work. */
export const workDetailSchema = z.strictObject({
  id: z.number().int(),
  title: z.string(),
  originalTitle: z.string(),
  originalLanguage: z.string(),
  type: workType,
  status: workStatus,
  synopsis: z.string().nullable(),
  synopsisLanguage: z.string().nullable(),
  synopsisSource: z.enum(SYNOPSIS_SOURCES).nullable(),
  chapters: z.number().int().nullable(),
  volumes: z.number().int().nullable(),
  startedOn: z.string().nullable().describe('Date ISO.'),
  endedOn: z.string().nullable().describe('Date ISO.'),
  coverPath: z.string().nullable(),
  alternativeTitles: z.array(
    z.strictObject({ language: z.string(), kind: titleKind, title: z.string() }),
  ),
  credits: z
    .array(
      z.strictObject({
        personId: z.number().int(),
        name: z.string(),
        kind: personKind,
        roles: z.array(creditRole),
        links: z.array(link),
      }),
    )
    .describe('Une entrée par personne, avec l’ensemble de ses rôles.'),
  publishers: z.array(
    z.strictObject({
      id: z.number().int(),
      name: z.string(),
      kind: publisherKind,
      url: z.string().nullable(),
    }),
  ),
  formats: z.array(z.string()),
  genres: z.array(z.string()),
  links: z.array(link),
  relations: z.array(
    z.strictObject({
      relation: relationKind,
      direction: z
        .enum(['outgoing', 'incoming'])
        .describe('`outgoing` : cette œuvre est la source ; `incoming` : elle est la cible.'),
      work: z.strictObject({ id: z.number().int(), title: z.string(), type: workType }),
    }),
  ),
  memberCount: z.number().int().describe('Lecteurs qui ont l’œuvre dans leur liste.'),
  ratingCount: z.number().int(),
  ratingAverage: z
    .number()
    .nullable()
    .describe('Moyenne sur une décimale ; `null` sous 10 notes (RG-04).'),
}) satisfies z.ZodType<WorkDetail>;

/** The genre and format list. */
export const genreListSchema = z.strictObject({
  items: z.array(
    z.strictObject({
      code: z.string(),
      category: z.enum(GENRE_CATEGORIES),
    }) satisfies z.ZodType<GenreRecord>,
  ),
});

/** The health probe answer. */
export const healthSchema = z.strictObject({
  status: z.enum(['ok', 'degraded']),
  database: z.enum(['up', 'down']),
}) satisfies z.ZodType<HealthStatus>;

/** Who is behind the request. */
export const authStatusSchema = z
  .discriminatedUnion('status', [
    z.strictObject({ status: z.literal('anonymous') }),
    z
      .strictObject({
        status: z.literal('pending'),
      })
      .describe('Identité Google validée : le handle reste à choisir (10 minutes).'),
    z.strictObject({
      status: z.literal('authenticated'),
      user: z.strictObject({
        id: z.number().int(),
        handle: z.string().describe('Pseudo public, avec la casse choisie.'),
        role: z.enum(USER_ROLES),
        profileVisibility: z.enum(PROFILE_VISIBILITIES),
      }),
    }),
  ])
  .describe(
    'Qui est derrière la requête. Jamais l’e-mail ni l’identifiant Google.',
  ) satisfies z.ZodType<AuthStatus>;

/** A reading-list entry. */
const libraryEntry = z.strictObject({
  status: z.enum(LIBRARY_STATUSES),
  chaptersRead: z.number().int().describe('Chapitres lus, indépendants des tomes.'),
  volumesRead: z.number().int().describe('Tomes lus, indépendants des chapitres.'),
  rating: z.number().int().nullable().describe('Note de 1 à 10, `null` si non notée.'),
  startedOn: z.string().nullable().describe('Date `YYYY-MM-DD`.'),
  finishedOn: z.string().nullable().describe('Date `YYYY-MM-DD`.'),
}) satisfies z.ZodType<LibraryEntry>;

/** The signed-in user's entry for one work. */
export const libraryEntryResponseSchema = z
  .strictObject({
    entry: libraryEntry
      .nullable()
      .describe('`null` tant que l’œuvre n’est pas dans la liste de l’utilisateur.'),
  })
  .describe('Suivi d’une œuvre par l’utilisateur connecté.') satisfies z.ZodType<{
  entry: LibraryEntry | null;
}>;

/** Which of several works are in the signed-in user's list. */
export const listedWorksResponseSchema = z
  .strictObject({
    workIds: z
      .array(z.number().int())
      .describe(
        'Identifiants, parmi ceux demandés, des œuvres de ma liste (hors œuvres archivées).',
      ),
  })
  .describe('Œuvres déjà dans la liste de l’utilisateur.') satisfies z.ZodType<{
  workIds: number[];
}>;

/** A page of the reading list with its counts. */
export const libraryPageSchema = z
  .strictObject({
    items: z.array(
      z.strictObject({
        work: workSummary.extend({
          chapters: z.number().int().nullable().describe('Chapitres publiés, `null` si inconnu.'),
          volumes: z.number().int().nullable().describe('Tomes publiés, `null` si inconnu.'),
        }),
        entry: libraryEntry,
      }),
    ),
    page: z.number().int(),
    pageSize: z.number().int(),
    total: z.number().int().describe('Œuvres correspondant à la recherche et au filtre de statut.'),
    statusCounts: z
      .record(z.enum(LIBRARY_STATUSES), z.number().int())
      .describe('Œuvres par statut, selon la recherche mais sans le filtre de statut.'),
    totals: z
      .strictObject({
        chaptersRead: z.number().int(),
        volumesRead: z.number().int(),
      })
      .describe('Sur toute la liste ; chapitres et tomes ne sont jamais additionnés.'),
  })
  .describe(
    'Une page de la liste de lecture de l’utilisateur connecté.',
  ) satisfies z.ZodType<LibraryPage>;

/** Number of works per reading status. */
const statusCounts = z.record(z.enum(LIBRARY_STATUSES), z.number().int());

/** A member's public profile. */
export const profileSchema = z
  .strictObject({
    handle: z.string().describe('Pseudo public, avec la casse choisie.'),
    visibility: z.enum(PROFILE_VISIBILITIES),
    isOwner: z.boolean().describe('Vrai si le lecteur connecté est ce membre.'),
    details: z
      .strictObject({
        memberSince: z.iso.datetime().describe('Date de création du compte.'),
        stats: z.strictObject({
          worksFollowed: z.number().int().describe('Œuvres de la liste, tous statuts confondus.'),
          ratingAverage: z
            .number()
            .nullable()
            .describe('Moyenne des notes données, sur une décimale ; `null` si aucune note.'),
          statusCounts,
          chaptersRead: z.number().int().describe('Chapitres lus, indépendants des tomes.'),
          volumesRead: z.number().int().describe('Tomes lus, indépendants des chapitres.'),
        }),
        recentUpdates: z
          .array(
            z.strictObject({
              work: workSummary,
              entry: libraryEntry,
              updatedAt: z.iso.datetime(),
            }),
          )
          .describe('Jusqu’à 3 entrées de la liste, la plus récemment modifiée d’abord.'),
        topRated: z
          .array(z.strictObject({ work: workSummary, rating: z.number().int() }))
          .describe('Jusqu’à 5 œuvres notées, meilleure note d’abord.'),
      })
      .nullable()
      .describe('`null` si le profil est privé et que le lecteur n’en est pas le propriétaire.'),
  })
  .describe('Profil public d’un membre. Jamais l’e-mail.') satisfies z.ZodType<Profile>;

/** The stored profile visibility. */
export const profileVisibilitySchema = z
  .strictObject({ visibility: z.enum(PROFILE_VISIBILITIES) })
  .describe('Visibilité enregistrée.');

/** Every stable error code, as a non-empty tuple for `z.enum`. */
const errorCodes = Object.keys(ERROR_CODES) as [
  keyof typeof ERROR_CODES,
  ...(keyof typeof ERROR_CODES)[],
];

/** The uniform error response. */
export const errorSchema = z
  .strictObject({
    code: z.enum(errorCodes).describe('Code stable : le front traduit à partir de lui.'),
    message: z.string().describe('Texte technique en anglais, non affiché.'),
    details: z
      .array(z.looseObject({ path: z.array(z.union([z.string(), z.number()])), code: z.string() }))
      .optional()
      .describe(
        'Erreurs de champ d’une validation : chemin, code Zod et paramètres, sans valeur saisie.',
      ),
  })
  .describe('Réponse d’erreur unique.') satisfies z.ZodType<
  Omit<ErrorBody, 'details'> & { details?: unknown }
>;
