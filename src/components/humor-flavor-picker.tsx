'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useState } from 'react'
import {
  ChevronDown,
  ChevronRight,
  FileText,
  FlaskConical,
  Heart,
  Image as ImageIcon,
  MessageSquareQuote,
  Pin,
  Search,
  Smile,
  Sparkles,
  X,
} from 'lucide-react'

import { saveFlavorFavorite } from '@/app/humor-flavor/[humorFlavorId]/actions'
import {
  FLAVOR_PURPOSES,
  PURPOSE_META_BY_ID,
  getFlavorPurpose,
  groupFlavorsByPurpose,
  isRecommendedFlavor,
  type FlavorLike,
  type FlavorPurposeId,
  type FlavorSortMode,
} from '@/utils/flavor-purposes'

export type HumorFlavor = FlavorLike

type HumorFlavorPickerProps = {
  flavors: HumorFlavor[]
  showHeading?: boolean
  // When provided, clicking a card selects it for the guided workflow
  // instead of navigating to the flavor page.
  selectedId?: number | null
  onSelect?: (flavor: HumorFlavor) => void
  // Optional controlled favorites state so parent views (e.g. Home shortcuts)
  // stay in sync immediately when hearts are toggled.
  favoriteIds?: ReadonlySet<number>
  onToggleFavorite?: (flavorId: number) => void
  favoritePendingId?: number | null
  // Optional controlled favorites-only filter so "My favorites" can open this
  // browser pre-filtered to favorites.
  onlyFavorites?: boolean
  onOnlyFavoritesChange?: (next: boolean) => void
}

type PurposeFilter = 'all' | FlavorPurposeId

const SORT_OPTIONS: { key: FlavorSortMode; label: string }[] = [
  { key: 'recommended', label: 'Recommended first' },
  { key: 'favorites', label: 'Favorites first' },
  { key: 'alpha', label: 'A–Z' },
]

// Search/sort/purpose choices survive navigation and refresh.
const PICKER_STATE_KEY = 'flavor-picker-state-v2'

const isSortMode = (v: unknown): v is FlavorSortMode =>
  SORT_OPTIONS.some((o) => o.key === v)

const isPurposeFilter = (v: unknown): v is PurposeFilter =>
  v === 'all' || FLAVOR_PURPOSES.some((p) => p.id === v)

const PURPOSE_BADGE_TONE: Record<FlavorPurposeId, string> = {
  'image-reactions':
    'bg-amber-500/12 text-amber-800 dark:bg-amber-400/15 dark:text-amber-300',
  'image-captions':
    'bg-emerald-500/12 text-emerald-800 dark:bg-emerald-400/15 dark:text-emerald-300',
  'text-to-image':
    'bg-sky-500/12 text-sky-800 dark:bg-sky-400/15 dark:text-sky-300',
  'moment-jokes':
    'bg-violet-500/12 text-violet-800 dark:bg-violet-400/15 dark:text-violet-300',
  experiments:
    'bg-[rgb(var(--ink)/0.08)] text-[rgb(var(--muted))] dark:bg-[rgb(var(--gloss)/0.3)]',
}

function PurposeIcon({
  purposeId,
  className = 'h-4 w-4',
}: {
  purposeId: FlavorPurposeId
  className?: string
}) {
  switch (purposeId) {
    case 'image-reactions':
      return <Smile className={className} aria-hidden="true" />
    case 'image-captions':
      return <ImageIcon className={className} aria-hidden="true" />
    case 'text-to-image':
      return <FileText className={className} aria-hidden="true" />
    case 'moment-jokes':
      return <MessageSquareQuote className={className} aria-hidden="true" />
    case 'experiments':
      return <FlaskConical className={className} aria-hidden="true" />
  }
}

export default function HumorFlavorPicker({
  flavors,
  selectedId,
  onSelect,
  showHeading = true,
  favoriteIds: controlledFavoriteIds,
  onToggleFavorite: controlledToggleFavorite,
  favoritePendingId: controlledPendingId,
  onlyFavorites: controlledOnlyFavorites,
  onOnlyFavoritesChange,
}: HumorFlavorPickerProps) {
  const router = useRouter()
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<FlavorSortMode>('recommended')
  const [purposeFilter, setPurposeFilter] = useState<PurposeFilter>('all')
  const [internalOnlyFavorites, setInternalOnlyFavorites] = useState(false)
  const [showExperiments, setShowExperiments] = useState(false)

  const onlyFavorites = controlledOnlyFavorites ?? internalOnlyFavorites
  const setOnlyFavorites = (next: boolean) => {
    if (onOnlyFavoritesChange) {
      onOnlyFavoritesChange(next)
    } else {
      setInternalOnlyFavorites(next)
    }
  }

  // Restore persisted search/sort/purpose choices after mount.
  const [pickerStateLoaded, setPickerStateLoaded] = useState(false)
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(PICKER_STATE_KEY)
      if (raw) {
        const saved = JSON.parse(raw) as {
          query?: unknown
          sort?: unknown
          purposeFilter?: unknown
          onlyFavorites?: unknown
        }
        if (typeof saved.query === 'string') setQuery(saved.query)
        if (isSortMode(saved.sort)) setSort(saved.sort)
        if (isPurposeFilter(saved.purposeFilter)) {
          setPurposeFilter(saved.purposeFilter)
        }
        if (
          controlledOnlyFavorites === undefined &&
          typeof saved.onlyFavorites === 'boolean'
        ) {
          setInternalOnlyFavorites(saved.onlyFavorites)
        }
      }
    } catch {
      // Corrupt/unavailable storage: fall back to defaults.
    }
    setPickerStateLoaded(true)
  }, [controlledOnlyFavorites])

  useEffect(() => {
    if (!pickerStateLoaded) return
    try {
      window.localStorage.setItem(
        PICKER_STATE_KEY,
        JSON.stringify({ query, sort, purposeFilter, onlyFavorites })
      )
    } catch {
      // Best-effort only.
    }
  }, [pickerStateLoaded, query, sort, purposeFilter, onlyFavorites])

  // Internal favorites fallback when not controlled by parent.
  const [internalFavoriteIds, setInternalFavoriteIds] = useState<Set<number>>(
    () => new Set(flavors.filter((f) => f.is_favorite).map((f) => f.id))
  )
  const [internalPendingId, setInternalPendingId] = useState<number | null>(null)

  const favoriteIds = controlledFavoriteIds ?? internalFavoriteIds
  const favoritePendingId = controlledPendingId ?? internalPendingId

  const toggleFavorite = async (flavorId: number) => {
    if (controlledToggleFavorite) {
      controlledToggleFavorite(flavorId)
      return
    }
    const next = !internalFavoriteIds.has(flavorId)
    setInternalFavoriteIds((prev) => {
      const copy = new Set(prev)
      if (next) copy.add(flavorId)
      else copy.delete(flavorId)
      return copy
    })
    setInternalPendingId(flavorId)
    const res = await saveFlavorFavorite({ flavorId, isFavorite: next })
    setInternalPendingId(null)
    if (!res.ok) {
      setInternalFavoriteIds((prev) => {
        const copy = new Set(prev)
        if (next) copy.delete(flavorId)
        else copy.add(flavorId)
        return copy
      })
    }
  }

  const normalizedQuery = query.trim().toLowerCase()

  // Apply search + favorites first so purpose pill counts reflect current search/favorites.
  const baseMatchingFlavors = useMemo(() => {
    let matching = normalizedQuery
      ? flavors.filter((flavor) => {
          const slug = flavor.slug.toLowerCase()
          const description = flavor.description?.toLowerCase() ?? ''
          const purposeMeta = PURPOSE_META_BY_ID[getFlavorPurpose(flavor)]
          const purposeText =
            `${purposeMeta.label} ${purposeMeta.shortLabel}`.toLowerCase()
          const themesText = (flavor.themes ?? []).join(' ').toLowerCase()
          return (
            slug.includes(normalizedQuery) ||
            description.includes(normalizedQuery) ||
            purposeText.includes(normalizedQuery) ||
            themesText.includes(normalizedQuery)
          )
        })
      : [...flavors]

    if (onlyFavorites) {
      matching = matching.filter((flavor) => favoriteIds.has(flavor.id))
    }

    return matching
  }, [flavors, normalizedQuery, onlyFavorites, favoriteIds])

  const allPurposeGroups = useMemo(
    () =>
      groupFlavorsByPurpose(baseMatchingFlavors, {
        sortMode: sort,
        favoriteIds,
      }),
    [baseMatchingFlavors, sort, favoriteIds]
  )

  const visibleGroups = useMemo(
    () =>
      purposeFilter === 'all'
        ? allPurposeGroups
        : allPurposeGroups.filter((g) => g.purpose.id === purposeFilter),
    [allPurposeGroups, purposeFilter]
  )

  const visibleCount = useMemo(
    () => visibleGroups.reduce((sum, g) => sum + g.flavors.length, 0),
    [visibleGroups]
  )

  const handleSelect = (flavor: HumorFlavor) => {
    if (onSelect) {
      onSelect(flavor)
      return
    }
    router.push(`/humor-flavor/${flavor.id}`)
  }

  return (
    <div className="space-y-4">
      {showHeading ? (
        <h2 className="text-2xl font-semibold">Explore flavors by purpose</h2>
      ) : null}

      {flavors.length ? (
        <>
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative min-w-[220px] flex-1">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[rgb(var(--muted))]"
                aria-hidden="true"
              />
              <input
                id="humor-flavor-search"
                aria-label="Search humor flavors"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search by name, description, or purpose"
                className="w-full rounded-lg border border-[rgb(var(--ink)/0.18)] bg-white py-2 pl-9 pr-8 text-sm text-[rgb(var(--ink))] placeholder:text-[rgb(var(--muted))] focus:border-[rgb(var(--primary)/0.7)] focus:outline-none focus:ring-1 focus:ring-[rgb(var(--primary)/0.35)] dark:border-[rgb(var(--gloss)/0.25)] dark:bg-[rgb(var(--panel)/0.4)] dark:text-[rgb(var(--ink)/0.95)] dark:placeholder:text-[rgb(var(--ink)/0.55)]"
              />
              {query ? (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[rgb(var(--muted))] hover:text-[rgb(var(--ink))]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              ) : null}
            </div>

            <select
              id="humor-flavor-sort"
              aria-label="Order within each purpose"
              value={sort}
              onChange={(event) => setSort(event.target.value as FlavorSortMode)}
              className="rounded-lg border border-[rgb(var(--ink)/0.18)] bg-white px-3 py-2 text-sm text-[rgb(var(--ink))] focus:border-[rgb(var(--primary)/0.7)] focus:outline-none dark:border-[rgb(var(--gloss)/0.25)] dark:bg-[rgb(var(--panel)/0.4)] dark:text-[rgb(var(--ink)/0.95)]"
            >
              {SORT_OPTIONS.map((o) => (
                <option key={o.key} value={o.key}>
                  {o.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setOnlyFavorites(!onlyFavorites)}
              aria-pressed={onlyFavorites}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-medium transition ${
                onlyFavorites
                  ? 'border-[rgb(var(--primary))] bg-[rgb(var(--primary)/0.14)] text-[rgb(var(--accent-strong))]'
                  : 'border-[rgb(var(--ink)/0.18)] bg-white text-[rgb(var(--muted))] hover:text-[rgb(var(--ink))] dark:border-[rgb(var(--gloss)/0.25)] dark:bg-[rgb(var(--panel)/0.4)]'
              }`}
            >
              <Heart
                className={`h-3.5 w-3.5 ${onlyFavorites ? 'fill-current' : ''}`}
                aria-hidden="true"
              />
              Favorites
              {favoriteIds.size > 0 ? (
                <span className="rounded-full bg-[rgb(var(--ink)/0.08)] px-1.5 py-0.5 text-xs leading-none">
                  {favoriteIds.size}
                </span>
              ) : null}
            </button>

            <span className="text-xs font-medium text-[rgb(var(--muted))]">
              {visibleCount} of {flavors.length}
            </span>
          </div>

          {/* Purpose filter pills */}
          <div
            role="group"
            aria-label="Filter flavors by purpose"
            className="flex flex-wrap items-center gap-2"
          >
            <button
              type="button"
              onClick={() => setPurposeFilter('all')}
              aria-pressed={purposeFilter === 'all'}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition ${
                purposeFilter === 'all'
                  ? 'border-[rgb(var(--primary))] bg-[rgb(var(--primary))] text-[rgb(var(--on-primary))]'
                  : 'border-[rgb(var(--ink)/0.15)] bg-white text-[rgb(var(--ink)/0.8)] hover:border-[rgb(var(--primary)/0.5)] dark:border-[rgb(var(--gloss)/0.25)] dark:bg-[rgb(var(--panel)/0.35)]'
              }`}
            >
              All purposes
              <span className="opacity-80">{baseMatchingFlavors.length}</span>
            </button>

            {allPurposeGroups.map(({ purpose, flavors: items }) => {
              const active = purposeFilter === purpose.id
              return (
                <button
                  key={purpose.id}
                  type="button"
                  onClick={() => setPurposeFilter(purpose.id)}
                  aria-pressed={active}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition ${
                    active
                      ? 'border-[rgb(var(--primary))] bg-[rgb(var(--primary))] text-[rgb(var(--on-primary))]'
                      : 'border-[rgb(var(--ink)/0.15)] bg-white text-[rgb(var(--ink)/0.8)] hover:border-[rgb(var(--primary)/0.5)] dark:border-[rgb(var(--gloss)/0.25)] dark:bg-[rgb(var(--panel)/0.35)]'
                  }`}
                >
                  <PurposeIcon purposeId={purpose.id} className="h-3.5 w-3.5" />
                  {purpose.shortLabel}
                  <span className="opacity-75">{items.length}</span>
                </button>
              )
            })}
          </div>

          {visibleGroups.length ? (
            <div className="space-y-6 pt-1">
              {visibleGroups.map(({ purpose, flavors: items }) => {
                const isCollapsible =
                  Boolean(purpose.collapsedByDefault) &&
                  purposeFilter === 'all' &&
                  !normalizedQuery &&
                  !onlyFavorites
                const isExpanded = !isCollapsible || showExperiments

                return (
                  <section
                    key={purpose.id}
                    aria-label={purpose.label}
                    className="space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[rgb(var(--ink)/0.1)] pb-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span
                            className={`inline-flex h-6 w-6 items-center justify-center rounded-md ${PURPOSE_BADGE_TONE[purpose.id]}`}
                          >
                            <PurposeIcon purposeId={purpose.id} className="h-3.5 w-3.5" />
                          </span>
                          <h3 className="text-base font-semibold text-[rgb(var(--ink))]">
                            {purpose.label}
                          </h3>
                          <span className="rounded-full bg-[rgb(var(--ink)/0.07)] px-2 py-0.5 text-xs font-medium text-[rgb(var(--muted))]">
                            {items.length}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-[rgb(var(--muted))]">
                          {purpose.description}
                        </p>
                      </div>

                      {isCollapsible ? (
                        <button
                          type="button"
                          onClick={() => setShowExperiments((v) => !v)}
                          aria-expanded={isExpanded}
                          className="inline-flex items-center gap-1 rounded-lg border border-[rgb(var(--ink)/0.15)] bg-white px-3 py-1.5 text-xs font-semibold text-[rgb(var(--ink)/0.8)] transition hover:border-[rgb(var(--primary)/0.5)] dark:border-[rgb(var(--gloss)/0.25)] dark:bg-[rgb(var(--panel)/0.4)]"
                        >
                          {isExpanded ? (
                            <>
                              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                              Hide
                            </>
                          ) : (
                            <>
                              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                              Show {items.length}
                            </>
                          )}
                        </button>
                      ) : null}
                    </div>

                    {isExpanded ? (
                      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        {items.map((flavor) => {
                          const isSelected = flavor.id === selectedId
                          const isFavorite = favoriteIds.has(flavor.id)
                          const recommended = isRecommendedFlavor(flavor)
                          const cardClasses = isSelected
                            ? 'border-[rgb(var(--accent-strong))] ring-1 ring-[rgb(var(--accent-strong))] bg-white text-[rgb(var(--ink))] shadow-sm dark:bg-[rgb(var(--panel)/0.3)] dark:text-[rgb(var(--ink)/0.95)]'
                            : 'border-[rgb(var(--ink)/0.13)] bg-white text-[rgb(var(--ink))] hover:border-[rgb(var(--primary)/0.65)] hover:shadow-sm dark:border-[rgb(var(--gloss)/0.22)] dark:bg-[rgb(var(--panel)/0.22)] dark:text-[rgb(var(--ink)/0.95)]'

                          return (
                            <div key={flavor.id} className="relative h-full">
                              <button
                                type="button"
                                onClick={() => handleSelect(flavor)}
                                aria-pressed={onSelect ? isSelected : undefined}
                                className={`group flex h-full w-full flex-col justify-between gap-2.5 rounded-xl border p-3.5 text-left transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--accent-strong))] ${cardClasses}`}
                              >
                                <div className="space-y-1 pr-7">
                                  <span className="block break-words text-sm font-semibold leading-snug text-[rgb(var(--ink))]">
                                    {flavor.slug}
                                  </span>
                                  {flavor.description?.trim() ? (
                                    <p className="line-clamp-2 text-xs leading-relaxed text-[rgb(var(--muted))]">
                                      {flavor.description.trim()}
                                    </p>
                                  ) : null}
                                </div>

                                <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                                  <span
                                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-medium ${PURPOSE_BADGE_TONE[purpose.id]}`}
                                  >
                                    {purpose.shortLabel}
                                  </span>
                                  {flavor.is_pinned ? (
                                    <span className="inline-flex items-center gap-1 rounded-full bg-[rgb(var(--primary)/0.14)] px-2 py-0.5 font-medium text-[rgb(var(--primary-deep))] dark:text-[rgb(var(--primary-bright))]">
                                      <Pin className="h-3 w-3" aria-hidden="true" />
                                      Pinned
                                    </span>
                                  ) : recommended ? (
                                    <span className="inline-flex items-center gap-1 rounded-full bg-[rgb(var(--primary)/0.14)] px-2 py-0.5 font-medium text-[rgb(var(--primary-deep))] dark:text-[rgb(var(--primary-bright))]">
                                      <Sparkles className="h-3 w-3" aria-hidden="true" />
                                      Reliable
                                    </span>
                                  ) : null}
                                  {(flavor.themes ?? []).slice(0, 2).map((theme) => (
                                    <span
                                      key={theme}
                                      className="rounded-full border border-[rgb(var(--ink)/0.12)] px-2 py-0.5 text-[rgb(var(--muted))]"
                                    >
                                      {theme}
                                    </span>
                                  ))}
                                </div>
                              </button>

                              <button
                                type="button"
                                onClick={() => toggleFavorite(flavor.id)}
                                disabled={favoritePendingId === flavor.id}
                                aria-pressed={isFavorite}
                                aria-label={
                                  isFavorite
                                    ? `Remove ${flavor.slug} from favorites`
                                    : `Add ${flavor.slug} to favorites`
                                }
                                title={isFavorite ? 'Remove from favorites' : 'Save to favorites'}
                                className={`absolute right-2 top-2 rounded-md p-1 transition disabled:opacity-50 ${
                                  isFavorite
                                    ? 'text-[rgb(var(--accent-strong))]'
                                    : 'text-[rgb(var(--muted)/0.6)] hover:text-[rgb(var(--accent-strong))]'
                                }`}
                              >
                                <Heart
                                  className={`h-4 w-4 ${isFavorite ? 'fill-current' : ''}`}
                                  aria-hidden="true"
                                />
                              </button>
                            </div>
                          )
                        })}
                      </div>
                    ) : null}
                  </section>
                )
              })}
            </div>
          ) : onlyFavorites && !normalizedQuery ? (
            <div className="rounded-2xl border border-dashed border-[rgb(var(--ink)/0.2)] bg-[rgb(var(--panel)/0.5)] p-8 text-center">
              <Heart
                className="mx-auto h-6 w-6 text-[rgb(var(--muted))]"
                aria-hidden="true"
              />
              <p className="mt-3 text-sm font-semibold text-[rgb(var(--ink))]">
                No favorite flavors saved yet
              </p>
              <p className="mt-1 text-xs text-[rgb(var(--muted))]">
                Click the heart on any flavor to keep your go-to pipelines here.
              </p>
              <button
                type="button"
                onClick={() => {
                  setOnlyFavorites(false)
                  setPurposeFilter('all')
                }}
                className="mt-4 rounded-lg bg-[rgb(var(--primary))] px-4 py-2 text-xs font-semibold text-[rgb(var(--on-primary))] transition hover:bg-[rgb(var(--primary-deep))]"
              >
                Browse all {flavors.length} flavors
              </button>
            </div>
          ) : (
            <div className="rounded-xl border border-[rgb(var(--ink)/0.12)] p-6 text-center">
              <p className="text-sm text-[rgb(var(--muted))]">
                No flavors match those filters yet.
              </p>
              <button
                type="button"
                onClick={() => {
                  setQuery('')
                  setPurposeFilter('all')
                  setOnlyFavorites(false)
                }}
                className="mt-3 text-xs font-semibold text-[rgb(var(--accent-strong))] underline underline-offset-4"
              >
                Reset filters
              </button>
            </div>
          )}
        </>
      ) : (
        <p className="text-sm text-[rgb(var(--muted))]">
          No humor flavors are available yet.
        </p>
      )}
    </div>
  )
}
