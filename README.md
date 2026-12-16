# Exploding Slon

An Angular game lobby for two to five players. The host invites guests by link and starts the game. Players can pass their turn and reconnect to their seat after reloading.

## Run locally

Use Node.js 24.15 or later in the Node.js 24 release line. Install dependencies, then run the room server and Angular in separate terminals.

```sh
npm ci
npm run rooms:dev
```

```sh
npm start
```

Open `http://localhost:4200/`. Use separate browser profiles or private windows to join the same room as different players.

## Deploy

Publish the room server to a Cloudflare Workers account with `npm run rooms:deploy`. Set the GitHub Actions repository variable `ROOM_API_URL` to the Worker’s HTTPS origin. GitHub Actions builds and publishes the Angular site on pushes to `main`.
