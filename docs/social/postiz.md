# Social drafts with Postiz

When Mauricio publishes a new date in the Studio, the site writes one ready-to-edit post per network and puts it in Postiz as a draft. Postiz is a free, open-source social scheduler that runs on the M1 home server. Nothing is posted by itself, because Mauricio opens Postiz, edits each draft, attaches a picture and posts it.

The pieces are these.

- `lib/social/drafts.ts` writes the text, in Spanish for Mexico and in English when the venue is abroad, in his own style (emoji lines for date, time, venue and tickets, then his hashtags).
- `lib/social/postiz.ts` sends it to Postiz's public API as type `draft`, one per connected channel.
- `app/api/social-drafts/route.ts` is the Sanity webhook that ties the two together.
- `infra/postiz/` holds the Docker setup for the server.

Networks covered are Facebook, Instagram, LinkedIn, X and YouTube. Postiz only offers a draft for the channels that are connected in it.

## Install Postiz on the M1

You run these steps yourself on the M1. Docker Desktop (or OrbStack) must be installed and running.

1. Copy the folder to the server and enter it.

   ```sh
   git clone https://github.com/Freddy-Nader/mns.git ~/mns
   cd ~/mns/infra/postiz
   cp .env.example .env
   ```

2. Publish the machine with Tailscale Funnel, which gives a free https address without a domain. Funnel must be allowed for the device in the Tailscale admin console under Access controls.

   ```sh
   tailscale funnel --bg 4007
   tailscale funnel status
   ```

   The status shows an address like `https://m1.<tailnet>.ts.net`. Put it in `.env` as `MAIN_URL` and `FRONTEND_URL`, and the same address plus `/api` as `NEXT_PUBLIC_BACKEND_URL`.

3. Fill `JWT_SECRET` and `POSTGRES_PASSWORD` in `.env`, each with the output of `openssl rand -hex 32`.

4. Start it.

   ```sh
   docker compose up -d
   docker compose logs -f postiz
   ```

   Wait until the log stops moving, then open the Funnel address in a browser.

5. Create Mauricio's account there. Then set `DISABLE_REGISTRATION=true` in `.env` and run `docker compose up -d` again, so nobody else can sign up.

## Connect the networks

Each network needs a free developer app, because Postiz signs in to it on Mauricio's behalf. The callback address of every app is the Funnel address plus `/integrations/social/<name>`, for example `https://m1.<tailnet>.ts.net/integrations/social/linkedin`. Put each app's keys in `.env`, run `docker compose up -d`, and press Add channel in Postiz while signed in as Mauricio.

- **Facebook and Instagram** use one Meta app at https://developers.facebook.com/apps (callback names `facebook` and `instagram`). Instagram must be a professional account linked to his Facebook page. For an Instagram account on its own, the keys go in `INSTAGRAM_APP_ID` and `INSTAGRAM_APP_SECRET` (callback name `instagram-standalone`).
- **LinkedIn** uses an app at https://www.linkedin.com/developers/apps with the products "Sign In with LinkedIn using OpenID Connect" and "Share on LinkedIn".
- **YouTube** uses a Google Cloud project at https://console.cloud.google.com with the YouTube Data API v3 turned on and an OAuth client of type web application.
- **X** uses an app at https://developer.x.com. Check X's current price for API access before making it, and skip X if it costs money.

Postiz's own docs, with a guide per network, are at https://docs.postiz.com.

## Connect the site to Postiz

1. In Postiz, open Settings, then Public API, and copy the API key.
2. In the Vercel project `mns`, add these Production env vars, then redeploy.
   - `POSTIZ_API_URL`, the Funnel address plus `/api`, for example `https://m1.<tailnet>.ts.net/api`.
   - `POSTIZ_API_KEY`, the key from step 1.
   - `SOCIAL_DRAFTS_SECRET`, a new value from `openssl rand -hex 32`.
3. At https://www.sanity.io/manage, under API, then Webhooks, add a second webhook with these settings.
   - URL https://mauricionader.vercel.app/api/social-drafts, or the final domain once there is one.
   - Dataset `production`.
   - Trigger on create only.
   - Filter `_type == "fecha"`.
   - Projection `{_id, dia, hora, tipo, titulo, tituloEn, detalle, detalleEn, recinto, acceso}`.
   - Drafts off, so only a published date fires it.
   - HTTP header `x-drafts-secret`, with the value of `SOCIAL_DRAFTS_SECRET`.

## Check it

Publish a test date in the Studio. Within a few seconds every connected channel in Postiz shows a draft for it. Delete the test date and the drafts afterwards.

If no draft appears, open the webhook's delivery log in Sanity. The route answers 401 for a wrong secret, 503 when the Postiz env vars are missing, and 502 with Postiz's own error when Postiz refused the drafts or could not be reached, for example because the M1 was off.

## Not done yet

- Drafts only come from new dates. New scores and programmes do not make drafts yet.
- Postiz has an AI writer, but it needs an OpenAI key, so it is left off.
- When the M1 is off, the webhook fails and that date gets no drafts. Sanity retries a failed delivery for a while. If the M1 stays off longer, write that date's posts in Postiz by hand.
