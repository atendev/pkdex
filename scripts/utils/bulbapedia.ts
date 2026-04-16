import * as cheerio from 'cheerio'
import { Element } from 'domhandler'


const BULBAPEDIA_API = 'https://bulbapedia.bulbagarden.net/w/api.php'

const toBulbapediaTitle = (name: string): string => {
  // e.g. "Mr. Mime" → "Mr._Mime"
  return name.replace(/\s+/g, '_')
}

export const fetchBulbapediaEvolutionSection = async (pokemonPageTitle: string): Promise<string | null> => {
  // Step 1: find the Evolution data section index
  const sectionsUrl = new URL(BULBAPEDIA_API)
  sectionsUrl.searchParams.set('action', 'parse')
  sectionsUrl.searchParams.set('page', `${toBulbapediaTitle(pokemonPageTitle)}_(Pokémon)`) // disambiguate from moves/items etc with the same name
  sectionsUrl.searchParams.set('prop', 'sections')
  sectionsUrl.searchParams.set('format', 'json')
  sectionsUrl.searchParams.set('origin', '*')

  const sectionsRes = await fetch(sectionsUrl, {
    headers: { 'User-Agent': 'pkdex (https://github.com/atendev/pkdex)' }
  })
  const sectionsData: any = await sectionsRes.json()

  const sections: Array<{ index: string; line: string }> = sectionsData.parse?.sections ?? []
  const evoSection = sections.find(s => s.line === 'Evolution data')
  if (!evoSection) return null

  // Step 2: fetch that section's HTML
  const textUrl = new URL(BULBAPEDIA_API)
  textUrl.searchParams.set('action', 'parse')
  textUrl.searchParams.set('page', `${toBulbapediaTitle(pokemonPageTitle)}_(Pokémon)`)
  textUrl.searchParams.set('prop', 'text')
  textUrl.searchParams.set('section', evoSection.index)
  textUrl.searchParams.set('format', 'json')
  textUrl.searchParams.set('origin', '*')

  const textRes = await fetch(textUrl, {
    headers: { 'User-Agent': 'pkdex (https://github.com/atendev/pkdex)' }
  })
  const textData: any = await textRes.json()

  return textData.parse?.text?.['*'] ?? null
}


// Map Bulbapedia form labels → slug suffixes
const FORM_SUFFIX_MAP: Record<string, string> = {
  'alolan form': 'alola',
  'galarian form': 'galar',
  'hisuian form': 'hisui',
  'paldean form': 'paldea',
  'white-striped form': 'white-striped',
  'red-striped form': 'red-striped',
  'blue-striped form': 'blue-striped',
  'male': 'male',
  'female': 'female',
  'white-striped': 'white-striped',
  'red-striped': 'red-striped',
  'blue-striped': 'blue-striped',
}

const toSlug = (name: string, form: string): string => {
  const base = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-+$/, '')
  const formKey = form.toLowerCase().trim()
  const suffix = FORM_SUFFIX_MAP[formKey]
  return suffix ? `${base}-${suffix}` : base
}

const parsePokemonCell = ($: cheerio.CheerioAPI, el: Element): { slug: string; name: string; form: string } => {
  // last td in the sub-table has the name + form label
  const td = $(el).find('tbody tr td').last()
  const name = td.find('a').first().text().trim()
  // first <small> is form label, second is type — we want the one that isn't a type badge
  const formSmall = td.find('small').filter((_, s) => !$(s).find('a[href*="type"]').length).first()
  const form = formSmall.text().trim()
  return { slug: toSlug(name, form), name, form }
}

const parseConditionCell = ($: cheerio.CheerioAPI, el: Element): string => {
  const clone = $(el).clone()
  clone.find('big').remove()                     // → inside <big> wrapper
  clone.find('sup.noexcerpt').remove()           // game badges (PE, BDSP, etc.)
  clone.find('span[typeof="mw:File"]').remove()  // item images (captured by parseItems)
  clone.find('br').replaceWith(' ')              // <br> → space

  return clone.text()
    .replace(/→/g, '')         // bare → text nodes
    .replace(/^\s*\+\s*/, '')  // leading + from item separators
    .replace(/\s+/g, ' ')
    .trim()
}

const parseGender = ($: cheerio.CheerioAPI, el: Element): 'male' | 'female' | undefined => {
  const srcs = $(el).find('img').map((_, img) => $(img).attr('src') ?? '').get()
  if (srcs.some(s => s.includes('Male_icon'))) return 'male'
  if (srcs.some(s => s.includes('Female_icon'))) return 'female'
  return undefined
}

const parseItems = ($: cheerio.CheerioAPI, el: Element): string[] => {
  return $(el).find('img[alt]')
    .map((_, img) => $(img).attr('alt') ?? '')
    .get()
    .filter(alt =>
      alt &&
      alt !== 'Rare Candy' &&    // level-up indicator, not a real held item
      !alt.includes('icon') &&   // gender icons
      !alt.includes('Moon')      // time icons
    )
}

export interface EvoStep {
  from: string
  to: string
  condition: string
  gender?: 'male' | 'female'
  items?: string[]
  note?: string
}

export interface FormChain {
  formLabel: string
  steps: EvoStep[]
  description?: string  // prose after h3
}

export function parseEvolutionSection(html: string): FormChain[] {
  const $ = cheerio.load(html)
  const results: FormChain[] = []

  const description = $('h3').first().next('p').text().trim() || undefined

  const h4s = $('h4')

  if (h4s.length === 0) {
    // no form splits — grab all outer tables directly
    const tables = $('div.mw-parser-output > table')
    const steps = parseOuterTables($, tables, undefined, description)
    if (steps.length) results.push({ formLabel: '', steps, description })
    return results
  }

  h4s.each((i, h4) => {
    const formLabel = $(h4).find('.mw-headline').text().trim()
    const noteEl = $(h4).next('p')
    const note = noteEl.length ? noteEl.text().trim() : undefined
    const tables = $(h4).nextUntil('h4', 'table')
    const steps = parseOuterTables($, tables, note, description)
    results.push({ formLabel, steps, description })
  })

  return results
}

const parseOuterTables = (
  $: cheerio.CheerioAPI,
  tables: cheerio.Cheerio<Element>,
  note: string | undefined,
  description?: string
): EvoStep[] => {
  const steps: EvoStep[] = []

  tables.each((ti, outerTable) => {
    let lastFrom: string | null = null  // carry across rowspan rows

    $(outerTable).find('> tbody > tr').each((ri, tr) => {
      const tds = $(tr).find('> td').toArray()
      const sequence: Array<{ type: 'pokemon' | 'condition'; el: Element }> = tds.map(td => ({
        type: $(td).find('table').length > 0 ? 'pokemon' : 'condition',
        el: td,
      }))


      // case 1: starts with pokemon — walk all triplets in the row
      if (sequence[0]?.type === 'pokemon') {
        for (let i = 0; i < sequence.length - 2; i += 2) {
          const curr = sequence[i]
          const cond = sequence[i + 1]
          const next = sequence[i + 2]

          if (curr?.type !== 'pokemon' || cond?.type !== 'condition' || next?.type !== 'pokemon') break

          const fromTable = $(curr.el).find('table').first()[0]
          const toTable = $(next.el).find('table').first()[0]
          const condEl = cond.el
          if (!fromTable || !toTable) continue

          const from = parsePokemonCell($, fromTable)
          const to = parsePokemonCell($, toTable)

          lastFrom = from.slug  // set once from the actual 'from' pokemon, never overwrite with 'to'

          const rawCondition = parseConditionCell($, condEl)

          steps.push({
            from: from.slug,
            to: to.slug,
            condition: rawCondition || description || '',
            gender: parseGender($, condEl),
            items: parseItems($, condEl),
            ...(note ? { note } : {}),
          })
        }
      }

      // case 2: starts with condition — rowspan row, reuse lastFrom
      else if (sequence[0]?.type === 'condition' && lastFrom) {
        const cond = sequence[0]
        const next = sequence[1]
        if (next?.type === 'pokemon') {
          const toTable = $(next.el).find('table').first()[0]
          const condEl = cond.el

          const rawCondition = parseConditionCell($, condEl)

          if (toTable && condEl) {
            steps.push({
              from: lastFrom,
              to: parsePokemonCell($, toTable).slug,
              condition: rawCondition || description || '',
              gender: parseGender($, condEl),
              items: parseItems($, condEl),
              ...(note ? { note } : {}),
            })
          }
        }
      }
    })
  })

  return steps
}
