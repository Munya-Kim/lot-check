# Lot Check roadmap

Live app: https://munya-kim.github.io/lot-check/ (GitHub Pages from `main` of Munya-Kim/lot-check)

## The one goal (never lose this)
A person scans a VIN barcode or types a vehicle, and quickly sees the **average asking price of that
vehicle on Facebook Marketplace**, so they know what to pay. Everything else supports that.

## House rules for every update
- Small, safe improvements. Never break: VIN scan, typed search, Marketplace price pull, the
  7-day local storage (keys `lotcheck.cars.v1`, `lotcheck.settings.v1` must stay readable).
- Data stays on the device (localStorage). No backend, no accounts, no analytics.
- The Apify key is only ever sent in an `Authorization: Bearer` header to api.apify.com. Never in a
  URL, never committed, never printed.
- Don't spend Apify credit to test. Test with mock listings in localStorage.
- Bump `CACHE` in `sw.js` on every release so phones pick up the update.
- Plain wording on screen; big tap targets; works one-handed on a phone.
- Both modes keep working: Dealer auction (run list, lot #, "Bid up to") and Private seller ("Offer up to").

## Backlog (top = next)
1. Option to exclude hybrids / other trims automatically (e.g. Camry Hybrid counted in a Camry search).
2. Separate margin and fees per mode (private buyers have no auction fees).
3. Search radius setting for Marketplace.
4. Export saved cars as CSV / share one car's price summary.
5. Remember price history when a car is refreshed (did prices drop this week?).
6. Clearer offline / no-key states for first-time users (short setup guide on first open).

## Changelog
- 2026-12-07 Test key now shows Apify's reason and a safe preview (start, end, length) of the saved key, to spot wrong or pasted-wrong keys.
- 2026-12-07 Fix: a shortened or badly pasted Apify key caused a TypeError on phones; the key is now cleaned and checked, with a plain message.
- 2026-12-07 Average (mean) price shown under Low / Median / High, with a note when a few prices skew it.
- 2026-12-07 Private seller mode (Settings > Buying from).
- 2026-12-07 Mileage-adjusted price, price-vs-miles chart, miles from run list.
- 2026-12-06 Year filter in Marketplace search, duplicate listings collapsed.
- 2026-12-06 First release: VIN scan, Apify Marketplace pull, run list, 7-day storage.
