# Contributing

```sh
npm install
npm run typecheck
npm test
npm run examples   # renders examples/*.png
node scripts/mockups.ts   # renders the README chat mockups from examples/
node scripts/bench.ts 20  # latency per template
```

Use synthetic data in examples and tests. Keep rendering offline: no fetch, no system fonts.
