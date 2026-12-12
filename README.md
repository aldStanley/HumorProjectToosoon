This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

Use Node.js 24 before installing dependencies or running the app. If you use `nvm`, run:

```bash
nvm use
```

Then install dependencies and start the development server:

```bash
npm install
```

```bash
npm run dev
```

Open [http://localhost:3003](http://localhost:3003) with your browser to see the result.

You can start editing the page by modifying `src/app/page.tsx`. The page auto-updates as you edit the file.


## Deploy on AWS

This app is deployed with AWS Amplify Hosting through a console-managed GitHub
App connection. Amplify uses the committed `amplify.yml` build spec.

Applications:

- Staging: `toosoon-staging`, connected to the `staging` branch and served
  from `https://matrix.almostcrackd.ai`
- Production: `toosoon-production`, connected to the `main` branch and served
  from `https://matrix.crackd.ai`

One-time setup:

1. Install the Amplify GitHub App for `us-east-1` and grant it access to
   `The-Humor-Project/toosoon`:
   `https://github.com/apps/aws-amplify-us-east-1/installations/new`
2. In the AWS Amplify console, choose **New app** -> **Host web app**.
3. Choose **GitHub** and select `The-Humor-Project/toosoon`.
4. Create the staging app with app name `toosoon-staging` and branch
   `staging`.
5. Create the production app with app name `toosoon-production` and branch
   `main`.
6. Confirm Amplify uses the committed root `amplify.yml` build spec.
7. Add the custom domains in the Amplify console:
   - `matrix.almostcrackd.ai` -> staging branch
   - `matrix.crackd.ai` -> production branch

Required Amplify environment variables:

- `NEXT_PUBLIC_SITE_URL`
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` or `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `NEXT_PUBLIC_GOOGLE_CLIENT_ID`
- `GOOGLE_AI_API_KEY`

Optional:

- `NEXT_PUBLIC_API_BASE_URL`
- `NEXT_PUBLIC_ENVIRONMENT`
- `NEXT_PUBLIC_SITE_TITLE`
- `OPENAI_API_KEY`
- `X_AI_KEY`

Amplify must rebuild after environment values change. The root `amplify.yml`
writes all `NEXT_PUBLIC_*` Amplify environment variables plus configured
server-side AI provider keys into `.env.production` before `next build` so they
are available to the Next.js SSR runtime. Keep `GOOGLE_AI_API_KEY`,
`OPENAI_API_KEY`, and `X_AI_KEY` server-side only; do not prefix them with
`NEXT_PUBLIC_`. The build fails early if the required site/auth/Gemini variables
are missing from the selected Amplify app or branch. The OAuth callback route
uses `NEXT_PUBLIC_SITE_URL` for its final post-login redirect so Amplify internal
host headers cannot send users to `localhost`.

Add these redirect URLs in Google OAuth and Supabase auth settings:

- `https://matrix.almostcrackd.ai/auth/callback`
- `https://matrix.crackd.ai/auth/callback`

In Supabase Auth URL Configuration, set the Site URL to the canonical production
origin, `https://matrix.crackd.ai`. Keep the local callback URL for whichever
dev port is used locally. This app does not use a Supabase service-role key; all
Supabase requests should use the logged-in user's JWT.



## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## thanks for reading!
# HumorProjectToosoon

## Recovering from chain edits

In **Matrix** and **Chiltrix**, applying a model to all steps reveals **Undo last
model change**. Undo restores the configuration immediately before that bulk
change, including temperatures cleared by unsupported models. Individual model
choices made afterward are preserved. The Ops and Ops Reverse experiment screens
also support this undo control. Undo is local to the current editing session;
saving an update establishes the new configuration.

After editing a saved step's system or user prompt in Matrix or Chiltrix,
**Reset prompt** appears beside that field (and in its pop-out editor). Choose
**Reset prompt** again to confirm, or **Keep edits** to cancel. Reset restores
only that field's last-saved text, leaving the other prompt and generated results
alone. Newly added, unsaved steps have no saved prompt to reset to.

## Vercel Google sign-in

Use `https://humor-project-toosoon-seven.vercel.app` as the stable application URL
and `NEXT_PUBLIC_SITE_URL` for this Vercel project. Supabase Auth's Site URL should
use that origin, with `https://humor-project-toosoon-seven.vercel.app/auth/callback`
in its redirect allowlist. Local development can keep its own localhost callback.

Google's authorized redirect URI is the Supabase callback:
`https://hznrdovoayjsxwutoawy.supabase.co/auth/v1/callback`. Configure the Google
client ID and matching secret in Supabase's Google provider settings. The login
route lets Supabase select those credentials rather than overriding the client ID.

When sign-in is started on a generated Vercel deployment URL, the app redirects
the login POST to the stable domain before starting OAuth. Supabase stores the
PKCE verifier cookie there, sends the user to Google, and returns the session to
the same stable domain. New commit URLs do not need additional Google or Supabase
redirect entries. Generated deployment URLs use the stable production app for
sign-in rather than maintaining a separate signed-in preview session.

## Guided homepage

The homepage starts with a simplified shortcut hub that separates making a joke from browsing prompt pipelines:

- **Just make me a joke** picks a reliable (pinned or curated) flavor automatically and jumps straight to choosing a workflow.
- **Last used** continues with the most recent flavor you used (seeded from your latest run and remembered locally).
- **Surprise me** picks a random non-experimental flavor.
- **My favorites** opens your hearted flavors.
- **Explore all flavors** opens the full catalog organized **by purpose** (Reaction & Scene Captions, Image → Caption, Context → Image, Moment → POV & Persona Jokes, and collapsible Experiments & Variants) rather than creation date.

Back buttons retain the flavor search and purpose filter. Changing the flavor returns to the purpose-organized browser. Campus Context also has a shortcut from the home screen because it does not need a flavor. Matrix, Chiltrix, and other additional flavor utilities remain in **More flavor tools** on the final step. Global destinations are in the collapsed **Other tools** menu below the setup flow.

Image-First Build & Run (Batch Runner / Flavor Maker) now starts with an image selection step. Select anywhere from one to all images in a set freely, then continue to models, prompts, and run controls. Change images returns to the picker without clearing the pipeline configuration. Text-First tools are unchanged.
