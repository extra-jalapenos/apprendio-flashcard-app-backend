import { getSuggestions, isSupportedPair, DictccError } from "../domain/dictcc.js"
import { constructDataResponse, constructMessageResponse } from "../helper/response.js"

const MAX_WORD_LENGTH = 100

export const getTranslationSuggestions = async (req, res) => {
	const word = typeof req.query.word === "string" ? req.query.word.trim() : ""
	const originLanguage = req.query.from
	const targetLanguage = req.query.to

	if (!word || word.length > MAX_WORD_LENGTH) {
		return constructMessageResponse(res, 400, `"word" is required and must be at most ${MAX_WORD_LENGTH} characters`)
	}
	if (!isSupportedPair(originLanguage, targetLanguage)) {
		return constructMessageResponse(res, 400, "unsupported language pair; supported: any of de, en, fr, ru where one side is de or en")
	}

	try {
		const suggestions = await getSuggestions(word, originLanguage, targetLanguage)
		if (suggestions.translations.length === 0) {
			return constructMessageResponse(res, 404, "no translations found")
		}
		console.log(suggestions)
		return constructDataResponse(res, 200, suggestions)
	} catch (error) {
		console.log("dictcc error", error.message)
		const message = error instanceof DictccError ? error.message : "translation service failed"
		return constructMessageResponse(res, 502, message)
	}
}
