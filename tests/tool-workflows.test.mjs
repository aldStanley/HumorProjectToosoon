import assert from 'node:assert/strict'
import test from 'node:test'
import { getAvailableWorkflows, getToolHref } from '../src/utils/tool-workflows.ts'

test('image-first flavors show only compatible workflows', () => {
  assert.deepEqual(getAvailableWorkflows('image-first').map(w => w.id), ['image-first', 'moment-first', 'campus-context'])
})
test('text-first flavors hide image-first tools and expose reverse routes', () => {
  const workflows = getAvailableWorkflows('text-first')
  assert.deepEqual(workflows.map(w => w.id), ['text-first', 'moment-first', 'campus-context'])
  assert.equal(getToolHref(workflows[0].tools[0], 1540), '/humor-flavor/1540/reverse')
  assert.equal(getToolHref(workflows[0].tools[1], 1540), '/humor-flavor/1540/ops-reverse')
})
test('Campus Context works without selecting a flavor', () => {
  const workflows = getAvailableWorkflows()
  assert.deepEqual(workflows.map(w => w.id), ['campus-context'])
  assert.equal(getToolHref(workflows[0].tools[0]), '/sidechat-events')
  assert.equal(getToolHref(workflows[0].tools[0], 130), '/sidechat-events')
})
test('flavor tools cannot produce broken links without a valid flavor', () => {
  const tool = getAvailableWorkflows('image-first')[0].tools[0]
  for (const id of [undefined, 0, -1, NaN, 1.5]) assert.equal(getToolHref(tool, id), null)
  assert.equal(getToolHref(tool, 130), '/humor-flavor/130/ops')
})
