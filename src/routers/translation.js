import { Router } from "express"
import { checkToken } from "../middleware/auth.js"
import { getTranslationSuggestions } from "../controllers/translation.js"

const router = new Router()
router.get("/", checkToken, getTranslationSuggestions)

export default router
