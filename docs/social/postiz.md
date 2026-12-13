# Social drafts with Postiz

When Mauricio publishes a new date in the Studio, the site writes one ready-to-edit post per network and puts it in Postiz as a draft. Postiz is a free, open-source social scheduler. Nothing is posted by itself, because Mauricio opens Postiz, edits each draft, attaches a picture and posts it.

The pieces are these.

- `lib/social/drafts.ts` writes the text, in Spanish for Mexico and in English when the venue is abroad, in his own style (emoji lines for date, time, venue and tickets, then his hashtags).
- `lib/social/postiz.ts` sends it to Postiz's public API as type `draft`, one per connected channel.
- `app/api/social-drafts/route.ts` is the Sanity webhook that ties the two together.
- `infra/postiz/` holds everything Postiz needs to run, as one Docker Compose file and one `.env`.

Networks covered are Facebook, Instagram, LinkedIn, X and YouTube. Postiz only makes a draft for the channels that are connected in it.

## How it stays movable

Postiz is not tied to one machine. It runs the same on the M1 later, on a rented server now, or on any other host with Docker, and moving it later is a copy of three files.

- **One folder.** `infra/postiz/docker-compose.yml` and its `.env` are the whole setup. No step installs anything on the host except Docker.
- **One address that never changes.** Postiz lives at a fixed name such as `https://postiz.alfredonader.com`. A Cloudflare tunnel, which runs inside the same Compose file, connects that name to whichever host runs it. The tunnel only makes outgoing connections, so the host needs no open port and no fixed IP, and a home machine works as well as a server.
- **One link to the site.** The site only knows `POSTIZ_API_URL` and `POSTIZ_API_KEY` in Vercel. Because the address stays the same, a move changes nothing in Vercel, in the Sanity webhook or in the networks' developer apps.
- **Two pieces of data.** Mauricio's account, channels and drafts live in the Postgres database, and his pictures live in the uploads volume. Those two are what a move copies.

In the rest of this file, `POSTIZ_ADDRESS` means that fixed address, with no slash at the end. The examples use `https://postiz.alfredonader.com`, because alfredonader.com is already meant for subdomains like this one. Pick it once, because every network's developer app stores it.

## Where to run it

Postiz needs at least 2 CPUs, 2 GB of memory and 20 GB of disk, and recommends 4 CPUs and 8 GB (https://docs.postiz.com/installation/system-requirements). Elasticsearch and Temporal use most of that memory, so 4 GB is the realistic floor. The image runs on Intel and on ARM.

| Host | Cost | Fit |
| --- | --- | --- |
| The shared Oracle server with Coolify (current plan, Dec 12) | Free | The same Oracle server as the websiter backend, at 2 CPUs and 12 GB, made with the websiter guide `docs/deploy/coolify.md` in https://github.com/Freddy-Nader/websiter/pull/36. Steps in "Run Postiz on the shared Coolify server". |
| The M1, later | Free | Waits for the Dash plan for the M1. Moving there later is the "Move to another host" section below. |
| Oracle Cloud Always Free, ARM | Free | Up to 2 CPUs and 12 GB of memory with 200 GB of disk, which is more than enough (https://docs.oracle.com/en-us/iaas/Content/FreeTier/resourceref.htm). Sign-up needs a card to check identity, free ARM capacity is sometimes sold out in a region, and Oracle takes back a free server that stays idle for 7 days. Steps in "Make the Oracle server". |
| Hetzner Cloud CX33 or CAX21 | About 9 to 11 euros a month | 4 CPUs and 8 GB. The plan page showed every plan as unavailable on 2026-12-11, so check https://www.hetzner.com/cloud/cost-optimized first. |
| Railway | Paid by use | It has a Postiz template with Temporal, but it does not use this Compose file, so it does not move the same way. |

Any of these runs the steps below without changes.

## Setup, in order

Freddy does every step below by hand. Allow about two hours, most of it in the developer sites of each network. Mauricio has to be next to you for the network sign-ins, because Postiz signs in to his accounts, not yours.

"The host" means the machine that runs Postiz. Run the host commands in a shell on it, for example over `ssh`.

### Run Postiz on the shared Coolify server

Use this section when Postiz shares the Oracle server with the websiter backend. It replaces "Get a host with Docker", "Make the Oracle server", "Make the tunnel" and "Get the files onto the host and fill in the settings". Then go on with "Start Postiz and create Mauricio's account" from its step 3.

The server keeps all 12 GB here, not the 8 GB that "Make the Oracle server" picks, because Postiz and the websiter backend together stay above Oracle's 20% idle line on 12 GB.

The button names in Coolify below come from Coolify's docs at https://coolify.io/docs/knowledge-base/docker/compose and were not checked on a real Coolify screen.

1. Make the server and install Coolify with the websiter guide, up to the point where Coolify's dashboard opens.
2. In Coolify, open the project, press New Resource, and pick Docker Compose from a public Git repository.
3. Fill it like this and press Continue.

   | Field | Value |
   | --- | --- |
   | Repository URL | `https://github.com/Freddy-Nader/mns` |
   | Branch | `feat/social-drafts` (`master` once PR 18 is merged) |
   | Base Directory | `/infra/postiz` |
   | Docker Compose Location | `/docker-compose.yml` |

4. Open Environment Variables. Coolify lists every variable from the file. Make two secrets on your own computer by running `openssl rand -hex 32` twice, then set these and leave the rest empty for now.

   | Variable | Value |
   | --- | --- |
   | `MAIN_URL` | `POSTIZ_ADDRESS` |
   | `FRONTEND_URL` | `POSTIZ_ADDRESS` |
   | `NEXT_PUBLIC_BACKEND_URL` | `POSTIZ_ADDRESS/api` |
   | `JWT_SECRET` | first secret |
   | `POSTGRES_PASSWORD` | second secret |

5. Make Postiz reachable at `POSTIZ_ADDRESS` the same way the websiter guide makes the backend reachable. If that guide uses Coolify's own domains, set the domain of the `postiz` service to `POSTIZ_ADDRESS` with `:5000` at the end, for example `https://postiz.alfredonader.com:5000`, and delete the `cloudflared` service from the resource. If it uses a Cloudflare tunnel, add a public hostname `postiz` on that tunnel pointing to `http://postiz:5000`, and also delete the `cloudflared` service.
6. Press Deploy and wait until every service shows as running.
7. Keep a copy of the variables in your password manager, because a move needs them.

Later steps in this file say "paste into `.env`" and "run `docker compose up -d`". On Coolify that means paste into the resource's Environment Variables and press Redeploy.

### Get a host with Docker

If the host is Oracle Cloud, skip this section and do "Make the Oracle server" below instead, because it already installs Docker.

1. Get the host from the "Where to run it" table and open a shell on it.
2. Check if Docker is there.

   ```sh
   docker compose version
   ```

3. If that fails, install Docker. On a Linux server run this.

   ```sh
   curl -fsSL https://get.docker.com | sudo sh
   sudo usermod -aG docker "$USER"
   ```

   Then log out and back in. On a Mac, install OrbStack instead with `brew install --cask orbstack`, open it once with `open -a OrbStack`, and turn on "Start at login" in its Settings.

4. Run `docker compose version` again. It prints a version number.

### Make the Oracle server

This makes the free Oracle Cloud server that runs Postiz. It takes about 30 minutes when Oracle has free capacity. The server needs no open port, because the tunnel only dials out.

**Create the account**

1. Open https://signup.cloud.oracle.com and sign up with your email. The form asks for your phone and a card. The card only checks your identity, and that step is yours to do.
2. When it asks for the Home Region, pick Mexico Central (Queretaro) or Mexico Northeast (Monterrey). The free server can only live in the home region, and you can never change it later.
3. Wait for the email that says the account is ready, then sign in at https://cloud.oracle.com.

**Make an ssh key, if you have none**

On your own computer, check for a key.

```sh
ls ~/.ssh/id_ed25519.pub
```

If it says "No such file", make one and press Enter at every question.

```sh
ssh-keygen -t ed25519
```

**Create the server**

1. In the Oracle console, open the menu at the top left, then Compute, then Instances, then Create instance.
2. Name it `postiz`.
3. Under "Image and shape" press Edit.
4. Press Change image, pick Canonical Ubuntu, pick version 24.04, and press Select image.
5. Press Change shape, pick Virtual machine, then Ampere, then tick `VM.Standard.A1.Flex`. Set Number of OCPUs to `2` and Amount of memory to `8` GB. Press Select shape. The label under it must say "Always Free-eligible".
6. Under Networking leave "Create new virtual cloud network" and "Create new public subnet" as they are, and check that "Assign a public IPv4 address" is on.
7. Under "Add SSH keys" pick "Paste public keys". On your own computer run this, copy the one line it prints, and paste it in the box.

   ```sh
   cat ~/.ssh/id_ed25519.pub
   ```

8. Under Boot volume tick "Specify a custom boot volume size" and type `100`.
9. Press Create. After a minute or two the state turns to Running. Copy the "Public IP address" from the instance page.

Why 8 GB and not the full 12. Oracle takes back a free server that looks idle for 7 days, which means its processor, network and memory all stay under 20% of what it has. Postiz needs a few GB, so its memory use stays clearer of that line on 8 GB than on 12. After Postiz has run for a day, run `free -h` on the server and check that the "used" number is above 1.6 GB, which is 20% of 8 GB.

**If Oracle says "Out of host capacity"**

That means Oracle has no free ARM servers left in your region at that moment. Nothing was created and nothing is charged.

1. Wait an hour and press Create again. Free capacity frees up during the day, so it often works within a few tries.
2. If the shape page shows more than one availability domain, try each one.
3. If it still fails after a day, try `1` OCPU and `6` GB, which is still enough for Postiz.
4. Oracle also says that upgrading the account to Pay As You Go gives access to more capacity, and free resources stay free after the upgrade. That puts the card on file for anything above the free limits, so it is a decision for you, not a step.

**Connect and prepare it**

1. On your own computer, connect with the address you copied. Type `yes` the first time it asks.

   ```sh
   ssh ubuntu@PUBLIC_IP
   ```

2. On the server, install Docker and let the `ubuntu` user run it.

   ```sh
   curl -fsSL https://get.docker.com | sudo sh
   sudo usermod -aG docker ubuntu
   exit
   ```

3. Connect again with the same `ssh` command and check it.

   ```sh
   docker compose version
   ```

   It prints a version number, so the server is ready. Go on with "Make the tunnel".

4. Optional, so you can type `ssh postiz` from now on. On your own computer run this, with the real address.

   ```sh
   printf 'Host postiz\n  HostName PUBLIC_IP\n  User ubuntu\n' >> ~/.ssh/config
   ```

### Make the tunnel

1. Open https://dash.cloudflare.com and check that alfredonader.com is listed with status Active. If it is missing, press Add a domain, and change the nameservers at Spaceship to the two Cloudflare shows. Wait until Cloudflare says Active.
2. Open https://one.dash.cloudflare.com, then Networks, then Tunnels, then Create a tunnel.
3. Pick Cloudflared, name it `postiz`, and press Save tunnel.
4. Under "Choose your environment" pick Docker. The page shows a command that ends in a long token after `--token`. Copy only that token and keep it. Do not run the command.
5. Press Next. Under Public hostnames fill Subdomain `postiz`, Domain `alfredonader.com`, Type `HTTP`, URL `postiz:5000`. Press Save tunnel.

The tunnel shows as Down until Postiz starts in the next steps.

### Get the files onto the host and fill in the settings

1. On the host, clone the repo and create the settings file.

   ```sh
   git clone https://github.com/Freddy-Nader/mns.git ~/mns
   cd ~/mns
   git checkout feat/social-drafts
   cd infra/postiz
   cp .env.example .env
   ```

   Once PR 18 is merged, use `git checkout master` instead.

2. Make two random secrets. Run this twice and keep both outputs.

   ```sh
   openssl rand -hex 32
   ```

3. Open the settings file with `nano .env` and change these lines. Save with Control+O, Enter, then leave with Control+X.

   ```
   MAIN_URL=POSTIZ_ADDRESS
   FRONTEND_URL=POSTIZ_ADDRESS
   NEXT_PUBLIC_BACKEND_URL=POSTIZ_ADDRESS/api
   TUNNEL_TOKEN=<the token from the tunnel>
   JWT_SECRET=<first secret>
   POSTGRES_PASSWORD=<second secret>
   ```

   Write the real address in place of `POSTIZ_ADDRESS`, for example `https://postiz.alfredonader.com` and `https://postiz.alfredonader.com/api`.

4. Keep a copy of `.env` in your password manager. It holds every secret, and a move needs it.

### Start Postiz and create Mauricio's account

1. On the host, in `~/mns/infra/postiz`, start everything.

   ```sh
   docker compose up -d
   docker compose logs -f postiz
   ```

   The first start downloads about 2 GB and takes several minutes. When the log stops moving, press Control+C. That only stops the log, not Postiz.

2. Open https://one.dash.cloudflare.com, then Networks, then Tunnels. The `postiz` tunnel shows as Healthy.
3. Open `POSTIZ_ADDRESS` in a browser. Press Sign up and create the account with Mauricio's email and a password he keeps.
4. Close sign-ups so nobody else can join. Run `nano .env`, change `DISABLE_REGISTRATION=false` to `DISABLE_REGISTRATION=true`, save, and restart.

   ```sh
   docker compose up -d
   ```

### Make the developer apps

Each network needs a free developer app so that Postiz can sign in to Mauricio's account. Each app gives two keys. Paste them into `.env` on the host as you go, and run `docker compose up -d` once at the end.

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
5. Open App settings, then Basic. Copy App ID and App secret into `.env`.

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

On the host, in `~/mns/infra/postiz`, run this once all the keys are in `.env`. Then save the new `.env` in your password manager again.

```sh
docker compose up -d
```

### Connect Mauricio's accounts in Postiz

1. Open `POSTIZ_ADDRESS` and sign in as Mauricio.
2. Press Add channel. Pick Facebook, sign in, and choose his page. Repeat for Instagram, LinkedIn (pick LinkedIn Page if the posts should go on his page, LinkedIn for his profile) and YouTube.
3. Open Settings, then Public API, and copy the API key. You need it in the next section.

### Connect the site to Postiz

1. Make one more secret on your own computer and keep it.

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

If no draft appears, open the webhook in Sanity and read its delivery log. The site answers 401 when the secret in Sanity and Vercel differ, 503 when a Vercel value is missing, and 502 with Postiz's own error when Postiz refused the drafts or could not be reached, for example because the host was off.

## Move to another host

A move copies the database and the pictures, then starts the same folder on the new host. The address, the API key and every developer app stay the same, so nothing changes in Vercel, Sanity or the networks. Do it when Mauricio has no post scheduled for the next hour, because scheduled jobs that are already waiting stay on the old host.

1. Get the new host ready with "Get a host with Docker".
2. On the new host, get the files, then put the saved `.env` from your password manager in `~/mns/infra/postiz/.env`.

   ```sh
   git clone https://github.com/Freddy-Nader/mns.git ~/mns
   cd ~/mns/infra/postiz
   nano .env
   ```

3. On the old host, in `~/mns/infra/postiz`, stop Postiz and the tunnel, then export the database and the pictures.

   ```sh
   docker compose stop postiz cloudflared
   docker compose exec -T postiz-postgres pg_dump -U postiz postiz > postiz.sql
   docker run --rm -v postiz_postiz-uploads:/uploads -v "$PWD":/backup alpine tar czf /backup/uploads.tgz -C /uploads .
   ```

4. Copy the two files to the new host. Run this on the old host, with the new host's ssh name in place of `NEWHOST`.

   ```sh
   scp postiz.sql uploads.tgz NEWHOST:~/mns/infra/postiz/
   ```

5. On the new host, in `~/mns/infra/postiz`, start the database, load both files, then start everything.

   ```sh
   docker compose up -d postiz-postgres
   docker compose exec -T postiz-postgres psql -U postiz postiz < postiz.sql
   docker run --rm -v postiz_postiz-uploads:/uploads -v "$PWD":/backup alpine tar xzf /backup/uploads.tgz -C /uploads
   docker compose up -d
   ```

   If `psql` says the database is still starting, wait ten seconds and run that line again.

6. Open `POSTIZ_ADDRESS`, sign in as Mauricio, and check that his channels and drafts are there. Then do "Check it".
7. On the old host, in `~/mns/infra/postiz`, remove the old copy.

   ```sh
   docker compose down
   rm postiz.sql uploads.tgz
   ```

   Run `docker compose down -v` instead only once you are sure the new host works, because `-v` deletes the old data for good.

## Not done yet

- Drafts only come from new dates. New scores and programmes do not make drafts yet.
- Postiz has an AI writer, but it needs an OpenAI key, so it is left off.
- When the host is off, the webhook fails and that date gets no drafts. Sanity retries a failed delivery for a while. If the host stays off longer, write that date's posts in Postiz by hand.
- There is no automatic backup yet. Until there is, run the export in step 3 of "Move to another host" now and then and keep the two files somewhere safe.
- When Postiz moves to the M1, the M1 plan in the kb runs public services as the separate `sites` user, so clone the repo in that user's home there.
