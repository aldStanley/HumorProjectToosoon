'use client'

import type { OpsImageSet } from '@/app/humor-flavor/[humorFlavorId]/ops/ops-client'

type Props = {
  imageSets: OpsImageSet[]
  activeSet: OpsImageSet | undefined
  imageId: string
  batchIds: string[]
  ready: boolean
  pinnedImageIds: string[]
  onSetChange: (id: number) => void
  onImageChange: (id: string) => void
  onBatchChange: (ids: string[]) => void
  onContinue: () => void
}

export default function OpsImageSetup({
  imageSets,
  activeSet,
  imageId,
  batchIds,
  ready,
  pinnedImageIds,
  onSetChange,
  onImageChange,
  onBatchChange,
  onContinue,
}: Props) {
  const images = activeSet?.images ?? []
  const selectedIds = new Set(
    batchIds.filter((id) => images.some((image) => image.id === id))
  )
  const image =
    images.find((entry) => entry.id === imageId) ??
    images.find((entry) => selectedIds.has(entry.id))
  const canContinue = ready && selectedIds.size > 0

  return (
    <section aria-label="Choose run images" className="space-y-6">
      <label className="block max-w-xl space-y-2 text-sm font-semibold">
        <span>Choose an image set</span>
        <select
          value={activeSet?.id ?? ''}
          disabled={!ready || !imageSets.length}
          onChange={(event) => onSetChange(Number(event.target.value))}
          className="block w-full rounded-lg border border-[rgb(var(--primary)/0.35)] bg-[rgb(var(--panel))] px-4 py-3 font-normal text-[rgb(var(--ink))]"
        >
          {!imageSets.length ? (
            <option value="">No image sets available</option>
          ) : null}
          {imageSets.map((set) => (
            <option key={set.id} value={set.id}>
              {set.slug} ({set.images.length} images)
            </option>
          ))}
        </select>
      </label>

      {images.length ? (
        <div className="flex flex-wrap items-center gap-4 text-sm">
          <span role="status" className="font-semibold">
            {selectedIds.size} of {images.length}{' '}
            {selectedIds.size === 1 ? 'image' : 'images'} selected
          </span>
          <button
            type="button"
            disabled={!ready || selectedIds.size === images.length}
            className="text-[rgb(var(--accent-strong))] underline disabled:opacity-40"
            onClick={() => {
              const allIds = images.map((entry) => entry.id)
              onBatchChange(allIds)
              if (!imageId && allIds[0]) onImageChange(allIds[0])
            }}
          >
            Select all
          </button>
          <button
            type="button"
            disabled={!ready || selectedIds.size === 0}
            className="text-[rgb(var(--accent-strong))] underline disabled:opacity-40"
            onClick={() => onBatchChange([])}
          >
            Clear selection
          </button>
        </div>
      ) : null}

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="max-h-[480px] overflow-y-auto rounded-xl border border-[rgb(var(--ink)/0.1)] p-3">
          {images.length ? (
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
              {images.map((entry, index) => {
                const selected = selectedIds.has(entry.id)
                return (
                  <button
                    key={entry.id}
                    type="button"
                    disabled={!ready}
                    aria-pressed={selected}
                    aria-label={`${selected ? 'Deselect' : 'Select'} image ${index + 1}`}
                    onClick={() => {
                      const nextIds = selected
                        ? batchIds.filter((id) => id !== entry.id)
                        : [...batchIds, entry.id]
                      onBatchChange(nextIds)
                      if (!selected) {
                        onImageChange(entry.id)
                      } else if (entry.id === imageId && nextIds.length > 0) {
                        const fallback = images.find((img) =>
                          nextIds.includes(img.id)
                        )
                        if (fallback) onImageChange(fallback.id)
                      }
                    }}
                    className={`overflow-hidden rounded-xl border-2 p-1 text-left transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--accent-strong))] ${
                      selected
                        ? 'border-[rgb(var(--primary))] bg-[rgb(var(--primary)/0.1)]'
                        : 'border-transparent bg-[rgb(var(--panel))] hover:border-[rgb(var(--primary)/0.4)]'
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={entry.url}
                      alt=""
                      className="aspect-square w-full rounded-lg object-cover"
                      loading="lazy"
                    />
                    <span className="flex items-center justify-between px-1 py-2 text-xs font-semibold">
                      Image {index + 1}
                      <span aria-hidden="true">{selected ? '✓' : ''}</span>
                    </span>
                    {pinnedImageIds.includes(entry.id) ? (
                      <span
                        className="block px-1 pb-1 text-xs"
                        title="Recognize content is pinned for this image"
                      >
                        📌 Pinned recognition
                      </span>
                    ) : null}
                  </button>
                )
              })}
            </div>
          ) : (
            <p className="p-4 text-sm text-[rgb(var(--muted))]">
              No images are available in this set. Choose another set to continue.
            </p>
          )}
        </div>
        <div className="space-y-3 rounded-xl bg-[rgb(var(--primary)/0.06)] p-4">
          <h3 className="font-semibold">
            {selectedIds.size === 1 ? 'Selected image' : 'Image preview'}
          </h3>
          {image ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={image.url}
                alt="Preview of chosen image"
                className="max-h-72 w-full rounded-lg object-contain"
              />
              <p className="text-sm text-[rgb(var(--muted))]">
                Click any images to include anywhere from 1 to all {images.length}{' '}
                images. Preview follows your last clicked image.
              </p>
            </>
          ) : (
            <p className="text-sm text-[rgb(var(--muted))]">
              Select one or more images to see a preview.
            </p>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-4 border-t border-[rgb(var(--ink)/0.1)] pt-5">
        <button
          type="button"
          disabled={!canContinue}
          onClick={onContinue}
          className="rounded-xl bg-[rgb(var(--primary))] px-6 py-3 font-semibold text-[rgb(var(--on-primary))] transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Continue to pipeline →
        </button>
        <p className="text-sm text-[rgb(var(--muted))]">
          {!ready
            ? 'Restoring your image selection…'
            : selectedIds.size === 0
              ? 'Select at least one image to continue.'
              : 'Next: models, prompts, and run controls. Nothing runs until you start it.'}
        </p>
      </div>
    </section>
  )
}
