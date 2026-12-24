export const PALETTE = [
    '#DF5F5F', '#AFD8F8', '#F5CC4A', '#57B157',
    '#B19CD9', '#FFB347', '#77DD77', '#FF6961',
    '#84B6F4', '#FDFD96', '#C3B1E1', '#F49AC2'
];

const isoDate = (value) => String(value ?? '').slice(0, 10);

export const formatRuDate = (value) => {
    const parts = isoDate(value).split('-');
    return parts.length === 3 ? `${parts[2]}.${parts[1]}.${parts[0]}` : String(value ?? '');
};

export const formatPercent = (value) => {
    const rounded = Math.round(Number(value || 0) * 10) / 10;
    return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
};

export function filterAnswersByRange(answers = [], { from = '', to = '' } = {}) {
    return answers.filter((item) => {
        const date = isoDate(item.createdAt);
        if (!date) return true;
        if (from && date < from) return false;
        if (to && date > to) return false;
        return true;
    });
}

export function collectQuestions(answers = [], definitions = []) {
    const questions = new Map();

    (definitions || []).forEach((question) => {
        const options = (question.answers || []).map((option) => (
            typeof option === 'string' ? option : option.name
        ));
        const scores = new Map(
            (question.answers || [])
                .filter((option) => typeof option !== 'string')
                .map((option) => [option.name, Number(option.score) || 0])
        );

        questions.set(question.name, {
            title: question.name,
            options,
            scores,
            type: typeof question.type === 'number' ? question.type : null,
            isScore: Boolean(question.isScore)
        });
    });

    answers.forEach((filledAnket) => {
        (filledAnket.filledQuestions || []).forEach((filledQuestion) => {
            const title = filledQuestion.name ?? 'Без названия';
            if (!questions.has(title)) {
                questions.set(title, { title, options: [], scores: new Map(), type: null, isScore: false });
            }
            const definition = questions.get(title);
            if (definition.type === null && typeof filledQuestion.type === 'number') {
                definition.type = filledQuestion.type;
            }
            if (filledQuestion.isScore) {
                definition.isScore = true;
            }
            (filledQuestion.answers || []).forEach((answerName, answerIndex) => {
                if (!definition.options.includes(answerName)) {
                    definition.options.push(answerName);
                }
                if (!definition.scores.has(answerName)
                    && Array.isArray(filledQuestion.scores)
                    && filledQuestion.scores[answerIndex] !== undefined) {
                    definition.scores.set(answerName, Number(filledQuestion.scores[answerIndex]) || 0);
                }
            });
        });
    });

    return Array.from(questions.values());
}

export function buildQuestionStats(definitions, answers = []) {
    const stats = new Map(
        definitions.map((question) => [
            question.title,
            {
                counts: new Map(question.options.map((option) => [option, 0])),
                responses: 0,
                scoreSum: 0,
                hasScores: false
            }
        ])
    );

    answers.forEach((filledAnket) => {
        (filledAnket.filledQuestions || []).forEach((filledQuestion) => {
            const entry = stats.get(filledQuestion.name);
            if (!entry) return;
            entry.responses += 1;
            if (filledQuestion.isScore && Array.isArray(filledQuestion.scores)) {
                entry.hasScores = true;
                entry.scoreSum += filledQuestion.scores.reduce(
                    (sum, score) => sum + (Number(score) || 0),
                    0
                );
            }

            (filledQuestion.answers || []).forEach((answerName) => {
                if (!entry.counts.has(answerName)) {
                    entry.counts.set(answerName, 0);
                }
                entry.counts.set(answerName, entry.counts.get(answerName) + 1);
            });
        });
    });

    return definitions.map((question) => {
        const entry = stats.get(question.title);
        const optionNames = [...question.options, ...Array.from(entry.counts.keys())]
            .filter((name, index, all) => all.indexOf(name) === index);
        const total = optionNames.reduce((sum, name) => sum + (entry.counts.get(name) || 0), 0);

        const options = optionNames.map((name, index) => {
            const count = entry.counts.get(name) || 0;
            return {
                name,
                count,
                percent: total > 0 ? Math.round((count / total) * 1000) / 10 : 0,
                color: PALETTE[index % PALETTE.length],
                score: question.isScore || entry.hasScores
                    ? (question.scores.get(name) ?? 0)
                    : null
            };
        });

        const isScore = question.isScore || entry.hasScores;

        return {
            title: question.title,
            type: question.type,
            isScore,
            avgScore: isScore && entry.hasScores && entry.responses > 0
                ? Math.round((entry.scoreSum / entry.responses) * 100) / 100
                : null,
            responses: entry.responses,
            total,
            options
        };
    });
}

export function getOverallScore(answers = [], definitions = []) {
    let hasScores = false;
    let totalScore = 0;
    const scoreQuestions = (definitions || []).filter((question) => question.isScore);

    if (scoreQuestions.length > 0) {
        hasScores = true;
    }

    answers.forEach((filledAnket) => {
        (filledAnket.filledQuestions || []).forEach((filledQuestion) => {
            if (filledQuestion.isScore && Array.isArray(filledQuestion.scores)) {
                hasScores = true;
                totalScore += filledQuestion.scores.reduce(
                    (sum, score) => sum + (Number(score) || 0),
                    0
                );
            }
        });
    });

    const maxPossibleScore = scoreQuestions.reduce((sum, question) => {
        const scores = (question.answers || []).map((option) => Number(option.score) || 0);
        return sum + (question.type === 1 ? scores.reduce((a, b) => a + b, 0) : Math.max(0, ...scores));
    }, 0);

    return {
        hasScores,
        avgScore: hasScores && answers.length > 0
            ? Math.round((totalScore / answers.length) * 100) / 100
            : null,
        maxPossibleScore
    };
}

export function buildTimeline(answers = [], range = {}) {
    const dateMap = new Map();

    answers.forEach((filledAnket) => {
        const date = isoDate(filledAnket.createdAt);
        if (!date) return;
        dateMap.set(date, (dateMap.get(date) || 0) + 1);
    });

    const dates = Array.from(dateMap.keys()).sort((a, b) => a.localeCompare(b));
    const start = isoDate(range.from) || dates[0] || '';
    const end = isoDate(range.to) || dates[dates.length - 1] || '';
    if (!start || !end) return [];

    const parseIso = (value) => {
        const [year, month, day] = value.split('-').map(Number);
        if (!year || !month || !day) return null;
        return new Date(Date.UTC(year, month - 1, day));
    };

    const firstDay = parseIso(start);
    const lastDay = parseIso(end);
    if (!firstDay || !lastDay) return [];
    if (firstDay > lastDay) return [];

    const timeline = [];
    for (const cursor = new Date(firstDay); cursor <= lastDay; cursor.setUTCDate(cursor.getUTCDate() + 1)) {
        const date = cursor.toISOString().slice(0, 10);
        timeline.push({
            date,
            label: `${date.slice(8, 10)}.${date.slice(5, 7)}`,
            answers: dateMap.get(date) || 0
        });
    }

    return timeline;
}

export function buildCsv(questionDefinitions, answers = []) {
    const headers = ['ID', 'Дата', ...questionDefinitions.map((question) => question.title)];
    const escape = (value) => {
        const text = String(value ?? '');
        return /[;"\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
    };

    const rows = answers.map((filledAnket) => {
        const answersByQuestion = new Map();
        (filledAnket.filledQuestions || []).forEach((filledQuestion) => {
            answersByQuestion.set(filledQuestion.name, (filledQuestion.answers || []).join(', '));
        });

        return [
            filledAnket.id,
            isoDate(filledAnket.createdAt),
            ...questionDefinitions.map((question) => answersByQuestion.get(question.title) || '')
        ];
    });

    const csv = [headers, ...rows]
        .map((row) => row.map(escape).join(';'))
        .join('\r\n');

    return `\uFEFF${csv}`;
}
