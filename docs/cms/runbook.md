# CMS runbook

This is for the operator. Mauricio's own guide is in Spanish at docs/cms/guia-mauricio.md.

The Sanity project is "mns", project ID 8s0y5flb (public, not a secret), dataset `production`. The Studio lives in `studio/` and is at https://mns.sanity.studio/.

## Deploy the Studio

Run `cd studio && npm run deploy`. Sanity asks you to log in the first time, so use the operator's Sanity account.

## Invite a user

Go to https://www.sanity.io/manage, open the project "mns", and invite the person's Gmail under Members. Mauricio needs the Editor role, which lets him edit and publish but not change the project.

## Revalidation secret

`SANITY_REVALIDATE_SECRET` lives in the Vercel project env vars (Production) and in the Sanity webhook's `x-revalidate-secret` header. Both values must match, so if you rotate it, change it in both places.

## Sanity webhook

Create it at https://www.sanity.io/manage under API, then Webhooks, with these settings.

- URL https://mauricionader.vercel.app/api/revalidate, or the final domain once there is one.
- Dataset `production`.
- Triggers create, update and delete.
- Filter `_type in ["fecha","programa","partitura","video","cita","ajustes"]`.
- Drafts off, so only published changes fire it.
- HTTP header `x-revalidate-secret`, with the value from Vercel.

If a publish does not show on the site, check the webhook's delivery log first. Even then the pages refresh by themselves within an hour, because the content fetch revalidates every 3600 seconds.

## Social drafts webhook

A second Sanity webhook sends each new date to `/api/social-drafts`, which puts ready-to-edit posts in Postiz. Its settings, env vars and the Postiz install are in `docs/social/postiz.md`.

## Write token

`SANITY_WRITE_TOKEN` is a Sanity token with write access. For the video sync it lives in the GitHub repo secrets. For one-off local scripts it lives in the operator's file `~/.config/mns/sanity-write-token`, and you load it into a shell variable only for that run. Never commit it.

Never run `studio/scripts/migrate.ts` again, because it overwrites Mauricio's edits, and it no longer runs anyway.

## Video sync

The workflow "Sync YouTube videos" in `.github/workflows/sync-videos.yml` runs once a day at 7 in the morning Mexico City time. The cron is UTC `0 13 * * *`, because Mexico City is UTC-6 all year. It only creates new video documents with estado "auto", and it never edits or removes what Mauricio wrote.

To run it by hand, open the Actions tab on GitHub, choose "Sync YouTube videos", and press Run workflow. A dry run from your machine is `node --experimental-strip-types studio/scripts/sync-videos.ts --dry`.

## Build fails because Sanity is unreachable

The site fetches its content from Sanity at build time, and the fetch throws if Sanity answers with an error. So a Sanity outage fails the build, which means Vercel keeps serving the last good deployment and nothing breaks for visitors.

1. Check https://status.sanity.io.
2. Wait for it to recover, then redeploy from the Vercel dashboard.
3. If the failure is not an outage, read the build log, because the error message includes the HTTP status from Sanity.
