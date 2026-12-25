# Home and Fuel Calculator

What your home and your journeys cost: electricity, power cuts, paint and fuel.

## How to use
1. **Electricity:** choose your appliances from the list or add your own, and type the price of one unit (kWh) from your bill or meter receipt. You see the cost of each one and which uses the most. You can also see how many days prepaid units will last, whether a new appliance is worth its price, and whether your list agrees with your meter.
2. **Power cuts:** tick what must keep running and type the hours without power. You see which generator you need and what it costs to run, and which inverter, batteries and solar panels do the same job.
3. **Paint:** add your rooms, and the can sizes and prices in the shop. The app finds the cheapest mix of cans. Walls and ceilings are counted separately, because they usually get different paint.
4. **Journey:** distance, what the car uses and the price of fuel. Share the cost between people, add tolls, or compare it with bus or train fares. You can also work out what your car really uses.

Numbers can be sums: `3000+500`. Watts can be typed as `60`, `1.5 kW` or `1 hp`.

## How it counts
- A month is 365 ÷ 12 days. Appliances that switch themselves on and off count only for the part of the time they really run.
- **Generator:** everything on at once with 25% to spare, or with the largest motor starting (three times its watts), whichever is more; 1 kVA gives 0.8 kW. Then the next usual size.
- **Fuel an hour** is a rough estimate from the size and the average load, unless you type your own number. Measure it: generators differ a lot.
- **Batteries:** half of the charge is used for lead, 80% for lithium, and 10% is lost in the inverter.
- **Solar:** about 40% is taken off the panels' power for losses, heat and dust.
- "Paid for itself" compares with the running cost of the generator only. It leaves out the price of the generator, new batteries after some years, and what solar saves on your normal bill.

## Limits
- The watts of usual appliances are common values, not measurements. The label on yours is better, and a plug-in meter better still.
- Two price steps at most, and no prices that change with the time of day.
- Sizes of generators, inverters, batteries and panels are for planning. An electrician must check the wiring, the fuses and what each motor needs to start.
- Paint only: no tiles or wallpaper.
- Up to 100 appliances and 60 rooms, saved in this browser. Save a backup to keep them safe.
- In English only for now.

**Never run a generator indoors, on a closed balcony or near windows.** Its exhaust gas has no smell and kills.

## Privacy
Everything is worked out on your device. The app makes no network requests with your data.

## Files
`logic.js` has all the sums; `starters.js` the usual appliances; `words.js` every word shown. `keep.js`, `money.js` and `sheets.js` are shared with other apps. No outside libraries.
