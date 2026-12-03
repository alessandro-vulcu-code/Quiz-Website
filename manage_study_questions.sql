-- Applicare dopo add_question_types.sql nel progetto di sviluppo.
-- Abilita la modifica della raccolta condivisa anche per il ruolo anon di Study Hub.
BEGIN;

CREATE OR REPLACE FUNCTION public.change_study_question(
    target_id uuid,
    target_deck_id uuid,
    expected_text text,
    expected_data jsonb,
    new_text text,
    new_data jsonb
)
RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
    IF new_text IS NULL AND new_data IS NULL THEN
        DELETE FROM public.questions
        WHERE id = target_id AND deck_id = target_deck_id
            AND question_text = expected_text AND question_data IS NOT DISTINCT FROM expected_data;
        RETURN FOUND;
    END IF;

    IF nullif(btrim(new_text), '') IS NULL OR jsonb_typeof(new_data) IS DISTINCT FROM 'object' THEN
        RETURN false;
    END IF;

    UPDATE public.questions
    SET question_text = new_text, question_data = new_data
    WHERE id = target_id AND deck_id = target_deck_id
        AND question_text = expected_text AND question_data IS NOT DISTINCT FROM expected_data;

    IF NOT FOUND THEN
        RETURN false;
    END IF;

    DELETE FROM public.answers WHERE question_id = target_id;
    RETURN true;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.change_study_question(uuid, uuid, text, jsonb, text, jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.change_study_question(uuid, uuid, text, jsonb, text, jsonb) TO anon, authenticated;

COMMIT;
