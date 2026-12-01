'use client'

import type { OpsImageSet } from '@/app/humor-flavor/[humorFlavorId]/ops/ops-client'

export type ImageRunMode = 'single' | 'batch'

type Props = {
  imageSets: OpsImageSet[]
  activeSet: OpsImageSet | undefined
  imageId: string
  batchIds: string[]
  mode: ImageRunMode
  ready: boolean
  pinnedImageIds: string[]
  onModeChange: (mode: ImageRunMode) => void
  onSetChange: (id: number) => void
  onImageChange: (id: string) => void
  onBatchChange: (ids: string[]) => void
  onContinue: () => void
}

const choiceClass = 'rounded-lg border px-4 py-3 text-left transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--accent-strong))]'

export default function OpsImageSetup({ imageSets, activeSet, imageId, batchIds, mode, ready, pinnedImageIds, onModeChange, onSetChange, onImageChange, onBatchChange, onContinue }: Props) {
  const images = activeSet?.images ?? []
  const selectedIds = new Set(batchIds.filter((id) => images.some((image) => image.id === id)))
  const image = images.find((entry) => entry.id === imageId)
  const canContinue = ready && Boolean(image) && (mode === 'single' || selectedIds.size > 0)

  return (
    <section aria-label="Choose run images" className="space-y-6">
      <fieldset className="space-y-2">
        <legend className="mb-2 text-sm font-semibold">What would you like to run?</legend>
        <div className="flex flex-wrap gap-3">
          {([{ id: 'single', title: 'One image', detail: 'Build and test the pipeline on one image.' },
            { id: 'batch', title: 'Batch of images', detail: 'Run the same pipeline on several images.' }] as const).map((option) => (
            <button key={option.id} type="button" aria-pressed={mode === option.id}
              onClick={() => onModeChange(option.id)} disabled={!ready}
              className={`${choiceClass} ${mode === option.id ? 'border-[rgb(var(--primary))] bg-[rgb(var(--primary)/0.1)]' : 'border-[rgb(var(--ink)/0.15)] bg-[rgb(var(--panel))]'}`}>
              <span className="block font-semibold">{option.title}</span>
              <span className="mt-1 block text-sm text-[rgb(var(--muted))]">{option.detail}</span>
            </button>
          ))}
        </div>
      </fieldset>

      <label className="block max-w-xl space-y-2 text-sm font-semibold">
        <span>Choose an image set</span>
        <select value={activeSet?.id ?? ''} disabled={!ready || !imageSets.length}
          onChange={(event) => onSetChange(Number(event.target.value))}
          className="block w-full rounded-lg border border-[rgb(var(--primary)/0.35)] bg-[rgb(var(--panel))] px-4 py-3 font-normal text-[rgb(var(--ink))]">
          {!imageSets.length ? <option value="">No image sets available</option> : null}
          {imageSets.map((set) => <option key={set.id} value={set.id}>{set.slug} ({set.images.length} images)</option>)}
        </select>
      </label>

      {mode === 'batch' && images.length ? (
        <div className="flex flex-wrap items-center gap-4 text-sm">
          <span role="status" className="font-semibold">{selectedIds.size} images selected</span>
          <button type="button" disabled={!ready} className="text-[rgb(var(--accent-strong))] underline" onClick={() => onBatchChange(images.map((entry) => entry.id))}>Select all images</button>
          <button type="button" disabled={!ready} className="text-[rgb(var(--accent-strong))] underline" onClick={() => onBatchChange([])}>Clear selection</button>
        </div>
      ) : null}

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="max-h-[480px] overflow-y-auto rounded-xl border border-[rgb(var(--ink)/0.1)] p-3">
          {images.length ? (
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
              {images.map((entry, index) => {
                const selected = mode === 'single' ? entry.id === imageId : selectedIds.has(entry.id)
                return (
                  <button key={entry.id} type="button" disabled={!ready} aria-pressed={selected}
                    aria-label={`${mode === 'batch' ? 'Select' : 'Use'} image ${index + 1}`}
                    onClick={() => {
                      onImageChange(entry.id)
                      if (mode === 'batch') onBatchChange(selected ? batchIds.filter((id) => id !== entry.id) : [...batchIds, entry.id])
                    }}
                    className={`overflow-hidden rounded-xl border-2 p-1 text-left transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--accent-strong))] ${selected ? 'border-[rgb(var(--primary))] bg-[rgb(var(--primary)/0.1)]' : 'border-transparent bg-[rgb(var(--panel))] hover:border-[rgb(var(--primary)/0.4)]'}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={entry.url} alt="" className="aspect-square w-full rounded-lg object-cover" loading="lazy" />
                    <span className="flex items-center justify-between px-1 py-2 text-xs font-semibold">Image {index + 1}<span aria-hidden="true">{selected ? '✓' : ''}</span></span>
                    {pinnedImageIds.includes(entry.id) ? <span className="block px-1 pb-1 text-xs" title="Recognize content is pinned for this image">📌 Pinned recognition</span> : null}
                  </button>
                )
              })}
            </div>
          ) : <p className="p-4 text-sm text-[rgb(var(--muted))]">No images are available in this set. Choose another set to continue.</p>}
        </div>
        <div className="space-y-3 rounded-xl bg-[rgb(var(--primary)/0.06)] p-4">
          <h3 className="font-semibold">{mode === 'single' ? 'Selected image' : 'Image preview'}</h3>
          {image ? <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={image.url} alt="Preview of chosen image" className="max-h-72 w-full rounded-lg object-contain" />
            <p className="text-sm text-[rgb(var(--muted))]">{mode === 'single' ? 'The pipeline will use this image.' : 'Select the images you want in your batch. This preview follows the last image you clicked.'}</p>
          </> : <p className="text-sm text-[rgb(var(--muted))]">Choose an image to see a preview.</p>}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-4 border-t border-[rgb(var(--ink)/0.1)] pt-5">
        <button type="button" disabled={!canContinue} onClick={onContinue}
          className="rounded-xl bg-[rgb(var(--primary))] px-6 py-3 font-semibold text-[rgb(var(--on-primary))] transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50">
          Continue to pipeline →
        </button>
        <p className="text-sm text-[rgb(var(--muted))]">{!ready ? 'Restoring your image selection…' : mode === 'batch' ? 'Choose at least one image. Nothing runs until you start it in the next step.' : 'Next: models, prompts, and run controls. You can change this image later.'}</p>
      </div>
    </section>
  )
}
