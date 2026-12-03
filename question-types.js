// Formati strutturati condivisi da importazione, salvataggio e quiz.
const QuestionTypes = {
    hasStructuredAnswer(question) {
        return question.type !== undefined && question.type !== 'single';
    },

    usesQuestionData(question) {
        return this.hasStructuredAnswer(question) || question.image !== undefined || question.optionImages !== undefined;
    },

    isQuizImage(image) {
        if (typeof image?.src !== 'string' || !image.src.trim() || typeof image.alt !== 'string') return false;
        const src = image.src.trim();
        if (/^data:/i.test(src)) {
            return /^data:image\/(?:png|jpeg|gif|webp|avif);base64,[A-Za-z0-9+/]+=*$/i.test(src);
        }

        try {
            return ['http:', 'https:'].includes(new URL(src, 'https://example.invalid/').protocol);
        } catch {
            return false;
        }
    },

    validateImages(question) {
        if (question.image !== undefined && !this.isQuizImage(question.image)) {
            return 'Immagine della domanda non valida: indica un percorso o URL e un testo alternativo';
        }

        const images = question.optionImages;
        if (images !== undefined) {
            const options = this.hasStructuredAnswer(question) ? question.options : question.answers;
            if (!Array.isArray(images) || images.length !== options?.length
                || images.some(image => image !== null && !this.isQuizImage(image))) {
                return 'optionImages deve contenere un’immagine valida o null per ogni opzione';
            }
        }
        return null;
    },

    appendImage(container, image) {
        if (!image || !this.isQuizImage(image)) return;
        const img = document.createElement('img');
        img.className = 'quiz-image';
        img.alt = image.alt;
        img.loading = 'lazy';
        img.decoding = 'async';
        img.referrerPolicy = 'no-referrer';
        img.draggable = false;
        img.addEventListener('error', () => {
            const message = document.createElement('span');
            message.className = 'quiz-image-error';
            message.textContent = image.alt ? `Immagine non disponibile: ${image.alt}` : 'Immagine non disponibile';
            img.replaceWith(message);
        }, { once: true });
        img.src = image.src.trim();
        container.append(img);
    },

    validate(question) {
        const { type, options, correctIndices, slots, reuseOptions, correctOrder } = question;
        if (!['multiple', 'dropdown', 'drag-drop', 'ordering'].includes(type)) {
            return 'Tipo di domanda non riconosciuto';
        }
        const hasText = value => typeof value === 'string' && value.trim().length > 0;
        if (!Array.isArray(options) || options.length < 2 || !options.every(hasText)) {
            return 'Inserisci almeno due opzioni di testo';
        }
        const isOptionIndex = index => Number.isInteger(index) && index >= 0 && index < options.length;
        const hasUniqueIndices = indices => Array.isArray(indices)
            && indices.length > 0 && indices.every(isOptionIndex)
            && new Set(indices).size === indices.length;

        if (type === 'multiple') {
            return hasUniqueIndices(correctIndices) ? null : 'Indica gli indici delle risposte corrette in correctIndices';
        }
        if (type === 'ordering') {
            return hasUniqueIndices(correctOrder) && correctOrder.length === options.length
                ? null : 'correctOrder deve contenere ogni indice una sola volta';
        }
        if (!Array.isArray(slots) || !slots.length
            || !slots.every(slot => slot && hasText(slot.label) && isOptionIndex(slot.correctIndex))) {
            return 'Ogni cella in slots deve avere un’etichetta e un indice corretto valido';
        }
        if (type === 'drag-drop') {
            if (reuseOptions !== undefined && typeof reuseOptions !== 'boolean') {
                return 'reuseOptions deve essere true o false';
            }
            if (!reuseOptions && !hasUniqueIndices(slots.map(slot => slot.correctIndex))) {
                return 'Per riutilizzare un’opzione corretta in più celle, imposta reuseOptions a true';
            }
        }
        return null;
    },

    getSlots(question) {
        if (question.type === 'ordering') {
            return question.correctOrder.map((correctIndex, index) => ({
                label: `Posizione ${index + 1}`,
                correctIndex
            }));
        }
        return question.slots;
    },

    createDraft(question) {
        return question.type === 'multiple' ? [] : this.getSlots(question).map(() => null);
    },

    isComplete(question, values) {
        return values.length > 0 && (question.type === 'multiple' || values.every(value => value !== null));
    },

    score(question, values) {
        if (question.type === 'multiple') {
            const correct = new Set(question.correctIndices);
            const points = values.reduce((total, index) => total + (correct.has(index) ? 1 : -1), 0);
            return Math.max(0, points) / correct.size;
        }
        const slots = this.getSlots(question);
        return slots.filter((slot, index) => slot.correctIndex === values[index]).length / slots.length;
    },

    renderInput(container, question, values, optionOrder, onChange) {
        if (question.type === 'multiple') {
            this.renderMultiple(container, question, values, onChange);
        } else if (question.type === 'dropdown') {
            this.renderDropdowns(container, question, values, onChange);
        } else {
            this.renderDragAndDrop(container, question, values, optionOrder, onChange);
        }
    },

    renderMultiple(container, question, values, onChange) {
        const group = document.createElement('fieldset');
        group.className = 'quiz-fieldset';
        const legend = document.createElement('legend');
        legend.textContent = 'Seleziona tutte le risposte corrette.';
        group.append(legend);

        question.options.forEach((text, index) => {
            const label = document.createElement('label');
            label.className = 'answer-option multiple-option';
            const checkbox = document.createElement('input');
            checkbox.type = 'checkbox';
            checkbox.checked = values.includes(index);
            const content = document.createElement('span');
            content.className = 'answer-content';
            content.textContent = text;
            this.appendImage(content, question.optionImages?.[index]);
            checkbox.addEventListener('change', () => {
                if (checkbox.checked) values.push(index);
                else values.splice(values.indexOf(index), 1);
                onChange();
            });
            label.append(checkbox, content);
            group.append(label);
        });
        container.append(group);
    },

    renderDropdowns(container, question, values, onChange) {
        const group = document.createElement('fieldset');
        group.className = 'quiz-fieldset';
        const legend = document.createElement('legend');
        legend.textContent = 'Scegli un’opzione per ogni riga.';
        group.append(legend);

        if (question.optionImages?.some(Boolean)) {
            const gallery = document.createElement('div');
            gallery.className = 'quiz-option-bank quiz-image-gallery';
            gallery.setAttribute('role', 'group');
            gallery.setAttribute('aria-label', 'Immagini delle opzioni');
            question.optionImages.forEach((image, index) => {
                if (!image) return;
                const figure = document.createElement('figure');
                const caption = document.createElement('figcaption');
                caption.textContent = question.options[index];
                this.appendImage(figure, image);
                figure.append(caption);
                gallery.append(figure);
            });
            group.append(gallery);
        }

        this.getSlots(question).forEach((slot, index) => {
            const row = document.createElement('label');
            row.className = 'quiz-response-row';
            const caption = document.createElement('span');
            caption.textContent = slot.label;

            const select = document.createElement('select');
            select.className = 'quiz-select';
            select.append(new Option('Scegli un’opzione', ''));
            question.options.forEach((text, optionIndex) => {
                select.append(new Option(text, optionIndex));
            });
            select.value = values[index] ?? '';
            select.addEventListener('change', () => {
                values[index] = select.value === '' ? null : Number(select.value);
                onChange();
            });
            row.append(caption, select);
            group.append(row);
        });
        container.append(group);
    },

    renderDragAndDrop(container, question, values, optionOrder, onChange) {
        const slots = this.getSlots(question);
        const hint = document.createElement('p');
        hint.className = 'quiz-input-help';
        hint.textContent = 'Trascina un elemento nella sua posizione, oppure seleziona l’elemento e poi la posizione. Per svuotare una posizione, premila senza aver selezionato un elemento.';
        const bank = document.createElement('div');
        bank.className = 'quiz-option-bank';
        bank.setAttribute('role', 'group');
        bank.setAttribute('aria-label', 'Elementi da posizionare');

        let picked = null;
        let dragging = null;
        const buttons = new Map();

        function pick(index) {
            picked = index;
            buttons.forEach((button, option) => button.setAttribute('aria-pressed', String(option === index)));
        }

        for (const index of optionOrder) {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'quiz-chip';
            button.draggable = true;
            button.textContent = question.options[index];
            this.appendImage(button, question.optionImages?.[index]);
            button.addEventListener('click', () => pick(picked === index ? null : index));
            button.addEventListener('dragstart', event => {
                dragging = index;
                event.dataTransfer.effectAllowed = question.reuseOptions ? 'copy' : 'move';
                event.dataTransfer.setData('text/plain', question.options[index]);
                pick(index);
            });
            button.addEventListener('dragend', () => {
                dragging = null;
                pick(null);
            });
            buttons.set(index, button);
            bank.append(button);
        }

        const rows = slots.map((slot, index) => {
            const row = document.createElement('div');
            row.className = 'quiz-response-row';
            const label = document.createElement('span');
            label.id = `quiz-slot-label-${index}`;
            label.textContent = slot.label;

            const target = document.createElement('button');
            target.type = 'button';
            target.className = 'quiz-drop-target';
            target.id = `quiz-slot-value-${index}`;
            target.setAttribute('aria-labelledby', `${label.id} ${target.id}`);
            target.addEventListener('click', () => place(index, picked));
            target.addEventListener('dragover', event => {
                if (dragging === null) return;
                event.preventDefault();
                event.dataTransfer.dropEffect = question.reuseOptions ? 'copy' : 'move';
                target.classList.add('drag-over');
            });
            target.addEventListener('dragleave', () => target.classList.remove('drag-over'));
            target.addEventListener('drop', event => {
                if (dragging === null) return;
                event.preventDefault();
                target.classList.remove('drag-over');
                place(index, dragging);
            });
            row.append(label, target);
            return { row, target };
        });

        const updateTargets = () => {
            rows.forEach(({ target }, index) => {
                const value = values[index];
                const text = value === null ? 'Posizione vuota' : question.options[value];
                if (target.dataset.value !== String(value)) {
                    if (target.isConnected) window.MathJax?.typesetClear?.([target]);
                    target.textContent = text;
                    this.appendImage(target, question.optionImages?.[value]);
                    target.dataset.value = String(value);
                    if (target.isConnected) window.MathJax?.typesetPromise?.([target]);
                }
            });
        };

        function place(position, index) {
            if (index !== null && !question.reuseOptions) {
                const previousPosition = values.indexOf(index);
                if (previousPosition !== -1) values[previousPosition] = null;
            }
            values[position] = index;
            pick(null);
            updateTargets();
            onChange();
        }

        updateTargets();
        container.append(hint, bank, ...rows.map(({ row }) => row));
    },

    renderReview(container, question, values) {
        const addRow = (text, state, optionIndex) => {
            const row = document.createElement('div');
            row.className = `review-answer ${state}`;
            row.textContent = text;
            this.appendImage(row, question.optionImages?.[optionIndex]);
            container.append(row);
        };

        if (question.type === 'multiple') {
            question.options.forEach((option, index) => {
                const correct = question.correctIndices.includes(index);
                const selected = values.includes(index);
                const label = correct
                    ? (selected ? 'Corretta e selezionata: ' : 'Corretta da selezionare: ')
                    : (selected ? 'Selezionata per errore: ' : '');
                addRow(label + option, correct ? 'correct-answer' : selected ? 'wrong-answer' : '', index);
            });
        } else {
            this.getSlots(question).forEach(({ label, correctIndex }, index) => {
                const value = values[index];
                if (value !== correctIndex) {
                    addRow(`${label} · La tua risposta: ${question.options[value] ?? 'Nessuna'}`, 'wrong-answer', value);
                }
                addRow(`${label} · Risposta corretta: ${question.options[correctIndex]}`, 'correct-answer', correctIndex);
            });
        }
    }
};
