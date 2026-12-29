# Squeeze Your Kegels, the app

An installable web app: 12 original songs, three difficulty levels, a daily three-song set, streaks, and a Stripe subscription. One song is free, there is no trial.

- `public/`: the app. `app.js` is the app, `songs.js` the charts (made by `tools/build_charts.py`), `engine.js` the drawing.
- `songs/`: the audio. It is served through the API, so locked songs cannot be opened without a subscription.
- `lib/core.js`: the server. Stripe is the only record of who paid, so there is no database.
- `api/index.js` and `vercel.json`: Vercel. `server.js`: any other Node 18+ host.

## Launch on Vercel

1. New Project, import this repository, set **Root Directory** to `kegel-app`. Leave the build settings alone.
2. Add environment variables: `STRIPE_SECRET_KEY`, `APP_URL` (the full https address), `SUPPORT_EMAIL`, `LEGAL_NAME` (who is selling; shown in the terms). Checkout stays closed until all four are set.
3. Start with a Stripe **test** key. Open `/api/health`: it should say `"ok": true`. Subscribe with card 4242 4242 4242 4242, play a locked song, then cancel from Settings.
4. Swap in the live key and redeploy. No products, prices or webhooks need setting up in Stripe.

Prices are `PRICE_MONTH_CENTS` (499) and `PRICE_YEAR_CENTS` (1499). Changing them affects new subscribers only.

## Tests

`npm test` runs the payment checks against a stand-in Stripe, then drives the app in a phone-sized browser (needs Playwright).
