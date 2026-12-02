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
