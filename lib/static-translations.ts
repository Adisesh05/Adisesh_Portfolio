// Translations of the site's own text, generated once and checked, then kept in the repository (content/translations).
// They load instantly and never depend on a translation service. Text that is not in these files, such as anything
// added since they were generated, is translated live and remembered in the database.
type Table = Record<string, string>

const loaders: Record<string, () => Promise<{ default: Table }>> = {
  hi: () => import('@/content/translations/hi.json'),
  mr: () => import('@/content/translations/mr.json'),
  ta: () => import('@/content/translations/ta.json'),
  kn: () => import('@/content/translations/kn.json'),
  te: () => import('@/content/translations/te.json'),
  de: () => import('@/content/translations/de.json'),
  fr: () => import('@/content/translations/fr.json'),
  hinglish: () => import('@/content/translations/hinglish.json'),
  'ta-en': () => import('@/content/translations/ta-en.json'),
  'mr-en': () => import('@/content/translations/mr-en.json'),
  'kn-en': () => import('@/content/translations/kn-en.json'),
  'te-en': () => import('@/content/translations/te-en.json'),
}

const loaded = new Map<string, Table>()

export async function staticTable(lang: string): Promise<Table> {
  const have = loaded.get(lang)
  if (have) return have
  const load = loaders[lang]
  if (!load) return {}
  try {
    const table = (await load()).default
    loaded.set(lang, table)
    return table
  } catch {
    return {}
  }
}
