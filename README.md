# Exploding Slon

An original online card game for two to five players. The host invites guests by link and starts the game. Players can reconnect to their seat after reloading.

Each player starts with five action cards and one Shelter. Play any number of action cards, then draw to finish your turn. The deck contains one fewer Stampede than players. Drawing a Stampede uses up a Shelter automatically and returns the hazard to the lower half of the deck. Players without Shelter are eliminated. The last player standing wins.

Scout lets you look ahead and change the order, Side Step ends your turn without drawing, and Drumbeat gives the next player two draws. Carousel mixes the top five cards, Trunk Trade swaps random cards, and Salvage recovers the latest eligible action from the discard pile.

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
