import Link from 'next/link'

import FlavorWorkbench from '@/components/flavor-workbench'
import { GlobalViewsMenu } from '@/components/tool-directory'
import AppHeader from '@/components/app-header'
import { createClient } from '@/utils/supabase/server'

export default async function HomePage() {
  const supabase = await createClient({ readOnly: true })
  const {
    data: { user },
  } = await supabase.auth.getUser()

  // The flavor tooling is login-only; Find Meme lives on its own public page
  // at /find-meme, linked from Other tools.
  const [
    { data: humorFlavors },
    { data: favoriteRows },
    { data: reverseStepRows },
    { data: eventStepRows },
    { data: jokeCountStepRows },
    { data: themeMappingRows },
    { data: recentRunRows },
  ] = user
    ? await Promise.all([
        supabase
          .from('humor_flavors')
          .select(
            'id, slug, description, created_datetime_utc, modified_datetime_utc, is_pinned'
          )
          .order('slug', { ascending: true }),
        // The user's hearts (RLS already scopes rows to the signed-in user).
        supabase
          .from('humor_flavor_favorites')
          .select('flavor_id')
          .eq('is_favorite', true),
        // Reverse (text-first) flavors are the ones with an R1 chain step.
        supabase
          .from('humor_flavor_steps')
          .select('humor_flavor_id')
          .like('description', 'R1%'),
        // Moment-only (POV / persona / reaction-joke) flavors read {{EVENT}} or {{JOKE_COUNT}}.
        supabase
          .from('humor_flavor_steps')
          .select('humor_flavor_id')
          .like('llm_user_prompt', '%{{EVENT}}%'),
        supabase
          .from('humor_flavor_steps')
          .select('humor_flavor_id')
          .like('llm_user_prompt', '%{{JOKE_COUNT}}%'),
        // Optional theme tags if mapped in the database.
        supabase
          .from('humor_flavor_theme_mappings')
          .select('humor_flavor_id, theme:humor_themes ( name )'),
        // Most recent flavor run by this user (seeds the "Last used" shortcut).
        supabase
          .from('ops_runs')
          .select('humor_flavor_id')
          .eq('profile_id', user.id)
          .order('started_datetime_utc', { ascending: false })
          .limit(1),
      ])
    : [
        { data: null },
        { data: null },
        { data: null },
        { data: null },
        { data: null },
        { data: null },
        { data: null },
      ]

  const favoriteIds = new Set((favoriteRows ?? []).map((r) => r.flavor_id))
  const textFirstIds = new Set(
    (reverseStepRows ?? []).map((r) => r.humor_flavor_id)
  )
  const momentOnlyIds = new Set([
    ...(eventStepRows ?? []).map((r) => r.humor_flavor_id),
    ...(jokeCountStepRows ?? []).map((r) => r.humor_flavor_id),
  ])

  const themesByFlavorId = new Map<number, string[]>()
  for (const row of (themeMappingRows ?? []) as {
    humor_flavor_id: number | null
    theme: { name: string | null } | { name: string | null }[] | null
  }[]) {
    if (!row.humor_flavor_id) continue
    const themeObj = Array.isArray(row.theme) ? row.theme[0] : row.theme
    const name = themeObj?.name?.trim()
    if (!name) continue
    const existing = themesByFlavorId.get(row.humor_flavor_id) ?? []
    if (!existing.includes(name)) {
      existing.push(name)
      themesByFlavorId.set(row.humor_flavor_id, existing)
    }
  }

  const flavorsWithMetadata = (humorFlavors ?? []).map((f) => ({
    ...f,
    is_favorite: favoriteIds.has(f.id),
    direction: textFirstIds.has(f.id)
      ? ('text-first' as const)
      : ('image-first' as const),
    is_moment_only: !textFirstIds.has(f.id) && momentOnlyIds.has(f.id),
    themes: themesByFlavorId.get(f.id) ?? [],
  }))

  const serverLastUsedFlavorId =
    (recentRunRows as { humor_flavor_id?: number }[] | null)?.[0]
      ?.humor_flavor_id ?? null

  return (
    <main className="relative flex min-h-screen flex-col">
      <AppHeader titleHref={null} showLogout={Boolean(user)} />

      <div className="mx-auto flex w-full max-w-7xl flex-1 items-start gap-4 px-4 py-6">
        {user ? (
          <div className="w-full min-w-0 space-y-6">
            <FlavorWorkbench
              flavors={flavorsWithMetadata}
              initialLastUsedFlavorId={serverLastUsedFlavorId}
            />
            <div className="mx-auto w-full max-w-4xl">
              <GlobalViewsMenu />
            </div>
          </div>
        ) : (
          <p className="px-2 text-sm text-[rgb(var(--muted))]">
            Team member?{' '}
            <Link
              href="/login"
              className="font-semibold text-[rgb(var(--accent-strong))] hover:underline"
            >
              Log in
            </Link>{' '}
            for the flavor tools. Or try{' '}
            <Link
              href="/find-meme"
              target="_blank"
              rel="noreferrer"
              className="font-semibold text-[rgb(var(--accent-strong))] hover:underline"
            >
              Find Meme for Columbia Context
            </Link>
            .
          </p>
        )}
      </div>
    </main>
  )
}
