// Languages offered in the language menu. Safe to import from browser code.
// `speech` is the voice the read-aloud feature asks the device for. Versions written in English
// letters (Hinglish and friends) are read with an Indian-English voice, which every phone and
// laptop has and which pronounces Roman-script Indian words far better than a native voice does.
export const LANGUAGES = [
  { code: 'en', label: 'English', native: 'English', speech: 'en-US', htmlLang: 'en', romanized: false },
  { code: 'hi', label: 'Hindi', native: 'हिन्दी', speech: 'hi-IN', htmlLang: 'hi', romanized: false },
  { code: 'mr', label: 'Marathi', native: 'मराठी', speech: 'mr-IN', htmlLang: 'mr', romanized: false },
  { code: 'ta', label: 'Tamil', native: 'தமிழ்', speech: 'ta-IN', htmlLang: 'ta', romanized: false },
  { code: 'hinglish', label: 'Hinglish', native: 'Hinglish', speech: 'en-IN', htmlLang: 'hi-Latn', romanized: true },
  { code: 'ta-en', label: 'Tamil in English', native: 'Tamil in English', speech: 'en-IN', htmlLang: 'ta-Latn', romanized: true },
  { code: 'mr-en', label: 'Marathi in English', native: 'Marathi in English', speech: 'en-IN', htmlLang: 'mr-Latn', romanized: true },
  { code: 'kn', label: 'Kannada', native: 'ಕನ್ನಡ', speech: 'kn-IN', htmlLang: 'kn', romanized: false },
  { code: 'kn-en', label: 'Kannada in English', native: 'Kannada in English', speech: 'en-IN', htmlLang: 'kn-Latn', romanized: true },
  { code: 'te', label: 'Telugu', native: 'తెలుగు', speech: 'te-IN', htmlLang: 'te', romanized: false },
  { code: 'te-en', label: 'Telugu in English', native: 'Telugu in English', speech: 'en-IN', htmlLang: 'te-Latn', romanized: true },
  { code: 'de', label: 'German', native: 'Deutsch', speech: 'de-DE', htmlLang: 'de', romanized: false },
  { code: 'fr', label: 'French', native: 'Français', speech: 'fr-FR', htmlLang: 'fr', romanized: false },
] as const

export type LanguageCode = (typeof LANGUAGES)[number]['code']

/** How each language is described to the translation model. */
export const TRANSLATION_TARGETS: Record<string, string> = {
  hi: 'Hindi, written in Devanagari script',
  mr: 'Marathi, written in Devanagari script',
  ta: 'Tamil, written in Tamil script',
  kn: 'Kannada, written in Kannada script',
  te: 'Telugu, written in Telugu script',
  de: 'German',
  fr: 'French',
  hinglish:
    'Hinglish: Hindi written in the English (Roman) alphabet, exactly how people type it in WhatsApp, for example "Mujhse call book karein". Use common English words where Indians naturally do. Never use Devanagari script',
  'ta-en':
    'Tamil written in the English (Roman) alphabet, exactly how people type Tamil in chats (Tanglish), for example "Ennoda profile paarunga". Use common English words where Tamil speakers naturally do. Never use Tamil script',
  'mr-en':
    'Marathi written in the English (Roman) alphabet, exactly how people type Marathi in chats, for example "Majhya kaamabaddal vichara". Use common English words where Marathi speakers naturally do. Never use Devanagari script',
  'te-en':
    'Telugu written in the English (Roman) alphabet, exactly how people type Telugu in chats, for example "Naa pani gurinchi adagandi". Use common English words where Telugu speakers naturally do. Never use Telugu script',
  'kn-en':
    'Kannada written in the English (Roman) alphabet, exactly how people type Kannada in chats, for example "Nanna kelasada bagge keli". Use common English words where Kannada speakers naturally do. Never use Kannada script',
}
