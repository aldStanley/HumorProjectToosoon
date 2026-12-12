'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import {
  ArrowLeft,
  ArrowRight,
  FlaskConical,
  Heart,
  History,
  Shuffle,
  Sparkles,
} from 'lucide-react'

import { saveFlavorFavorite } from '@/app/humor-flavor/[humorFlavorId]/actions'
import {
  PURPOSE_META_BY_ID,
  getFlavorPurpose,
  getReliableFlavorPool,
  pickDefaultFlavor,
  pickRandomFlavor,
  pickReliableFlavor,
} from '@/utils/flavor-purposes'
import { getAvailableWorkflows, type ToolWorkflow } from '@/utils/tool-workflows'

import HumorFlavorPicker, { type HumorFlavor } from './humor-flavor-picker'
import ToolDirectory from './tool-directory'

type View = 'home' | 'explore' | 'workflow' | 'tools'
type SelectionSource = 'quick' | 'last-used' | 'surprise' | 'picked'

const LAST_USED_FLAVOR_KEY = 'last-used-humor-flavor-id'

const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-lg border border-[rgb(var(--ink)/0.16)] bg-white px-3.5 py-2 text-sm font-semibold text-[rgb(var(--ink))] transition hover:border-[rgb(var(--primary)/0.6)] hover:bg-[rgb(var(--primary)/0.06)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--accent-strong))] dark:border-[rgb(var(--gloss)/0.25)] dark:bg-[rgb(var(--panel)/0.4)]'

const SHORTCUT_CARD_CLASS =
  'group flex flex-col items-start rounded-2xl border border-[rgb(var(--ink)/0.12)] bg-white p-5 text-left transition hover:border-[rgb(var(--primary)/0.65)] hover:shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--accent-strong))] disabled:cursor-not-allowed disabled:opacity-55 disabled:hover:border-[rgb(var(--ink)/0.12)] disabled:hover:shadow-none dark:border-[rgb(var(--gloss)/0.25)] dark:bg-[rgb(var(--panel)/0.4)] dark:hover:border-[rgb(var(--primary)/0.65)]'

const SELECTION_SOURCE_LABEL: Record<SelectionSource, string> = {
  quick: 'Chosen for you · Reliable flavor',
  'last-used': 'Last used flavor',
  surprise: 'Surprise pick',
  picked: 'Selected flavor',
}

type FlavorWorkbenchProps = {
  flavors: HumorFlavor[]
  initialLastUsedFlavorId?: number | null
}

export default function FlavorWorkbench({
  flavors,
  initialLastUsedFlavorId = null,
}: FlavorWorkbenchProps) {
  const [view, setView] = useState<View>('home')
  const [selected, setSelected] = useState<HumorFlavor | null>(null)
  const [selectionSource, setSelectionSource] =
    useState<SelectionSource>('picked')
  const [workflow, setWorkflow] = useState<ToolWorkflow | null>(null)
  const [onlyFavorites, setOnlyFavorites] = useState(false)

  // Live favorites set shared between the Home "My favorites" card and the picker.
  const [favoriteIds, setFavoriteIds] = useState<Set<number>>(
    () => new Set(flavors.filter((f) => f.is_favorite).map((f) => f.id))
  )
  const [favoritePendingId, setFavoritePendingId] = useState<number | null>(null)

  const flavorsById = useMemo(
    () => new Map(flavors.map((f) => [f.id, f])),
    [flavors]
  )

  const [lastUsedId, setLastUsedId] = useState<number | null>(() =>
    initialLastUsedFlavorId != null && flavorsById.has(initialLastUsedFlavorId)
      ? initialLastUsedFlavorId
      : null
  )

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(LAST_USED_FLAVOR_KEY)
      if (!raw) return
      const parsed = Number.parseInt(raw, 10)
      if (Number.isFinite(parsed) && flavorsById.has(parsed)) {
        setLastUsedId(parsed)
      }
    } catch {
      // Ignore storage errors.
    }
  }, [flavorsById])

  const rememberLastUsed = (flavorId: number) => {
    setLastUsedId(flavorId)
    try {
      window.localStorage.setItem(LAST_USED_FLAVOR_KEY, String(flavorId))
    } catch {
      // Best-effort only.
    }
  }

  const toggleFavorite = async (flavorId: number) => {
    const next = !favoriteIds.has(flavorId)
    setFavoriteIds((prev) => {
      const copy = new Set(prev)
      if (next) copy.add(flavorId)
      else copy.delete(flavorId)
      return copy
    })
    setFavoritePendingId(flavorId)
    const res = await saveFlavorFavorite({ flavorId, isFavorite: next })
    setFavoritePendingId(null)
    if (!res.ok) {
      setFavoriteIds((prev) => {
        const copy = new Set(prev)
        if (next) copy.delete(flavorId)
        else copy.add(flavorId)
        return copy
      })
    }
  }

  const heading = useRef<HTMLHeadingElement>(null)
  const navigated = useRef(false)
  const viewHistory = useRef<View[]>([])

  useEffect(() => {
    if (!navigated.current) return
    heading.current?.focus({ preventScroll: true })
    heading.current?.scrollIntoView({ block: 'start' })
  }, [view])

  const goTo = (next: View) => {
    if (next === view) return
    viewHistory.current.push(view)
    navigated.current = true
    setView(next)
  }

  const goPrevious = () => {
    navigated.current = true
    setView(viewHistory.current.pop() ?? 'home')
  }

  const lastUsedFlavor =
    lastUsedId != null ? flavorsById.get(lastUsedId) ?? null : null
  const reliablePool = useMemo(
    () => getReliableFlavorPool(flavors, favoriteIds),
    [flavors, favoriteIds]
  )
  const defaultFlavor = useMemo(
    () => pickDefaultFlavor(flavors, { favoriteIds }),
    [flavors, favoriteIds]
  )

  const selectedPurpose = selected ? getFlavorPurpose(selected) : null
  const selectedPurposeMeta = selectedPurpose
    ? PURPOSE_META_BY_ID[selectedPurpose]
    : null

  const availableWorkflows = useMemo(() => {
    const list = getAvailableWorkflows(selected?.direction)
    if (selectedPurpose === 'moment-jokes') {
      return [...list].sort(
        (a, b) =>
          Number(b.id === 'moment-first') - Number(a.id === 'moment-first')
      )
    }
    return list
  }, [selected?.direction, selectedPurpose])

  const pipelineCountLabel = `${flavors.length} prompt ${
    flavors.length === 1 ? 'pipeline' : 'pipelines'
  }`

  const handleQuickMakeJoke = () => {
    const chosen = pickDefaultFlavor(flavors, { favoriteIds })
    if (!chosen) return
    setSelected(chosen)
    setSelectionSource('quick')
    setWorkflow(null)
    goTo('workflow')
  }

  const handleCycleReliable = () => {
    const chosen = pickReliableFlavor(flavors, {
      excludeId: selected?.id ?? null,
      favoriteIds,
    })
    if (!chosen) return
    setSelected(chosen)
    setSelectionSource('quick')
    setWorkflow(null)
  }

  const handleLastUsed = () => {
    if (!lastUsedFlavor) return
    setSelected(lastUsedFlavor)
    setSelectionSource('last-used')
    setWorkflow(null)
    goTo('workflow')
  }

  const handleSurpriseMe = () => {
    const chosen = pickRandomFlavor(flavors, { excludeId: selected?.id ?? null })
    if (!chosen) return
    setSelected(chosen)
    setSelectionSource('surprise')
    setWorkflow(null)
    goTo('workflow')
  }

  const handleOpenFavorites = () => {
    setOnlyFavorites(true)
    goTo('explore')
  }

  const handleExploreAll = () => {
    setOnlyFavorites(false)
    goTo('explore')
  }

  const handlePickFlavorFromBrowser = (flavor: HumorFlavor) => {
    setSelected(flavor)
    setSelectionSource('picked')
    setWorkflow(null)
    rememberLastUsed(flavor.id)
    goTo('workflow')
  }

  const handleSelectWorkflow = (entry: ToolWorkflow) => {
    if (selected) {
      rememberLastUsed(selected.id)
    }
    setWorkflow(entry)
    goTo('tools')
  }

  const handleCampusContextShortcut = () => {
    const campus = getAvailableWorkflows().find(
      (entry) => entry.id === 'campus-context'
    )
    if (!campus) return
    setSelected(null)
    setWorkflow(campus)
    goTo('tools')
  }

  return (
    <div className="space-y-4">
      {/* Simplified Home Landing View */}
      {view === 'home' ? (
        <div className="mx-auto max-w-4xl space-y-4">
          <section
            aria-labelledby="home-shortcut-heading"
            className="rounded-3xl border border-[rgb(var(--ink)/0.12)] bg-white p-7 shadow-sm dark:border-[rgb(var(--gloss)/0.25)] dark:bg-[rgb(var(--panel)/0.92)] lg:p-9"
          >
            <header>
              <h1
                id="home-shortcut-heading"
                ref={heading}
                tabIndex={-1}
                className="scroll-mt-6 text-2xl font-bold tracking-tight text-[rgb(var(--ink))] outline-none lg:text-3xl"
              >
                Let&apos;s make something funny.
              </h1>
              <p className="mt-1.5 text-sm text-[rgb(var(--muted))] lg:text-base">
                You don&apos;t need to understand {pipelineCountLabel} to make a
                joke.
              </p>
            </header>

            {/* Primary Shortcut Card */}
            <div className="mt-6 rounded-2xl border border-[rgb(var(--primary)/0.5)] bg-[rgb(var(--primary)/0.08)] p-5 dark:border-[rgb(var(--primary)/0.45)] dark:bg-[rgb(var(--primary)/0.13)] lg:p-6">
              <div className="flex items-center gap-2">
                <Sparkles
                  className="h-5 w-5 text-[rgb(var(--primary-deep))] dark:text-[rgb(var(--primary-bright))]"
                  aria-hidden="true"
                />
                <h2 className="text-base font-bold text-[rgb(var(--ink))] lg:text-lg">
                  Just make me a joke
                </h2>
              </div>
              <p className="mt-1.5 text-sm text-[rgb(var(--ink)/0.82)] lg:text-base">
                {defaultFlavor
                  ? `Start with an image, find the funny angle, and generate captions with ${defaultFlavor.slug}.`
                  : 'Let the system choose a reliable humor flavor for you.'}
              </p>
              <button
                type="button"
                disabled={!flavors.length}
                onClick={handleQuickMakeJoke}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[rgb(var(--primary))] px-5 py-3 text-base font-semibold text-[rgb(var(--on-primary))] shadow-sm transition hover:bg-[rgb(var(--primary-deep))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--accent-strong))] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <span>Let&apos;s go</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {/* 2x2 Secondary Shortcut Cards */}
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <button
                type="button"
                disabled={!lastUsedFlavor}
                onClick={handleLastUsed}
                className={SHORTCUT_CARD_CLASS}
              >
                <History
                  className="h-5 w-5 text-[rgb(var(--ink)/0.85)]"
                  aria-hidden="true"
                />
                <span className="mt-3.5 text-base font-bold text-[rgb(var(--ink))]">
                  Last used
                </span>
                <span className="mt-1 text-sm text-[rgb(var(--muted))]">
                  Continue with a familiar flavor.
                </span>
                {lastUsedFlavor ? (
                  <span className="mt-2.5 max-w-full truncate rounded-md bg-[rgb(var(--primary)/0.1)] px-2 py-0.5 text-xs font-medium text-[rgb(var(--primary-deep))] dark:text-[rgb(var(--primary-bright))]">
                    {lastUsedFlavor.slug}
                  </span>
                ) : (
                  <span className="mt-2.5 text-xs text-[rgb(var(--muted)/0.75)]">
                    Pick a flavor once to unlock
                  </span>
                )}
              </button>

              <button
                type="button"
                disabled={!flavors.length}
                onClick={handleSurpriseMe}
                className={SHORTCUT_CARD_CLASS}
              >
                <Shuffle
                  className="h-5 w-5 text-[rgb(var(--ink)/0.85)]"
                  aria-hidden="true"
                />
                <span className="mt-3.5 text-base font-bold text-[rgb(var(--ink))]">
                  Surprise me
                </span>
                <span className="mt-1 text-sm text-[rgb(var(--muted))]">
                  Try a random humor flavor.
                </span>
              </button>

              <button
                type="button"
                disabled={!flavors.length}
                onClick={handleOpenFavorites}
                className={SHORTCUT_CARD_CLASS}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <Heart
                    className="h-5 w-5 text-[rgb(var(--ink)/0.85)]"
                    aria-hidden="true"
                  />
                  {favoriteIds.size > 0 ? (
                    <span className="rounded-full bg-[rgb(var(--ink)/0.07)] px-2 py-0.5 text-xs font-semibold text-[rgb(var(--muted))]">
                      {favoriteIds.size} saved
                    </span>
                  ) : null}
                </div>
                <span className="mt-3.5 text-base font-bold text-[rgb(var(--ink))]">
                  My favorites
                </span>
                <span className="mt-1 text-sm text-[rgb(var(--muted))]">
                  Use something I already love.
                </span>
              </button>

              <button
                type="button"
                disabled={!flavors.length}
                onClick={handleExploreAll}
                className={SHORTCUT_CARD_CLASS}
              >
                <FlaskConical
                  className="h-5 w-5 text-[rgb(var(--ink)/0.85)]"
                  aria-hidden="true"
                />
                <span className="mt-3.5 text-base font-bold text-[rgb(var(--ink))]">
                  Explore all flavors
                </span>
                <span className="mt-1 text-sm text-[rgb(var(--muted))]">
                  Browse all {pipelineCountLabel}.
                </span>
              </button>
            </div>
          </section>

          <div className="flex flex-wrap items-center justify-between gap-3 px-1">
            <button
              type="button"
              onClick={handleCampusContextShortcut}
              className="text-sm font-semibold text-[rgb(var(--accent-strong))] underline underline-offset-4 hover:opacity-85"
            >
              Or explore Campus Context without a flavor →
            </button>
          </div>
        </div>
      ) : null}

      {/* Keep the purpose-grouped flavor browser mounted so returning retains search & purpose filter. */}
      <section
        hidden={view !== 'explore'}
        aria-label="Explore humor flavors by purpose"
        className="rounded-3xl border border-[rgb(var(--primary)/0.22)] bg-[rgb(var(--panel)/0.88)] p-6 shadow-sm lg:p-8"
      >
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={goPrevious}
            className={SECONDARY_BUTTON_CLASS}
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Previous
          </button>
        </div>

        <header className="mb-6">
          <h1
            ref={view === 'explore' ? heading : undefined}
            tabIndex={-1}
            className="scroll-mt-6 text-2xl font-bold tracking-tight text-[rgb(var(--ink))] outline-none lg:text-3xl"
          >
            {onlyFavorites ? 'My favorite flavors' : 'Explore flavors by purpose'}
          </h1>
          <p className="mt-1.5 max-w-3xl text-sm text-[rgb(var(--muted))] lg:text-base">
            {onlyFavorites
              ? 'Your saved go-to pipelines, grouped by what each one is built for.'
              : 'Grouped by what you want to make rather than when each pipeline was created.'}
          </p>
        </header>

        <HumorFlavorPicker
          flavors={flavors}
          selectedId={selected?.id ?? null}
          showHeading={false}
          favoriteIds={favoriteIds}
          onToggleFavorite={toggleFavorite}
          favoritePendingId={favoritePendingId}
          onlyFavorites={onlyFavorites}
          onOnlyFavoritesChange={setOnlyFavorites}
          onSelect={handlePickFlavorFromBrowser}
        />

        <div className="mt-6 border-t border-[rgb(var(--ink)/0.1)] pt-5">
          <button
            type="button"
            className="text-sm font-semibold text-[rgb(var(--accent-strong))] underline underline-offset-4"
            onClick={handleCampusContextShortcut}
          >
            Explore Campus Context without a flavor →
          </button>
        </div>
      </section>

      {/* Workflow Selection View */}
      {view === 'workflow' && selected ? (
        <section
          aria-label="Choose a workflow"
          className="rounded-3xl border border-[rgb(var(--primary)/0.22)] bg-[rgb(var(--panel)/0.88)] p-6 shadow-sm lg:p-8"
        >
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={goPrevious}
              className={SECONDARY_BUTTON_CLASS}
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Previous
            </button>
          </div>

          <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[rgb(var(--primary)/0.28)] bg-[rgb(var(--primary)/0.08)] p-4">
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-[rgb(var(--muted))]">
                  {SELECTION_SOURCE_LABEL[selectionSource]}
                </p>
                {selectedPurposeMeta ? (
                  <span className="rounded-full bg-white/80 px-2 py-0.5 text-[11px] font-semibold text-[rgb(var(--ink)/0.8)] dark:bg-[rgb(var(--panel)/0.6)]">
                    {selectedPurposeMeta.shortLabel}
                  </span>
                ) : null}
              </div>
              <p className="break-words text-base font-bold text-[rgb(var(--ink))]">
                {selected.slug}
              </p>
              {selected.description?.trim() ? (
                <p className="max-w-2xl text-xs leading-relaxed text-[rgb(var(--muted))]">
                  {selected.description.trim()}
                </p>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {selectionSource === 'quick' && reliablePool.length > 1 ? (
                <button
                  type="button"
                  onClick={handleCycleReliable}
                  className={SECONDARY_BUTTON_CLASS}
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  Try another reliable flavor
                </button>
              ) : null}
              {selectionSource === 'surprise' && flavors.length > 1 ? (
                <button
                  type="button"
                  onClick={handleSurpriseMe}
                  className={SECONDARY_BUTTON_CLASS}
                >
                  <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
                  Shuffle again
                </button>
              ) : null}
              <button
                type="button"
                onClick={handleExploreAll}
                className={SECONDARY_BUTTON_CLASS}
              >
                Change flavor
              </button>
            </div>
          </div>

          <header className="mb-6">
            <h1
              ref={heading}
              tabIndex={-1}
              className="scroll-mt-6 text-2xl font-bold tracking-tight text-[rgb(var(--ink))] outline-none lg:text-3xl"
            >
              Choose a workflow
            </h1>
            <p className="mt-1.5 max-w-3xl text-sm text-[rgb(var(--muted))] lg:text-base">
              What would you like to start with? These workflows work with your
              selected flavor.
            </p>
          </header>

          <div className="grid gap-4 lg:grid-cols-3">
            {availableWorkflows.map((entry, idx) => {
              const recommended = entry.id === 'image-first'
              const isBestMatch =
                idx === 0 &&
                ((selectedPurpose === 'moment-jokes' &&
                  entry.id === 'moment-first') ||
                  (selectedPurpose === 'text-to-image' &&
                    entry.id === 'text-first') ||
                  ((selectedPurpose === 'image-reactions' ||
                    selectedPurpose === 'image-captions') &&
                    entry.id === 'image-first'))

              return (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => handleSelectWorkflow(entry)}
                  className={`group flex flex-col rounded-2xl border p-6 text-left transition hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[rgb(var(--accent-strong))] ${recommended ? 'border-[rgb(var(--primary))] bg-[rgb(var(--primary))] text-[rgb(var(--on-primary))] hover:bg-[rgb(var(--primary-deep))]' : 'border-[rgb(var(--primary)/0.3)] bg-[rgb(var(--panel))] hover:border-[rgb(var(--primary))]'}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <h2 className={`text-xl font-semibold ${recommended ? 'text-[rgb(var(--on-primary))]' : 'text-[rgb(var(--ink))]'}`}>
                      {entry.title}
                    </h2>
                    {recommended || isBestMatch ? (
                      <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${recommended ? 'bg-white/20 text-[rgb(var(--on-primary))]' : 'bg-[rgb(var(--primary)/0.14)] text-[rgb(var(--primary-deep))] dark:text-[rgb(var(--primary-bright))]'}`}>
                        {recommended ? 'Recommended' : 'Best match'}
                      </span>
                    ) : null}
                  </div>
                  <p className={`mt-2 text-sm font-semibold ${recommended ? 'text-[rgb(var(--on-primary))]' : 'text-[rgb(var(--accent-strong))]'}`}>
                    {entry.journey}
                  </p>
                  <p className={`mt-3 flex-1 text-sm leading-relaxed ${recommended ? 'text-[rgb(var(--on-primary))]' : 'text-[rgb(var(--muted))]'}`}>
                    {entry.description}
                  </p>
                  <span className={`mt-5 text-sm font-semibold ${recommended ? 'text-[rgb(var(--on-primary))]' : 'text-[rgb(var(--accent-strong))]'}`}>
                    Choose workflow <span aria-hidden="true">→</span>
                  </span>
                </button>
              )
            })}
          </div>
        </section>
      ) : null}

      {/* Tool Selection View */}
      {view === 'tools' && workflow ? (
        <section
          aria-label="Available tools"
          className="rounded-3xl border border-[rgb(var(--primary)/0.22)] bg-[rgb(var(--panel)/0.88)] p-6 shadow-sm lg:p-8"
        >
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={goPrevious}
              className={SECONDARY_BUTTON_CLASS}
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Previous
            </button>
          </div>

          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[rgb(var(--primary)/0.28)] bg-[rgb(var(--primary)/0.08)] p-4">
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wide text-[rgb(var(--muted))]">
                {workflow.needsFlavor === false
                  ? 'No flavor needed'
                  : SELECTION_SOURCE_LABEL[selectionSource]}
              </p>
              {workflow.needsFlavor === false ? (
                <p className="mt-1 font-semibold">Campus Context</p>
              ) : (
                <p className="mt-1 break-words font-semibold">
                  {selected?.slug}
                </p>
              )}
              <p className="mt-1 text-sm text-[rgb(var(--muted))]">
                {workflow.title} · {workflow.journey}
              </p>
            </div>
            <button
              type="button"
              onClick={handleExploreAll}
              className={SECONDARY_BUTTON_CLASS}
            >
              Change flavor
            </button>
          </div>

          <header className="mb-6">
            <h1
              ref={heading}
              tabIndex={-1}
              className="scroll-mt-6 text-2xl font-bold tracking-tight text-[rgb(var(--ink))] outline-none lg:text-3xl"
            >
              Pick a tool
            </h1>
            <p className="mt-1.5 max-w-3xl text-sm text-[rgb(var(--muted))] lg:text-base">
              Choose what you want to do. Your tool opens in a new tab, so you
              can return here anytime.
            </p>
          </header>

          <div className="space-y-6">
            <ToolDirectory selected={selected} workflow={workflow} />
            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={goPrevious}
                className={SECONDARY_BUTTON_CLASS}
              >
                ← Previous
              </button>
              {selected && workflow.needsFlavor ? (
                <Link
                  href={`/humor-flavor/${selected.id}`}
                  target="_blank"
                  rel="noreferrer"
                  className="text-sm font-semibold text-[rgb(var(--accent-strong))] underline underline-offset-4"
                >
                  Open flavor overview ↗
                </Link>
              ) : null}
            </div>
          </div>
        </section>
      ) : null}
    </div>
  )
}
