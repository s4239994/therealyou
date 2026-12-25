// Hype music, played through YouTube's official embedded player (YouTube handles the licensing).
// Every playlist id here was checked to exist and be public (via YouTube oEmbed) on 2026-12-26.

export interface HypeList {
  id: string
  title: string
  by: string
  count: number
}

export interface Vibe {
  id: string
  icon: string
  name: string
  blurb: string
  lists: HypeList[]
}

/** Language-free vibes: the sounds behind reels and edits. */
export const VIBES: Vibe[] = [
  {
    id: 'edits',
    icon: '🎬',
    name: 'Edit audios',
    blurb: 'The songs behind the reels',
    lists: [
      { id: 'PLA_WG03JmbTDfU1JqJA1NgOCHwcRoWPV6', title: 'Best edit audios', by: 'Lola', count: 200 },
      { id: 'PLvafA5XpvVk3VctsPY-7ERzIL3SVody1z', title: 'Desi edit audios', by: 'LNYCAMS', count: 22 },
    ],
  },
  {
    id: 'aura',
    icon: '😈',
    name: 'Aura farming',
    blurb: 'Aggressive phonk. Pure villain arc.',
    lists: [
      { id: 'PL9VHhdMNRvjUFsoa4EoodnHmyQxHN5W8M', title: 'Gym phonk · aura farming', by: 'Prisma Music Group', count: 97 },
      { id: 'PLHg022HMFzFD-nkvIPvCqli4EXG7W0dnj', title: 'Brazilian phonk', by: 'MusicPlaylist LIT', count: 100 },
      { id: 'PLVCvQe8bm6NzEEC8yxtbS00lg8dYKHs5-', title: 'Aggressive phonk for training', by: 'Beby Beby', count: 21 },
    ],
  },
  {
    id: 'speeches',
    icon: '🎤',
    name: 'Speeches',
    blurb: 'Words that hit like a movie scene',
    lists: [
      { id: 'PLr5CENbugJAhEMuUWD115WiNANni5VcZJ', title: 'Best motivational speeches', by: 'Motiversity', count: 138 },
      { id: 'PLTFCM8gfGxuFIbamBMhi_TihiCs9zDP3A', title: 'Best of Fearless Motivation', by: 'Team Fearless', count: 76 },
      { id: 'PLEVvPitlDZa_eOgGuoeYjwNShcYy3zOpP', title: 'Motivational speeches in Hindi', by: 'Sonu Sharma', count: 259 },
    ],
  },
]

/** Motivational songs by language. */
export const LANGUAGES: { id: string; name: string; native: string; lists: HypeList[] }[] = [
  {
    id: 'en',
    name: 'English',
    native: 'English',
    lists: [
      { id: 'PLJQrUSvEtfTjRsUq6tbDCZ1g7cRP2gy9n', title: 'Never give up · inspiring songs', by: 'Fearless Soul', count: 233 },
      { id: 'PLhXQhpqBNAYsiwGQ6e4rxgbQ0gGVfKZ2u', title: 'Top 20 motivational songs', by: 'Your Music Depot', count: 20 },
    ],
  },
  {
    id: 'hi',
    name: 'Hindi',
    native: 'हिन्दी',
    lists: [
      { id: 'PL4taEUw-UM8QZ7NiTUm2mEpzia2ulckpi', title: 'Best Indian motivational hits', by: 'Akshat Mansinghka', count: 24 },
      { id: 'PLWd4gmX2j6dOUpWveHdipQ-vqlPX1A0f1', title: 'Motivational & workout songs', by: 'Kashyap Makadia', count: 18 },
    ],
  },
  {
    id: 'ur',
    name: 'Urdu',
    native: 'اردو',
    lists: [
      { id: 'PLmFGSqo8ZKxTjj9k7_q2RR4PQFAdwWZ3s', title: 'Urdu nasheeds for the grind', by: 'Ghafir Samad', count: 25 },
      { id: 'PLdmvwyBhD_Ysaqt-CnxCrenL_S1jd2klS', title: 'Greatest Pakistani songs', by: 'Redlist Beat Pulse', count: 40 },
    ],
  },
  {
    id: 'pa',
    name: 'Punjabi',
    native: 'ਪੰਜਾਬੀ',
    lists: [
      { id: 'PL7r2IzffQarQdfgFdvubFEPvFlIMgfwnK', title: 'Motivational Punjabi songs', by: 'Spiceup Records', count: 74 },
      { id: 'PLtbXMBo8vkctjlzltAwNvvIW3KQs1WZNE', title: 'Punjabi motivational', by: 'Tajinder Singh', count: 10 },
    ],
  },
  {
    id: 'ar',
    name: 'Arabic',
    native: 'العربية',
    lists: [
      { id: 'PLe3Ql-q7J4Nwv6pmR4X9-ObCYWW3yhZXA', title: 'أغاني حماسية', by: 'ahmed meto', count: 42 },
      { id: 'PLzdzpWBqmZ6Ud2HJeELrCBTyOe9enBRtP', title: 'Arabic nasheeds (no music)', by: 'The PerfectServe', count: 30 },
      { id: 'PLcvtbbo54K1YoE1OzTB3nxrgMNg3pHq9V', title: 'أغاني تحفيزية', by: 'عزالدين الشويخ', count: 10 },
    ],
  },
  {
    id: 'es',
    name: 'Spanish',
    native: 'Español',
    lists: [
      { id: 'PLar0gUcrS11hr8WwEDYNMg88X_FNJF50Z', title: 'Canciones motivadoras', by: 'Planeta Musik', count: 18 },
      { id: 'PLoQhLV2HOiiX8h2Gf3uJc9JxXz_o4cl1e', title: 'Para comerse el mundo', by: 'Eme Tube', count: 8 },
    ],
  },
  {
    id: 'pt',
    name: 'Portuguese',
    native: 'Português',
    lists: [{ id: 'PLGBKsNyGY-aezEK0hlKS6sn8gewH6y5k2', title: 'Brazilian funk', by: 'Zombr3x', count: 40 }],
  },
  {
    id: 'fr',
    name: 'French',
    native: 'Français',
    lists: [{ id: 'PLN6QJkqfNO2XSsjjyuslIi8Du29u799I1', title: 'Musique de motivation', by: 'H5 Motivation', count: 32 }],
  },
  {
    id: 'tr',
    name: 'Turkish',
    native: 'Türkçe',
    lists: [
      { id: 'PLkP7iK2Lx4gRveYU3rxd84y7pTNlrPvqm', title: 'Motive eden şarkılar', by: 'Artemis', count: 62 },
      { id: 'PLhScUzAeZHzt6tSnUZSjfWP303mg2pBj4', title: 'Spor phonk', by: 'Surse: Africa', count: 50 },
    ],
  },
  {
    id: 'ko',
    name: 'Korean',
    native: '한국어',
    lists: [
      { id: 'PLHmZ6rNwZbOprwBTMks3fmME6aPdXkWHs', title: 'K-pop gym playlist', by: 'Jonnyquest13', count: 33 },
      { id: 'PLReTvQXZpNrhI9NeK74GKypJI2DbDL2WL', title: 'K-pop workout', by: 'Jisoo Bun', count: 30 },
    ],
  },
]
