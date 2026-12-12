# Social drafts with Postiz

When Mauricio publishes a new date in the Studio, the site writes one ready-to-edit post per network and puts it in Postiz as a draft. Postiz is a free, open-source social scheduler that runs on the M1 home server. Nothing is posted by itself, because Mauricio opens Postiz, edits each draft, attaches a picture and posts it.

The pieces are these.

- `lib/social/drafts.ts` writes the text, in Spanish for Mexico and in English when the venue is abroad, in his own style (emoji lines for date, time, venue and tickets, then his hashtags).
- `lib/social/postiz.ts` sends it to Postiz's public API as type `draft`, one per connected channel.
- `app/api/social-drafts/route.ts` is the Sanity webhook that ties the two together.
- `infra/postiz/` holds the Docker setup for the server.

Networks covered are Facebook, Instagram, LinkedIn, X and YouTube. Postiz only makes a draft for the channels that are connected in it.

## Setup, in order

Freddy does every step below by hand. They are written so each one can be followed without guessing. Allow about two hours, most of it in the developer sites of each network. Mauricio has to be next to you for the network sign-ins, because Postiz signs in to his accounts, not yours.

Run every command on the M4 unless the step says "on the M1". To get a shell on the M1, run `ssh m1` from the M4.

### Pick how the internet reaches Postiz

Vercel and the networks' sign-in pages must reach Postiz over https, so Postiz needs a public address. There are two ways. Pick one before you start, because the address goes into almost every later step. In the rest of this file, `POSTIZ_ADDRESS` means that address, with no slash at the end.

- **Cloudflare Tunnel on a subdomain of alfredonader.com (recommended).** It fits the M1 plan in the kb, where public things leave the M1 only through a Cloudflare tunnel and Tailscale stays private. It needs alfredonader.com to use Cloudflare for DNS. `POSTIZ_ADDRESS` becomes `https://postiz.alfredonader.com`.
- **Tailscale Funnel.** It needs no domain, but it makes the M1 itself public on the internet, which the M1 hardening plan avoids. `POSTIZ_ADDRESS` becomes the `https://m1.<your-tailnet>.ts.net` address that Funnel prints.

### Install Docker on the M1

Skip this if `docker version` already works on the M1.

1. Open Screen Sharing to the M1 from the M4 with `open vnc://m1` and sign in as `m1`.
2. In the Terminal of that Screen Sharing window, install OrbStack, which runs Docker and is lighter than Docker Desktop.

   ```sh
   brew install --cask orbstack
   open -a OrbStack
   ```

3. In the OrbStack window, accept the prompts until it shows "Running". In OrbStack's Settings, turn on "Start at login".
4. Check it from the M4.

   ```sh
   ssh m1 'docker version'
   ```

   You should see a "Server" block. OrbStack starts only after `m1` logs in, so after a reboot of the M1 you must log in once through Screen Sharing before Postiz comes back.

### Get the files onto the M1 and make the secrets

1. On the M1, clone the repo and create the settings file.

   ```sh
   ssh m1
   git clone https://github.com/Freddy-Nader/mns.git ~/mns
   cd ~/mns
   git checkout feat/social-drafts
   cd infra/postiz
   cp .env.example .env
   ```

   Once PR 18 is merged, use `git checkout master` instead.

2. Make two random secrets. Run this twice on the M1 and keep both outputs for the next step.

   ```sh
   openssl rand -hex 32
   ```

3. Open the settings file on the M1 with `nano .env` and change these lines. Save with Control+O, Enter, then leave with Control+X.

   ```
   MAIN_URL=POSTIZ_ADDRESS
   FRONTEND_URL=POSTIZ_ADDRESS
   NEXT_PUBLIC_BACKEND_URL=POSTIZ_ADDRESS/api
   JWT_SECRET=<first secret>
   POSTGRES_PASSWORD=<second secret>
   ```

   Write the real address in place of `POSTIZ_ADDRESS`, for example `https://postiz.alfredonader.com` and `https://postiz.alfredonader.com/api`.

### Make Postiz reachable

Do only the option you picked.

**Cloudflare Tunnel**

1. Open https://dash.cloudflare.com and check that alfredonader.com is listed under your account with status Active. If it is missing, add it first with Add a domain, and change the nameservers at Spaceship to the two Cloudflare shows. Wait until Cloudflare says Active.
2. Open https://one.dash.cloudflare.com, then Networks, then Tunnels, then Create a tunnel.
3. Pick Cloudflared, name it `postiz`, and press Save tunnel.
4. Under "Choose your environment" pick macOS. Copy the command that starts with `sudo cloudflared service install` and run it on the M1. It asks for the `m1` password.
5. Back in the browser, press Next. Under Public hostnames fill Subdomain `postiz`, Domain `alfredonader.com`, Type `HTTP`, URL `localhost:4007`. Press Save tunnel.
6. The tunnel list now shows `postiz` as Healthy.

**Tailscale Funnel**

1. Open https://login.tailscale.com/admin/acls/file and add this block inside the policy, next to the other top-level keys, then press Save.

   ```json
   "nodeAttrs": [
     {"target": ["autogroup:member"], "attr": ["funnel"]}
   ]
   ```

   If your policy already has a `nodeAttrs` list, add only the object inside it.

2. On the M1, start Funnel and read the address it prints.

   ```sh
   /Applications/Tailscale.app/Contents/MacOS/Tailscale funnel --bg 4007
   /Applications/Tailscale.app/Contents/MacOS/Tailscale funnel status
   ```

### Start Postiz and create Mauricio's account

1. On the M1, in `~/mns/infra/postiz`, start everything.

   ```sh
   docker compose up -d
   docker compose logs -f postiz
   ```

   The first start downloads about 2 GB and takes several minutes. When the log stops moving, press Control+C. That only stops the log, not Postiz.

2. Open `POSTIZ_ADDRESS` in a browser. Press Sign up and create the account with Mauricio's email and a password he keeps.
3. Close sign-ups so nobody else can join. On the M1, run `nano .env`, change `DISABLE_REGISTRATION=false` to `DISABLE_REGISTRATION=true`, save, and restart.

   ```sh
   docker compose up -d
   ```

### Make the developer apps

Each network needs a free developer app so that Postiz can sign in to Mauricio's account. Each app gives two keys. Paste them into `.env` on the M1 as you go, and run `docker compose up -d` once at the end.

Every app asks for a redirect or callback URL. Use `POSTIZ_ADDRESS/integrations/social/` followed by the name in the list below, for example `https://postiz.alfredonader.com/integrations/social/facebook`.

**Facebook and Instagram (one Meta app)**

Mauricio's Instagram must be a professional account (Creator or Business) linked to his Facebook page. Check it in the Instagram app under Settings, then Account type and tools.

1. Sign in at https://developers.facebook.com/apps with Mauricio's Facebook account, so his account is the app's admin. Accept the developer terms if asked. That step is his to accept.
2. Press Create app. Name it `Mauricio Nader Postiz`. For the use case pick "Other", then the app type "Business", then Create app.
3. On the app's dashboard, add the product "Facebook Login for Business". In its Settings, paste these two lines into Valid OAuth Redirect URIs and press Save changes.

   ```
   POSTIZ_ADDRESS/integrations/social/facebook
   POSTIZ_ADDRESS/integrations/social/instagram
   ```

4. Add the product "Instagram" too (the one that says "API setup with Facebook login").
5. Open App settings, then Basic. Copy App ID and App secret into `.env` on the M1.

   ```
   FACEBOOK_APP_ID=<App ID>
   FACEBOOK_APP_SECRET=<App secret>
   ```

6. While the app stays in Development mode it works for its own admins without Meta's review, which is all Mauricio needs. Do not switch it to Live.

**LinkedIn**

1. Sign in at https://www.linkedin.com/developers/apps with Mauricio's LinkedIn account and press Create app.
2. App name `Mauricio Nader Postiz`. The form needs a LinkedIn Page. Pick Mauricio's page, or create one for him at https://www.linkedin.com/company/setup/new if he has none. Upload any logo, tick the legal box, and press Create app. The legal box is his to tick.
3. Open the Products tab and press Request access on "Sign In with LinkedIn using OpenID Connect", "Share on LinkedIn" and "Community Management API". The last one asks for a short form and LinkedIn reviews it, which can take days. Postiz asks for page permissions too, so the sign-in fails until that review passes.
4. Open the Auth tab. Under Authorized redirect URLs for your app, add these two lines.

   ```
   POSTIZ_ADDRESS/integrations/social/linkedin
   POSTIZ_ADDRESS/integrations/social/linkedin-page
   ```

5. On the same tab copy Client ID and Primary Client Secret into `.env`.

   ```
   LINKEDIN_CLIENT_ID=<Client ID>
   LINKEDIN_CLIENT_SECRET=<Primary Client Secret>
   ```

**YouTube**

1. Sign in at https://console.cloud.google.com with the Google account that owns Mauricio's channel. Open the project menu at the top and press New project. Name it `mauricio-postiz` and press Create.
2. Open https://console.cloud.google.com/apis/library/youtube.googleapis.com with that project selected and press Enable.
3. Open https://console.cloud.google.com/auth/overview and press Get started. App name `Mauricio Nader Postiz`, support email Mauricio's. Audience External. Finish the form.
4. Under Audience press Publish app, so the sign-in does not expire every 7 days. Google warns that the app is not verified. That is fine, because only Mauricio uses it. When he signs in later he presses Advanced, then Go to Mauricio Nader Postiz.
5. Under Clients press Create client. Type Web application. Under Authorized redirect URIs add `POSTIZ_ADDRESS/integrations/social/youtube`. Press Create.
6. Copy Client ID and Client secret into `.env`.

   ```
   YOUTUBE_CLIENT_ID=<Client ID>
   YOUTUBE_CLIENT_SECRET=<Client secret>
   ```

**X**

X charges for most API use. Open https://developer.x.com and check the current price before you start. If it costs money, skip X and leave `X_API_KEY` empty. If it is free, create a project and an app, turn on User authentication with type "Web App" and permission "Read and write", set the callback to `POSTIZ_ADDRESS/integrations/social/x`, and copy the API Key and API Key Secret into `X_API_KEY` and `X_API_SECRET`.

**Load the keys**

On the M1, in `~/mns/infra/postiz`, run this once all the keys are in `.env`.

```sh
docker compose up -d
```

### Connect Mauricio's accounts in Postiz

1. Open `POSTIZ_ADDRESS` and sign in as Mauricio.
2. Press Add channel. Pick Facebook, sign in, and choose his page. Repeat for Instagram, LinkedIn (pick LinkedIn Page if the posts should go on his page, LinkedIn for his profile) and YouTube.
3. Open Settings, then Public API, and copy the API key. You need it in the next section.

### Connect the site to Postiz

1. Make one more secret on the M4 and keep it.

   ```sh
   openssl rand -hex 32
   ```

2. Open https://vercel.com/anader/mns/settings/environment-variables. Add these three, each with only Production ticked, and press Save after each.

   | Key | Value |
   | --- | --- |
   | `POSTIZ_API_URL` | `POSTIZ_ADDRESS/api` |
   | `POSTIZ_API_KEY` | the key from Postiz |
   | `SOCIAL_DRAFTS_SECRET` | the secret from step 1 |

3. Merge PR 18 at https://github.com/Freddy-Nader/mns/pull/18. The merge starts a new production deploy that reads the three values. If PR 18 was already merged, open https://vercel.com/anader/mns/deployments, open the menu on the latest Production deployment and press Redeploy.
4. Open https://www.sanity.io/manage, pick the project `8s0y5flb`, then API, then Webhooks, then Create webhook. Fill it like this and press Save.

   | Field | Value |
   | --- | --- |
   | Name | `Social drafts` |
   | URL | `https://mauricionader.vercel.app/api/social-drafts` (the new domain once there is one) |
   | Dataset | `production` |
   | Trigger on | Create only |
   | Filter | `_type == "fecha"` |
   | Projection | `{_id, dia, hora, tipo, titulo, tituloEn, detalle, detalleEn, recinto, acceso}` |
   | Status | Enabled |
   | HTTP method | POST |
   | HTTP headers | name `x-drafts-secret`, value the secret from step 1 |
   | Drafts | off |
   | Secret | leave empty |

### Check it

1. In the Studio, create and publish a test date in the future.
2. Within a few seconds, open the Postiz calendar. Every connected channel shows a draft for that date.
3. Delete the test date in the Studio and the drafts in Postiz.

If no draft appears, open the webhook in Sanity and read its delivery log. The site answers 401 when the secret in Sanity and Vercel differ, 503 when a Vercel value is missing, and 502 with Postiz's own error when Postiz refused the drafts or could not be reached, for example because the M1 was off or OrbStack was not running.

## Not done yet

- Drafts only come from new dates. New scores and programmes do not make drafts yet.
- Postiz has an AI writer, but it needs an OpenAI key, so it is left off.
- When the M1 is off, the webhook fails and that date gets no drafts. Sanity retries a failed delivery for a while. If the M1 stays off longer, write that date's posts in Postiz by hand.
- The M1 plan in the kb runs public services as the separate `sites` user. These steps run Postiz as `m1` to keep the first setup simple.
