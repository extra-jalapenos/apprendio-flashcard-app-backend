-- Trigram support for fast substring (ILIKE '%q%') search
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- CreateIndex
CREATE INDEX "Card_ownerId_idx" ON "Card"("ownerId");

-- CreateIndex
CREATE INDEX "Card_categoryId_idx" ON "Card"("categoryId");

-- Trigram GIN indexes (not expressible in schema.prisma)
CREATE INDEX "Card_prompt_trgm_idx" ON "Card" USING gin ("prompt" gin_trgm_ops);
CREATE INDEX "Card_answer_trgm_idx" ON "Card" USING gin ("answer" gin_trgm_ops);
CREATE INDEX "Card_hint_trgm_idx" ON "Card" USING gin ("hint" gin_trgm_ops);
