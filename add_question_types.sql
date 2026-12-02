-- Aggiunge il formato strutturato alle domande dei deck esistenti.
ALTER TABLE public.questions
    ADD COLUMN IF NOT EXISTS question_data JSONB;
