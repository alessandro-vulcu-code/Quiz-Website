# Formato JSON dei quiz

Il file contiene un array di domande. Aprilo da **Importa quiz** per creare un deck
oppure da **Aggiungi domande → Da file** per usarlo in un deck già importato.
Nello stesso file puoi combinare tutti i tipi. Ogni domanda ha un campo
`question` con il testo. Gli indici partono da 0.

| Tipo | Campi |
| --- | --- |
| Scelta singola | `type` omesso oppure `"single"`, `answers` con almeno due risposte, `correctIndex` o `correct_index` con un indice |
| Scelta multipla | `type: "multiple"`, `options` con le opzioni, `correctIndices` con gli indici corretti |
| Menu a tendina | `type: "dropdown"`, `options` condivise dai menu, `slots` con le righe |
| Abbinamento | `type: "drag-drop"`, `options` con gli elementi trascinabili, `slots` con le destinazioni |
| Ordinamento | `type: "ordering"`, `options` con gli elementi trascinabili, `correctOrder` con tutti gli indici nell’ordine corretto |

`options` è un array di almeno due stringhe. Ogni elemento di `slots` ha
`label` per l’etichetta e `correctIndex` per la soluzione. Nell’abbinamento ogni
elemento può occupare una sola destinazione. Imposta `reuseOptions` a `true`
per permettere di usare lo stesso elemento in più destinazioni. Nell’ordinamento
l’app mescola gli elementi all’avvio e genera automaticamente le posizioni.

Ogni domanda vale un punto. Tendine, abbinamenti e ordinamenti assegnano una
frazione per ogni posizione corretta. Nella scelta multipla, ogni selezione errata
annulla il credito di una selezione corretta. Il punteggio minimo è zero.

Per importare i nuovi tipi in un database Supabase esistente, applica
[`add_question_types.sql`](add_question_types.sql) nel progetto di sviluppo.
Per un nuovo database, la colonna è già inclusa in
[`supabase_schema.sql`](supabase_schema.sql).

## Immagini

Aggiungi il campo facoltativo `image` alla domanda. Per illustrare le opzioni,
usa `optionImages` con un elemento per ogni voce di `answers` o `options`,
nello stesso ordine. Usa `null` per le opzioni senza immagine.

```json
{
    "question": "Quale simbolo rappresenta il collegamento mostrato?",
    "answers": ["A", "B"],
    "correctIndex": 0,
    "image": { "src": "assets/quiz/collegamento.png", "alt": "Schema del collegamento" },
    "optionImages": [
        { "src": "assets/quiz/simbolo-a.png", "alt": "Due linee parallele" },
        null
    ]
}
```

`src` accetta un URL HTTP(S), un percorso relativo al sito o un'immagine PNG,
JPEG, GIF, WebP o AVIF incorporata come data URL Base64. Il percorso relativo
punta a un file pubblicato con il sito. Il testo `alt` descrive l'immagine.
Usa una stringa vuota per immagini decorative. Nelle tendine, le immagini
compaiono accanto ai nomi delle opzioni, sopra i menu.

In **Aggiungi domande → Manuale** puoi indicare URL o percorso e descrizione
per l'immagine della domanda. Domande e opzioni con immagini usano la colonna
`question_data` della migrazione descritta sopra.

## Gestione delle domande

Il pulsante **Domande** accanto a ogni deck apre l'elenco. Da lì puoi modificare
testo, opzioni e soluzioni oppure eliminare una domanda. Per i deck su Supabase,
applica [`manage_study_questions.sql`](manage_study_questions.sql) al progetto
di sviluppo dopo la migrazione dei tipi di domanda. Lo script abilita le
modifiche alla raccolta condivisa anche per il ruolo anonimo usato dal sito.
