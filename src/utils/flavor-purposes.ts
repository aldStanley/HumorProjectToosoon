export type FlavorDirection = 'image-first' | 'text-first'

export type FlavorPurposeId =
  | 'image-reactions'
  | 'image-captions'
  | 'text-to-image'
  | 'moment-jokes'
  | 'experiments'

export type FlavorPurposeMeta = {
  id: FlavorPurposeId
  label: string
  shortLabel: string
  description: string
  collapsedByDefault?: boolean
}

export type FlavorLike = {
  id: number
  slug: string
  description: string | null
  created_datetime_utc?: string | null
  modified_datetime_utc?: string | null
  is_pinned?: boolean | null
  is_favorite?: boolean
  direction?: FlavorDirection
  is_moment_only?: boolean
  themes?: string[]
}

// Curated reliable flavors also featured on /daily-jokes.
export const CURATED_RELIABLE_FLAVOR_IDS: readonly number[] = [
  1517,
  1528,
  1545,
  1540,
  1541,
]

const CURATED_RELIABLE_SET = new Set<number>(CURATED_RELIABLE_FLAVOR_IDS)

export const FLAVOR_PURPOSES: readonly FlavorPurposeMeta[] = [
  {
    id: 'image-reactions',
    label: 'Reaction & Scene Captions',
    shortLabel: 'Reaction & Scene',
    description:
      'Read expressions, speakers, or multi-person scenes in an image to write in-character captions.',
  },
  {
    id: 'image-captions',
    label: 'Image → Caption',
    shortLabel: 'Image → Caption',
    description: 'Start with an image and generate captions or meme text directly.',
  },
  {
    id: 'text-to-image',
    label: 'Context → Image',
    shortLabel: 'Context → Image',
    description:
      'Start with a situation or moment and find matching images and captions.',
  },
  {
    id: 'moment-jokes',
    label: 'Moment → POV & Persona Jokes',
    shortLabel: 'Moment → Jokes',
    description:
      'Start with a campus moment — no image needed — and write jokes from POVs, personas, or premises.',
  },
  {
    id: 'experiments',
    label: 'Experiments & Variants',
    shortLabel: 'Experiments',
    description: 'Drafts, ablations, tests, and iterative prompt experiments.',
    collapsedByDefault: true,
  },
]

export const PURPOSE_META_BY_ID: Record<FlavorPurposeId, FlavorPurposeMeta> =
  Object.fromEntries(FLAVOR_PURPOSES.map((p) => [p.id, p])) as Record<
    FlavorPurposeId,
    FlavorPurposeMeta
  >

const MOMENT_PATTERN =
  /(?:^|[\s_-])(pov[\s_-]?jokes?|persona[\s_-]?funnel|reaction[\s_-]?jokes?|premise[\s_-]?(?:chain|funnel)|moment[\s_-]?only|sidechat)(?:$|[\s_-]|\d)/i

const REACTION_SCENE_PATTERN =
  /(?:^|[\s_-])(reaction|reactions|scene|scenes|speaker|multi[\s_-]?person|multi[\s_-]?party|sad[\s_-]?girl|cast|casting|character|dialogue|roast|persona|voice|emotion|emotional|face|expression|pov)(?:$|[\s_-]|\d)/i

const REVERSE_PATTERN =
  /(?:^|[\s_-])(reverse|text[\s_-]?first|context[\s_-]?to[\s_-]?image)(?:$|[\s_-]|\d)/i

const EXPERIMENT_PATTERN =
  /(?:^|[\s_-])(test|testing|tmp|temp|wip|draft|scratch|sandbox|debug|copy|backup|ablation|deprecated|archive|archived|old|exp|experiment|experimental|trial|throwaway|unused)(?:$|[\s_-]|\d)/i

export function isCuratedReliableFlavor(flavor: Pick<FlavorLike, 'id'>): boolean {
  return CURATED_RELIABLE_SET.has(flavor.id)
}

export function isRecommendedFlavor(
  flavor: Pick<FlavorLike, 'id' | 'is_pinned'>
): boolean {
  return Boolean(flavor.is_pinned) || isCuratedReliableFlavor(flavor)
}

export function getFlavorPurpose(flavor: FlavorLike): FlavorPurposeId {
  const slug = flavor.slug ?? ''
  const description = flavor.description ?? ''
  const combined = `${slug} ${description}`
  const recommended = isRecommendedFlavor(flavor)

  if (!recommended && EXPERIMENT_PATTERN.test(slug)) {
    return 'experiments'
  }

  if (flavor.direction === 'text-first' || REVERSE_PATTERN.test(slug)) {
    return 'text-to-image'
  }

  if (flavor.is_moment_only || MOMENT_PATTERN.test(combined)) {
    return 'moment-jokes'
  }

  if (REACTION_SCENE_PATTERN.test(combined)) {
    return 'image-reactions'
  }

  if (!recommended && EXPERIMENT_PATTERN.test(description)) {
    return 'experiments'
  }

  return 'image-captions'
}

export type FlavorSortMode = 'recommended' | 'favorites' | 'alpha'

function compareFlavorsByMode<T extends FlavorLike>(
  a: T,
  b: T,
  mode: FlavorSortMode,
  favoriteIds?: ReadonlySet<number>
): number {
  const aFav = favoriteIds ? favoriteIds.has(a.id) : Boolean(a.is_favorite)
  const bFav = favoriteIds ? favoriteIds.has(b.id) : Boolean(b.is_favorite)

  if (mode === 'alpha') {
    return a.slug.localeCompare(b.slug)
  }

  if (mode === 'favorites') {
    if (aFav !== bFav) return Number(bFav) - Number(aFav)
  }

  const aPinned = Boolean(a.is_pinned)
  const bPinned = Boolean(b.is_pinned)
  if (aPinned !== bPinned) return Number(bPinned) - Number(aPinned)

  const aCurated = CURATED_RELIABLE_FLAVOR_IDS.indexOf(a.id)
  const bCurated = CURATED_RELIABLE_FLAVOR_IDS.indexOf(b.id)
  if ((aCurated !== -1) !== (bCurated !== -1)) {
    return aCurated !== -1 ? -1 : 1
  }
  if (aCurated !== -1 && bCurated !== -1 && aCurated !== bCurated) {
    return aCurated - bCurated
  }

  if (mode === 'recommended' && aFav !== bFav) {
    return Number(bFav) - Number(aFav)
  }

  const aHasDesc = Boolean(a.description?.trim())
  const bHasDesc = Boolean(b.description?.trim())
  if (aHasDesc !== bHasDesc) return Number(bHasDesc) - Number(aHasDesc)

  return a.slug.localeCompare(b.slug)
}

export type PurposeGroup<T extends FlavorLike = FlavorLike> = {
  purpose: FlavorPurposeMeta
  flavors: T[]
}

export function groupFlavorsByPurpose<T extends FlavorLike>(
  flavors: readonly T[],
  options: {
    sortMode?: FlavorSortMode
    favoriteIds?: ReadonlySet<number>
  } = {}
): PurposeGroup<T>[] {
  const { sortMode = 'recommended', favoriteIds } = options
  const buckets = new Map<FlavorPurposeId, T[]>()
  for (const purpose of FLAVOR_PURPOSES) {
    buckets.set(purpose.id, [])
  }

  for (const flavor of flavors) {
    const purposeId = getFlavorPurpose(flavor)
    buckets.get(purposeId)?.push(flavor)
  }

  const groups: PurposeGroup<T>[] = []
  for (const purpose of FLAVOR_PURPOSES) {
    const items = buckets.get(purpose.id) ?? []
    if (!items.length) continue
    items.sort((a, b) => compareFlavorsByMode(a, b, sortMode, favoriteIds))
    groups.push({ purpose, flavors: items })
  }

  return groups
}

export function getReliableFlavorPool<T extends FlavorLike>(
  flavors: readonly T[],
  favoriteIds?: ReadonlySet<number>
): T[] {
  if (!flavors.length) return []

  const curatedAndPinned = flavors.filter((f) => isRecommendedFlavor(f))
  if (curatedAndPinned.length) {
    return [...curatedAndPinned].sort((a, b) => {
      // Prefer image-first reliable flavors first for a quick "make me a joke" path.
      const aImageFirst = a.direction !== 'text-first' && !a.is_moment_only
      const bImageFirst = b.direction !== 'text-first' && !b.is_moment_only
      if (aImageFirst !== bImageFirst) return Number(bImageFirst) - Number(aImageFirst)
      return compareFlavorsByMode(a, b, 'recommended', favoriteIds)
    })
  }

  const nonExperimental = flavors.filter(
    (f) => getFlavorPurpose(f) !== 'experiments'
  )
  const candidates = nonExperimental.length ? nonExperimental : [...flavors]

  const favorited = candidates.filter((f) =>
    favoriteIds ? favoriteIds.has(f.id) : Boolean(f.is_favorite)
  )
  if (favorited.length) {
    return [...favorited].sort((a, b) =>
      compareFlavorsByMode(a, b, 'recommended', favoriteIds)
    )
  }

  return [...candidates].sort((a, b) =>
    compareFlavorsByMode(a, b, 'recommended', favoriteIds)
  )
}

export function pickReliableFlavor<T extends FlavorLike>(
  flavors: readonly T[],
  options: {
    excludeId?: number | null
    favoriteIds?: ReadonlySet<number>
  } = {}
): T | null {
  const pool = getReliableFlavorPool(flavors, options.favoriteIds)
  if (!pool.length) return null
  if (options.excludeId == null || pool.length === 1) {
    return pool[0]
  }
  const currentIdx = pool.findIndex((f) => f.id === options.excludeId)
  if (currentIdx === -1) return pool[0]
  return pool[(currentIdx + 1) % pool.length]
}

// Classic 3-step image -> humor angle -> caption pipelines (used by the beginner shortcut).
export const DEFAULT_CAPTION_FLAVOR_SLUGS: readonly string[] = [
  'gen-z-dark-roast',
  'flavor-simple-match',
  'shakespeare-roasts',
  'sports-commentator',
  'therapist-reads-you',
  'nature-documentary',
]

// The beginner shortcut starts with a predictable 3-step image-to-caption flavor
// (recognize image -> find humor angle -> generate captions).
export function pickDefaultFlavor<T extends FlavorLike>(
  flavors: readonly T[],
  options: { favoriteIds?: ReadonlySet<number> } = {}
): T | null {
  for (const slug of DEFAULT_CAPTION_FLAVOR_SLUGS) {
    const match = flavors.find((flavor) => flavor.slug === slug)
    if (match) return match
  }
  return pickReliableFlavor(flavors, options)
}

export function pickRandomFlavor<T extends FlavorLike>(
  flavors: readonly T[],
  options: {
    excludeId?: number | null
    random?: () => number
  } = {}
): T | null {
  if (!flavors.length) return null
  const nonExperimental = flavors.filter(
    (f) => getFlavorPurpose(f) !== 'experiments'
  )
  const basePool = nonExperimental.length ? nonExperimental : flavors
  const pool =
    options.excludeId != null && basePool.length > 1
      ? basePool.filter((f) => f.id !== options.excludeId)
      : basePool
  const rand = options.random ?? Math.random
  const index = Math.min(pool.length - 1, Math.max(0, Math.floor(rand() * pool.length)))
  return pool[index] ?? null
}
