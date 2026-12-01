export type WorkflowId = 'image-first' | 'text-first' | 'moment-first' | 'campus-context'
export type WorkflowTool = { name: string; blurb: string } & ({ path: string } | { href: string })
export type ToolWorkflow = {
  id: WorkflowId
  title: string
  journey: string
  description: string
  needsFlavor: boolean
  tools: WorkflowTool[]
}

export const TOOL_WORKFLOWS: ToolWorkflow[] = [
  {
    id: 'image-first', title: 'Image-First', journey: 'Image → caption', needsFlavor: true,
    description: 'Start with an image and create captions using your selected flavor.',
    tools: [
      { name: 'Batch Runner', path: 'ops', blurb: 'Run this flavor over a set of images.' },
      { name: 'Flavor Maker', path: 'ops', blurb: 'Edit the pipeline and try it on images.' },
      { name: 'Flavor Inspector', path: 'ops2', blurb: 'Inspect each step of a previously saved run.' },
      { name: 'Runs', path: 'ops/runs', blurb: 'Browse saved image-first runs for this flavor.' },
    ],
  },
  {
    id: 'text-first', title: 'Text-First', journey: 'Context → image', needsFlavor: true,
    description: 'Start with a situation and find images and captions that fit it.',
    tools: [
      { name: 'Batch Runner', path: 'reverse', blurb: 'Run the context-to-image pipeline.' },
      { name: 'Flavor Maker', path: 'ops-reverse', blurb: 'Experiment with the chain and run batches of moments.' },
      { name: 'Flavor Inspector', path: 'ops-reverse2', blurb: 'Inspect each moment in a previously saved run.' },
      { name: 'Compare two Text-first Caption Batches', path: 'ops-reverse2/compare', blurb: 'Compare two saved runs side by side, matched by moment.' },
      { name: 'Runs', path: 'ops-reverse/runs', blurb: 'Browse saved text-first runs for this flavor.' },
    ],
  },
  {
    id: 'moment-first', title: 'Moment-First', journey: 'Moment → points of view → jokes', needsFlavor: true,
    description: 'Explore a situation through different voices, perspectives, and joke ideas.',
    tools: [
      { name: 'POV Joke Maker', path: 'pov-jokes', blurb: 'Find points of view for a moment, then write jokes for your picks.' },
      { name: 'Reaction Joke Maker', path: 'reaction-jokes', blurb: 'Choose moments and a persona to write reaction jokes.' },
      { name: 'Persona Premise Funnel', path: 'persona-funnel', blurb: 'Explore personas and premises, then write captions one premise at a time.' },
    ],
  },
  {
    id: 'campus-context', title: 'Campus Context', journey: 'Sidechat posts → events', needsFlavor: false,
    description: 'Discover campus events and situations to use as inspiration. No flavor needed.',
    tools: [
      { name: 'Sidechat Event Clusters', href: '/sidechat-events', blurb: 'Group recent Sidechat posts by event, ranked by upvotes.' },
    ],
  },
]

export function getAvailableWorkflows(direction?: 'image-first' | 'text-first'): ToolWorkflow[] {
  return TOOL_WORKFLOWS.filter((workflow) => !workflow.needsFlavor ||
    (direction !== undefined && (workflow.id === direction || workflow.id === 'moment-first')))
}

export function getToolHref(tool: WorkflowTool, flavorId?: number): string | null {
  if ('href' in tool) return tool.href
  if (!Number.isSafeInteger(flavorId) || !flavorId || flavorId <= 0) return null
  return `/humor-flavor/${flavorId}/${tool.path}`
}

export const ADVANCED_FLAVOR_TOOLS = [
  { name: 'Add step', path: 'humor-flavor-step/new' },
  { name: 'Captions', path: 'captions' },
  { name: 'Test', path: 'test' },
  { name: 'Matrix', path: 'matrix' },
  { name: 'The Chiltrix', path: 'chiltrix' },
]
