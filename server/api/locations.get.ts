import { promisify } from 'node:util'
import { gunzip } from 'node:zlib'
import { normalizePlaceName } from '~~/shared/utils/place-name'

const limit = 8
const decompress = promisify(gunzip)
let catalogue: Promise<string[]> | undefined

function loadCatalogue() {
  catalogue ??= (async () => {
    const compressed = await useStorage('assets:server').getItemRaw<Uint8Array>('geonames.tsv.gz')
    if (!compressed) throw new Error('Missing GeoNames catalogue')
    return (await decompress(compressed)).toString('utf8').split('\n')
  })().catch((error: unknown) => {
    catalogue = undefined
    throw error
  })
  return catalogue
}

export default defineEventHandler(async (event) => {
  const { q } = getQuery(event)
  if (typeof q !== 'string' || q.length > 100) return { results: [] }

  const query = normalizePlaceName(q)
  if (query.length < 2) return { results: [] }

  const terms = query.split(' ')
  // The catalogue is ordered by population. Rank name matches ahead of regional matches.
  const matches: [string[], string[], string[], string[]] = [[], [], [], []]
  for (const row of await loadCatalogue()) {
    const searchEnd = row.indexOf('\t')
    const nameEnd = row.indexOf('\t', searchEnd + 1)
    const name = row.slice(searchEnd + 1, nameEnd)
    if (name === query) {
      matches[0].push(row)
      if (matches[0].length === limit) break
    } else if (name.startsWith(query)) {
      if (matches[1].length < limit) matches[1].push(row)
    } else if (name.includes(query)) {
      if (matches[2].length < limit) matches[2].push(row)
    } else if (matches[3].length < limit) {
      const search = row.slice(0, searchEnd)
      if (terms.every((term) => search.includes(term))) matches[3].push(row)
    }
  }

  return {
    results: matches
      .flat()
      .slice(0, limit)
      .map((row) => {
        const [, , id, city, province, country, lat, lng, timezone] = row.split('\t')
        return { id, city, province, country, lat: Number(lat), lng: Number(lng), timezone }
      }),
  }
})
