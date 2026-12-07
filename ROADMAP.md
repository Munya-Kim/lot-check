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
1. Show the **average (mean)** next to the median, labelled clearly, so "average price" is literal.
2. Option to exclude hybrids / other trims automatically (e.g. Camry Hybrid counted in a Camry search).
3. Separate margin and fees per mode (private buyers have no auction fees).
4. Search radius setting for Marketplace.
5. Export saved cars as CSV / share one car's price summary.
6. Remember price history when a car is refreshed (did prices drop this week?).
7. Clearer offline / no-key states for first-time users (short setup guide on first open).

## Changelog
- 2026-12-07 Private seller mode (Settings > Buying from).
- 2026-12-07 Mileage-adjusted price, price-vs-miles chart, miles from run list.
- 2026-12-06 Year filter in Marketplace search, duplicate listings collapsed.
- 2026-12-06 First release: VIN scan, Apify Marketplace pull, run list, 7-day storage.
