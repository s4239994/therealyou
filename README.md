# TheRealYOU

**Phone down. Head up.** A study app for students who have every study tool in the world and still can't lock in.

Live: **https://s4239994.github.io/therealyou/**

## Why

The problem usually isn't a missing study technique. It's the phone. TheRealYOU turns a study session into an event: you pick your mission, choose who's still allowed to reach you, walk in to your own song, and only get your reward when the timer hits zero.

## What it does

| | |
|---|---|
| 🔒 **Lock-in timer** | Pick 25 min to 4 h. Full-screen focus mode keeps the screen awake and counts every time you leave the tab ("escapes"). |
| 📞 **Gatekeepers** | Choose the people who can still reach you during the session. |
| 🎧 **Walk-in song** | One track before you start: search free full-length music (Audius) or paste a YouTube link. |
| ☕ **Breaks, your call** | On long sessions you can be offered breaks. Take them or keep going; the clock pauses while you rest. |
| 🏆 **Rewards** | Finish and unlock free time plus what you chose: manga (MangaDex), music (Audius), hype edits, or plain phone time. Quit early and you get nothing. |
| ⚡ **Hype Room** | *Hype music*: reel edit audios, aura-farming phonk, motivational speeches, and motivational songs in 10 languages (English, Hindi, Urdu, Punjabi, Arabic, Spanish, Portuguese, French, Turkish, Korean), played through YouTube's official player in a mini player that keeps going while you study. *Reels*: your favourite motivation reels (Instagram, YouTube Shorts, TikTok) through their official embeds. |
| 👥 **Squad** | Study with friends (invite links) or find people studying the same subject or at the same uni. Members see each other's live timers. While you're in a session you get 1–10 texts an hour (set by the squad); after it ends, chat is unlimited. The limit is enforced in the database, not the browser. |
| 📱 **Android lockdown** | The Android app ([download](https://github.com/s4239994/therealyou/releases/download/android-latest/TheRealYOU.apk)) blocks every other app for the session (usage access + a full-screen LOCKED IN overlay), lets only your gatekeepers' calls ring (call screening; everyone else becomes a missed call), silences notifications with Do Not Disturb and restores your settings afterwards. One question per session: lock other apps, yes or no. |
| 🎨 **Themes** | Aura (default), Midnight Ocean, Kawaii. |

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # unit tests (timer, breaks, streaks, link parsing)
npm run build
```

No API keys are needed for solo mode. Progress is saved in your browser.

### Squad backend (Supabase)

```bash
cp .env.example .env.local      # fill in your project URL and anon key
supabase link --project-ref <ref>
supabase db push                # applies supabase/migrations
```

Enable **Anonymous sign-ins** under Auth → Providers so people can jump in without an email. Database tests run the real migration in PGlite (`npm test`), so no Docker is needed.

### Android app

CI builds, unit-tests, signs and publishes the APK on every push to `main`. To build locally (needs the Android SDK and JDK 21):

```bash
npm run build && npx cap sync android
cd android && ./gradlew assembleDebug
```

Native code lives in `android/app/src/main/java/com/s4239994/therealyou/`: `LockdownPlugin` (JS bridge), `LockdownService` (app blocking), `GatekeeperScreeningService` (calls) and `LockdownState` (shared state + Do Not Disturb).

## Roadmap

- ~~**Phase 2: Squad.**~~ Live.
- **Phase 3: Android app.** Built and published as an APK (see above). Real-device testing in progress.
- **iOS.** Needs Apple's Family Controls entitlement for Screen Time app blocking.

## Built with

React 19, TypeScript, Vite, Capacitor 9 (Android, native Java plugin), Tailwind CSS 4, and animated components from [React Bits](https://reactbits.dev) (Aurora, Lightning, Particles, GlitchText, DecryptedText, RotatingText, ShinyText, StarBorder, ElectricBorder, ClickSpark, Magnet, CountUp). Realtime squads on [Supabase](https://supabase.com). Music from the [Audius API](https://docs.audius.org), manga from the [MangaDex API](https://api.mangadex.org/docs/).

## License

MIT
