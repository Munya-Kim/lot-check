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

Pictures while the Browser pane is hidden come out grey. Worked on 2026-12-26: headless Edge (`msedge --headless --screenshot --user-data-dir=<temp folder>`) on
a throwaway page holding the test page in 320px and 375px iframes.

## Backlog (top = next)
1. Testing: a tiny test page (built from index.html + app.js with a localStorage shim) could live in a
   `tests/` folder so each run doesn't rebuild it by hand.
2. No signal: pages from a Wi-Fi sign-in screen or an error reply can be saved over the offline copy of the app (`sw.js` stores every
   reply). Store only good ones.
3. Retry button: with many cars, ask for a second tap when the cost is over about $5.

## Looked into, not building
- 2026-12-25 Search radius setting: it would do nothing. memo23's `radiusKm` docs say Facebook's logged-out search
  ignores the radius (5 km and 805 km return the same listings); the official actor has no radius input, only the URL.
  memo23 can drop far listings afterwards (`preciseLocation`, `locationResultsMode`), but that needs a paid test
  (maybe fewer listings, maybe extra page fees), so only try it if the owner reports far-away listings.

## UI/UX backlog (Wednesday design run, most useful first)
1. Saved list at 320px, auction mode: lot + miles + VIN ending needs about 168px and has 129px, so the VIN ending ("…A12345") drops to a third line. Fine at 375px. Low value: looked at on 2027-01-02, every fix means hiding miles, the VIN ending or the "avg" label.

## Needs owner decision
- 2026-12-28 Orange numbers in light mode are hard to read in bright sun: the average on white is 3.3:1 and "Worth about"
  on grey is 2.7:1 (goal 4.5:1). Use a darker orange for numbers only, in light mode? Buttons and logo stay as they are.

## Owner decisions (settled, don't ask again)
- 2026-12-24 The big number is the average, but the bid / offer limit stays based on the miles-adjusted price, or the
  median when miles can't be used. Do not base it on the average.

## Changelog
- 2027-01-02 UI: the note under "Bid up to" / "Offer up to" now only says how the limit is worked out ("The 112k mi price minus 20% and $800 fees"), usually one line instead of two or three. The listing count is already above the average and the left-out listings are explained under the price scale. No calculation changed.
- 2027-01-01 UI: in the listings, a title's tap area is now at least 44px tall (one-line titles were 20px), so it is easier to open a listing; rows are the same height as before. Miles there ("64k mi") no longer split over two lines. "Open Apify's key page" in the setup guide is 2px taller for the same reason. No calculation changed.
- 2027-01-01 "Retry 3 failed cars (~$0.56)" button above the Saved list: one tap tries again every car left without a price by a failed VIN lookup, a failed pull or closing the app mid-pull. Skips cars that Marketplace had no listings for, and hides while pulls are running. No calculation changed.
- 2027-01-01 "Export list to spreadsheet" button under the Saved list: a CSV of every saved car (lot, vehicle, VIN, miles, average, low / median / high, similar-miles price, bid or offer limit, your max, decision, notes, pull date). Phones open the share menu, computers save the file. It includes your limit and notes, so it is for you, not the seller.
- 2027-01-01 Testing note: the preview server still can't be approved unattended. Worked: throwaway page outside the repo (storage shim with mock cars, stubbed `fetch`, app.js inlined) run in headless Edge with `--dump-dom` for results and `--screenshot` for pictures.
- 2026-12-31 UI: numbers no longer break in the middle on a car's page: "112,450 mi" and "now ▼ $900 lower" each stay on one line. In Settings, the chosen text is no longer cut off in "Buying from", "Scraper" and "Other versions in results" (shorter option texts); what "Hide" leaves out is now a small note under that box. No calculation changed.
- 2026-12-30 UI: the grey hint text in empty boxes ("VIN or 2019 Kia Rio", "optional", "Prices: 18500 21k") is easier to read in sun: contrast went from 3.8:1 to 5.3:1 in light mode and from 4.0:1 to 6.9:1 in dark. The blue button now says "Open Marketplace" and fits on one line (it took 2 or 3); only a never-pulled car at 320px still needs 2. Its blue is slightly darker so the white text is clearer. No calculation changed.
- 2026-12-29 UI: Saved list: a car never pulled now says "no price" with a small "not pulled" under it (same layout as failed pulls), so long names get more room ("Mercedes-Benz Sprinter 2500 Cargo…" at 320px instead of "Mercedes-Benz Sprinter…"). On a car that was never pulled, the Pull prices button has an orange outline, so it stands out next to the blue Facebook button. No calculation changed.
- 2026-12-28 UI: hint texts are no longer cut off on narrow phones: "VIN or 2019 Kia Rio" in the search box and "Prices: 18500 21k" in the add-by-hand box. Saved list: the VIN ending ("…A12345") stays in one piece instead of splitting over two lines. No calculation changed.
- 2026-12-28 First-time guide: until the Apify key and Marketplace city are set, a short two-step card shows what is missing, with a button that jumps to the right box in Settings. A saved car with no price now says why (needs a key, needs a city, or tap Pull prices), and the Saved list says "not pulled yet" instead of a dash.
- 2026-12-28 Fix: if a VIN was saved without its model (no signal, or the VIN service was down), pulling prices searched only "2018 Ford" and averaged every Ford. The pull now looks the model up first and drops prices from such a search; if the lookup still fails it says so and doesn't spend Apify credit. The average formula is unchanged.
- 2026-12-27 UI: the miles panel keeps "Worth about $X at 85k mi" and folds the rest (typical miles, $ per 10k miles, chart) under "How miles change the price", so Share, listings, Refresh and Buy / Maybe / Pass are about 200px closer. Once opened it stays open from car to car until you close the app. Saved list: a failed pull says "no price, tap to see why" instead of "error", and long names stop at 2 lines. Screen readers now announce saved cars as buttons, and pull progress and errors. No calculation changed.
- 2026-12-26 UI: the price buttons and "See listings" are now one section, closed until tapped, so Refresh, notes and Buy / Maybe / Pass are about 630px closer on a car with 24 listings. Inside, tap a price to count it or leave it out, tap the title to open the listing. It opens by itself when nothing matches or all prices were added by hand. "24 listings pulled 1 h ago" is a small line instead of a box. Sections that open now show an arrow. No calculation changed.
- 2026-12-25 UI: in dark mode the chosen Buy / Maybe / Pass button now has dark text (white on light green / amber / red was hard to read). Price chips are 44px tall instead of 36px, so they are easier to hit. No calculation changed.
- 2026-12-25 "Share this price" button under the miles panel: opens the phone's share menu (or copies the text) with the average, low / median / high, similar-miles price and pull date. Leaves out the bid / offer limit, your max, notes and VIN, since it may go to the seller.
- 2026-12-25 Saved list shows a small down / up arrow next to the average when it moved since the last pull. No calculation changed.
- 2026-12-23 UI: the average asking price is now the one big number, with "Bid up to" / "Offer up to" right under it (it used to sit below the miles panel and chart, off screen). Low / Median / High moved to a smaller row below, which also stops the prices overlapping on narrow phones. The Saved list shows the same average, labelled "avg". No calculation changed.
- 2026-12-21 One line under the prices says what isn't counted and why ("Not counted: 2 Raptors, 1 duplicate, 1 under $1,000").
- 2026-12-21 Refresh remembers the previous pull: under the average, "Last pull 3 d ago: average $24,300 of 7 · now ▼ $650 lower". Up to 5 past pulls kept per car (new optional fields `hist`, `pulledAt`; old saved cars still load).
- 2026-12-21 Testing note: the "lotcheck" preview server still can't be approved on unattended runs, and the Browser pane now blocks script files loaded from a file page. Worked: build a throwaway `_test.html` with the localStorage shim + app.js inlined, open it, delete it before committing.
- 2026-12-18 Other versions hidden from the average (Settings > Other versions in results, on by default): hybrid, plug-in, EV, AMG (not "AMG Line"), Hellcat, SRT, Raptor, TRX, Shelby, Z06, Nismo, STI, Type R, TRD Pro listings are crossed out unless this car is one. Tap a crossed-out price to count it; that choice sticks. "Electric seats/windows" no longer counts as an EV. VIN decode keeps NHTSA's electrification level as a tag (hybrids saved before this may hide hybrid listings: re-scan them).
- 2026-12-18 Margin and fees kept separately for Dealer auction and Private seller ("Repairs + costs" in private). Private starts as a copy of the auction values, saved once.
- 2026-12-07 Test key now shows Apify's reason and a safe preview (start, end, length) of the saved key, to spot wrong or pasted-wrong keys.
- 2026-12-07 Fix: a shortened or badly pasted Apify key caused a TypeError on phones; the key is now cleaned and checked, with a plain message.
- 2026-12-07 Average (mean) price shown under Low / Median / High, with a note when a few prices skew it.
- 2026-12-07 Private seller mode (Settings > Buying from).
- 2026-12-07 Mileage-adjusted price, price-vs-miles chart, miles from run list.
- 2026-12-06 Year filter in Marketplace search, duplicate listings collapsed.
- 2026-12-06 First release: VIN scan, Apify Marketplace pull, run list, 7-day storage.
