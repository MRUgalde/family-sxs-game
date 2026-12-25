# Release checks

Run all of these before anything is pushed to `main`. Copy this folder next to a `node_modules` that has
`playwright-core`, `@sparticuz/chromium` and `three` (boot.mjs reads three from /home/user/work/node_modules/three),
then run each with `ROOT=<path to this repo>`:

- `node roadblock.mjs`: no solid object sits across the road on any run.
- `node finishall.mjs`: the test autopilot finishes every run; also check the times rise in unlock order.
- `node ftreg.mjs`: first-time family setup works with no errors.
- `node tut.mjs`: the training drive and Trail License work.
