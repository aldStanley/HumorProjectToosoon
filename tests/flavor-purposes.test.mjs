import assert from 'node:assert/strict'
import test from 'node:test'

import {
  getFlavorPurpose,
  groupFlavorsByPurpose,
  pickDefaultFlavor,
  pickRandomFlavor,
  pickReliableFlavor,
} from '../src/utils/flavor-purposes.ts'

const SAMPLE_FLAVORS = [
  {
    id: 1517,
    slug: 'reaction-speaker-v2',
    description: 'Reaction pipeline with speaker selection',
    created_datetime_utc: '2026-01-01T00:00:00Z',
    direction: 'image-first',
  },
  {
    id: 1540,
    slug: 'reverse-reaction-1517',
    description: 'Context to ranked reaction images',
    created_datetime_utc: '2026-02-01T00:00:00Z',
    direction: 'text-first',
  },
  {
    id: 1552,
    slug: '1552-lydia-8-15-26-pov-jokes',
    description: 'Moment to POV roster and jokes',
    created_datetime_utc: '2026-08-15T00:00:00Z',
    direction: 'image-first',
    is_moment_only: true,
  },
  {
    id: 2001,
    slug: 'classic-campus-meme',
    description: 'General meme captions for campus photos',
    created_datetime_utc: '2026-11-20T00:00:00Z',
    direction: 'image-first',
  },
  {
    id: 2002,
    slug: 'test-ablation-v3',
    description: 'Throwaway ablation run',
    created_datetime_utc: '2026-12-01T00:00:00Z',
    direction: 'image-first',
  },
  {
    id: 2003,
    slug: 'contest-meme-winner',
    description: 'Captures bold campus contest energy',
    created_datetime_utc: '2026-03-01T00:00:00Z',
    direction: 'image-first',
    is_pinned: true,
  },
]

test('classifies flavors by purpose rather than creation date', () => {
  assert.equal(getFlavorPurpose(SAMPLE_FLAVORS[0]), 'image-reactions')
  assert.equal(getFlavorPurpose(SAMPLE_FLAVORS[1]), 'text-to-image')
  assert.equal(getFlavorPurpose(SAMPLE_FLAVORS[2]), 'moment-jokes')
  assert.equal(getFlavorPurpose(SAMPLE_FLAVORS[3]), 'image-captions')
  assert.equal(getFlavorPurpose(SAMPLE_FLAVORS[4]), 'experiments')
  // Words containing "test" or "old" as substrings (contest, bold) are not experiments.
  assert.equal(getFlavorPurpose(SAMPLE_FLAVORS[5]), 'image-captions')
})

test('curated reliable flavors are not demoted to experiments', () => {
  const curatedWorkingCopy = {
    id: 1545,
    slug: 'sad-girl-v3-copy',
    description: 'Sad-girl v3 working copy',
    direction: 'image-first',
  }
  assert.equal(getFlavorPurpose(curatedWorkingCopy), 'image-reactions')
})

test('groups flavors by purpose and orders by recommendation rather than newest date', () => {
  const groups = groupFlavorsByPurpose(SAMPLE_FLAVORS)
  assert.deepEqual(
    groups.map((g) => g.purpose.id),
    [
      'image-reactions',
      'image-captions',
      'text-to-image',
      'moment-jokes',
      'experiments',
    ]
  )

  const imageCaptionGroup = groups.find((g) => g.purpose.id === 'image-captions')
  // Pinned flavor 2003 (older date) comes before newer unpinned 2001.
  assert.deepEqual(
    imageCaptionGroup.flavors.map((f) => f.id),
    [2003, 2001]
  )
})

test('pickReliableFlavor prefers pinned/curated image-first flavors and cycles cleanly', () => {
  const first = pickReliableFlavor(SAMPLE_FLAVORS)
  assert.equal(first.id, 2003)

  const second = pickReliableFlavor(SAMPLE_FLAVORS, { excludeId: first.id })
  assert.equal(second.id, 1517)

  const third = pickReliableFlavor(SAMPLE_FLAVORS, { excludeId: second.id })
  assert.equal(third.id, 1540)
})

test('pickRandomFlavor skips experimental flavors when non-experimental options exist', () => {
  for (let i = 0; i < 20; i++) {
    const picked = pickRandomFlavor(SAMPLE_FLAVORS, {
      excludeId: 1517,
      random: () => (i % 5) / 5,
    })
    assert.notEqual(picked.id, 2002)
    assert.notEqual(picked.id, 1517)
  }
})


test('beginner default prefers the 3-step gen-z-dark-roast caption pipeline over image_filter_v1', () => {
  const imageFilter = { id: 159, slug: 'image_filter_v1', description: 'emotional score 0 to 1', direction: 'image-first' }
  const genZRoast = { id: 88, slug: 'gen-z-dark-roast', description: 'Classic 3-step pipeline', direction: 'image-first' }
  assert.equal(
    pickDefaultFlavor([...SAMPLE_FLAVORS, imageFilter, genZRoast], { favoriteIds: new Set([1517]) }),
    genZRoast
  )
})

test('beginner default falls back safely when preferred 3-step caption flavors are unavailable', () => {
  assert.equal(pickDefaultFlavor(SAMPLE_FLAVORS), pickReliableFlavor(SAMPLE_FLAVORS))
  assert.equal(pickDefaultFlavor([]), null)
})
