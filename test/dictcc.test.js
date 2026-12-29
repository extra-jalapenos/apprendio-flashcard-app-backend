import { describe, it } from "node:test"
import assert from "node:assert/strict"
import { getSuggestions } from "../src/domain/dictcc.js"

// These tests call dict.cc for real, so they need network access
// and can fail if dict.cc changes its page layout or is down.
const expectations = [
	{ language: "ru", expected: "Привет!" },
	{ language: "en", expected: "Hello!" },
	{ language: "fr", expected: "Salut !" }
]

describe("dict.cc suggestions for \"Hallo\" (from German)", () => {
	for (const { language, expected } of expectations) {
		it(`translates to ${language}`, async () => {
			const { translations } = await getSuggestions("Hallo", "de", language)

			assert.ok(translations.length > 0, "expected at least one translation")
			for (const { source, target } of translations) {
				assert.equal(typeof source, "string")
				assert.equal(typeof target, "string")
				assert.ok(source && target, "source and target must not be empty")
			}
			assert.ok(
				translations.some(({ source }) => source.startsWith("Hallo")),
				"expected the source side to be the German word"
			)
			assert.ok(
				translations.some(({ target }) => target === expected),
				`expected a translation "${expected}", got: ${translations.map(({ target }) => target).join(", ")}`
			)
		})
	}
})
