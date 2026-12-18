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

## Testing when the local server can't start
Unattended runs can't approve the "lotcheck" preview server. Fallback used on 2026-12-18: open
index.html as a file in the Browser pane, replace `window.localStorage` with an in-memory object holding mock
data, then run app.js's code in the page and check a checksum of the pasted code against the file
(length + sum of charCode × (i mod 9973 + 1), mod 2147483647, over app.js with non-ASCII as \uXXXX).
The owner's real saved cars are never touched this way.

## Backlog (top = next)
1. Search radius setting for Marketplace.
2. Export saved cars as CSV / share one car's price summary.
3. Remember price history when a car is refreshed (did prices drop this week?).
4. Clearer offline / no-key states for first-time users (short setup guide on first open).
5. Say what was hidden in one line under the prices (e.g. "2 hybrids, 1 Raptor not counted"), so the
   owner can see at a glance why the average moved.

## Changelog
- 2026-12-18 Other versions hidden from the average (Settings > Other versions in results, on by default): hybrid, plug-in, EV, AMG (not "AMG Line"), Hellcat, SRT, Raptor, TRX, Shelby, Z06, Nismo, STI, Type R, TRD Pro listings are crossed out unless this car is one. Tap a crossed-out price to count it; that choice sticks. "Electric seats/windows" no longer counts as an EV. VIN decode keeps NHTSA's electrification level as a tag (hybrids saved before this may hide hybrid listings: re-scan them).
- 2026-12-18 Margin and fees kept separately for Dealer auction and Private seller ("Repairs + costs" in private). Private starts as a copy of the auction values, saved once.
- 2026-12-07 Test key now shows Apify's reason and a safe preview (start, end, length) of the saved key, to spot wrong or pasted-wrong keys.
- 2026-12-07 Fix: a shortened or badly pasted Apify key caused a TypeError on phones; the key is now cleaned and checked, with a plain message.
- 2026-12-07 Average (mean) price shown under Low / Median / High, with a note when a few prices skew it.
- 2026-12-07 Private seller mode (Settings > Buying from).
- 2026-12-07 Mileage-adjusted price, price-vs-miles chart, miles from run list.
- 2026-12-06 Year filter in Marketplace search, duplicate listings collapsed.
- 2026-12-06 First release: VIN scan, Apify Marketplace pull, run list, 7-day storage.
