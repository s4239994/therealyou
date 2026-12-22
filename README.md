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
| ⚡ **Hype Room** | *Diva mode*: cinematic lines slamming in over lightning. *Legends*: your favourite motivation reels (Instagram, YouTube Shorts, TikTok) through their official embeds. |
| 🎨 **Themes** | Aura (default), Midnight Ocean, Kawaii. |

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # unit tests (timer, breaks, streaks, link parsing)
npm run build
```

No API keys needed. Progress is saved in your browser.

## Roadmap

- **Phase 2: Squad.** Accounts, inviting friends, matching with people studying the same subject or at the same uni. Chat is capped at 1–10 messages an hour during a session and unlimited after.
- **Phase 3: Phone app.** A Capacitor build for Android that actually blocks other apps and lets only your gatekeepers' calls through (Do Not Disturb with priority contacts), followed by iOS through Apple's Screen Time API. A website can't control your phone, so these need the installed app.

## Built with

React 19, TypeScript, Vite, Tailwind CSS 4, and animated components from [React Bits](https://reactbits.dev) (Aurora, Lightning, Particles, GlitchText, DecryptedText, RotatingText, ShinyText, StarBorder, ElectricBorder, ClickSpark, Magnet, CountUp). Music from the [Audius API](https://docs.audius.org), manga from the [MangaDex API](https://api.mangadex.org/docs/).

## License

MIT
