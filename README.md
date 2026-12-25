# myTraining

A personal training app in Norwegian for the iPhone home screen: animated exercises, routines, a guided workout, a log for Garmin and scale numbers, and statistics. It works offline, and everything stays on the phone.

## Develop
```
npm install
npm run dev        # start locally
npm test           # rules and calculations
npm run e2e        # whole flows in a browser (BROWSER=webkit for Safari's engine)
npm run build      # type check and build to dist/
```

## Where things are
- `src/domain`: exercises, routines, workout, statistics and backup, without any screens
- `src/figure`: the animated figure. An exercise is a few key poses, and elbows and knees are worked out from where hands and feet are.
- `src/screens`: the screens
- `src/db.ts`: storage on the phone (IndexedDB)

## Publish
`.github/workflows/deploy.yml` publishes `main` to GitHub Pages once the repository is public and Pages is set to "GitHub Actions" in the repository settings.
