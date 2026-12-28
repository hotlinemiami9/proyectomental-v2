import { readFileSync, writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { normalizePlaceName } from '../shared/utils/place-name.ts'

const [citiesFile, admin1File, admin2File] = process.argv.slice(2)
if (!citiesFile || !admin1File || !admin2File) {
  throw new Error(
    'Usage: node scripts/import-geonames.mjs cities500.txt admin1CodesASCII.txt admin2Codes.txt',
  )
}

function readDivisionNames(file) {
  return new Map(
    readFileSync(file, 'utf8')
      .trimEnd()
      .split('\n')
      .map((row) => row.split('\t').slice(0, 2)),
  )
}

const admin1 = readDivisionNames(admin1File)
const admin2 = readDivisionNames(admin2File)
const spanishCountries = new Intl.DisplayNames(['es'], { type: 'region' })
const englishCountries = new Intl.DisplayNames(['en'], { type: 'region' })
const countries = new Map()
const places = []

for (const row of readFileSync(citiesFile, 'utf8').trimEnd().split('\n')) {
  const values = row.split('\t')
  const [id, city, ascii, , lat, lng, featureClass, , countryCode, , region, district] = values
  const timezone = values[17]
  if (featureClass !== 'P' || city.length < 2 || city.length > 100 || !timezone || !countryCode)
    continue
  if (!countries.has(countryCode)) {
    countries.set(countryCode, [spanishCountries.of(countryCode), englishCountries.of(countryCode)])
  }
  const [country, englishCountry] = countries.get(countryCode)
  const regionName = admin1.get(`${countryCode}.${region}`) ?? ''
  const districtName = admin2.get(`${countryCode}.${region}.${district}`) ?? ''
  const province = (
    countryCode === 'ES' ? districtName || regionName : regionName || districtName
  ).slice(0, 100)
  const name = normalizePlaceName(city)
  const search = normalizePlaceName(
    `${city} ${ascii} ${regionName} ${districtName} ${country} ${englishCountry}`,
  )
  places.push({
    population: Number(values[14]),
    line: [search, name, id, city, province, country, lat, lng, timezone].join('\t'),
  })
}

places.sort((a, b) => b.population - a.population)
writeFileSync(
  new URL('../server/assets/geonames.tsv.gz', import.meta.url),
  gzipSync(places.map((place) => place.line).join('\n')),
)
console.log(`${places.length} populated places imported.`)
