import * as cheerio from "cheerio"

const TIMEOUT_MS = 8000
const MAX_SUGGESTIONS = 20
const CACHE_TTL_MS = 60 * 60 * 1000
const CACHE_MAX_ENTRIES = 500
const USER_AGENT = "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:128.0) Gecko/20100101 Firefox/128.0"

const SUPPORTED_LANGUAGES = ["de", "en", "fr", "ru"]

const cache = new Map()

export class DictccError extends Error {}

// dict.cc only serves pairs where one side is German or English
export const isSupportedPair = (originLanguage, targetLanguage) => {
	if (!SUPPORTED_LANGUAGES.includes(originLanguage) || !SUPPORTED_LANGUAGES.includes(targetLanguage)) return false
	if (originLanguage === targetLanguage) return false
	return [originLanguage, targetLanguage].some(language => language === "de" || language === "en")
}

// dict.cc always shows the same column order for a pair, whichever way you search:
// German on the right, English left of it, any other language on the far left
const columnRank = (language) => language === "de" ? 2 : language === "en" ? 1 : 0

const cellText = ($, cell) => {
	const clone = $(cell).clone()
	// the vote counter dict.cc floats to the right of each entry
	clone.find("div").remove()
	return clone.text().replace(/\[[^\]]*\]/g, "").replace(/\s+/g, " ").trim()
}

export const parseEntries = (html, originLanguage, targetLanguage) => {
	const $ = cheerio.load(html)
	const cells = $("td.td7nl").map((_, cell) => cellText($, cell)).get()
	const originIsLeft = columnRank(originLanguage) < columnRank(targetLanguage)

	const entries = []
	for (let i = 0; i + 1 < cells.length; i += 2) {
		const [left, right] = [cells[i], cells[i + 1]]
		const [source, target] = originIsLeft ? [left, right] : [right, left]
		if (source && target) entries.push({ source, target })
	}
	return entries
}

const fetchPage = async (originLanguage, targetLanguage, word) => {
	const url = `https://${originLanguage}${targetLanguage}.dict.cc/?s=${encodeURIComponent(word)}`
	let response
	try {
		response = await fetch(url, {
			headers: { "User-Agent": USER_AGENT },
			signal: AbortSignal.timeout(TIMEOUT_MS)
		})
	} catch (error) {
		throw new DictccError(`could not reach dict.cc: ${error.message}`)
	}
	if (!response.ok) {
		throw new DictccError(`dict.cc responded with status ${response.status}`)
	}
	try {
		return await response.text()
	} catch (error) {
		throw new DictccError(`could not read dict.cc response: ${error.message}`)
	}
}

export const getSuggestions = async (word, originLanguage, targetLanguage) => {
	const key = [originLanguage, targetLanguage, word.toLowerCase()].join(":")
	const entry = cache.get(key)
	if (entry && entry.expires > Date.now()) return entry.value

	const html = await fetchPage(originLanguage, targetLanguage, word)
	const value = { translations: parseEntries(html, originLanguage, targetLanguage).slice(0, MAX_SUGGESTIONS) }

	if (cache.size >= CACHE_MAX_ENTRIES) {
		// Map keeps insertion order, so the first key is the oldest
		cache.delete(cache.keys().next().value)
	}
	cache.set(key, { value, expires: Date.now() + CACHE_TTL_MS })
	return value
}
