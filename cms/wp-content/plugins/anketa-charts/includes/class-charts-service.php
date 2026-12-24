<?php

if (!defined('ABSPATH')) {
    exit;
}

class Anketa_Charts_Service {
    public static function get_palette(string $preset = 'anketa'): array {
        if ($preset === 'pastel') {
            return [
                '#A8DADC', '#F4A261', '#E9C46A', '#90BE6D',
                '#CDB4DB', '#FFAFCC', '#BDE0FE', '#FFD6A5',
                '#CAFFBF', '#BDB2FF', '#A0C4FF', '#FDFFB6',
            ];
        }
        if ($preset === 'contrast') {
            return [
                '#5B45D6', '#E53935', '#00897B', '#FB8C00',
                '#1E88E5', '#8E24AA', '#43A047', '#F4511E',
                '#3949AB', '#C0CA33', '#00ACC1', '#D81B60',
            ];
        }
        // Палитра из AnketFrontend/src/components/StatsBarCard.jsx
        return [
            '#DF5F5F', '#AFD8F8', '#F5CC4A', '#57B157',
            '#B19CD9', '#FFB347', '#77DD77', '#FF6961',
            '#84B6F4', '#FDFD96', '#C3B1E1', '#F49AC2',
        ];
    }

    public static function get_anket_stats(int $anket_id, ?string $date_from = null, ?string $date_to = null): array {
        $post = get_post($anket_id);
        if (!$post || $post->post_type !== 'anket') {
            return [];
        }

        $opts = anketa_charts_get_options();
        $palette = self::get_palette($opts['palette_preset'] ?? 'anketa');

        $questions_def = Anketa_DB::get_questions($anket_id);
        $submissions = Anketa_DB::get_submissions($anket_id, $date_from, $date_to);

        // 1. Динамика ответов по датам (аналог StatsChart.jsx)
        $date_map = [];
        $total_score_sum = 0;
        $has_score_questions = false;
        $max_possible_score = 0;

        foreach ($questions_def as $qd) {
            if (!empty($qd['isScore'])) {
                $has_score_questions = true;
                $ans_scores = array_map(fn($a) => (int) ($a['score'] ?? 0), $qd['answers'] ?? []);
                if ((int) ($qd['type'] ?? 0) === 1) {
                    $max_possible_score += array_sum($ans_scores);
                } else {
                    $max_possible_score += empty($ans_scores) ? 0 : max($ans_scores);
                }
            }
        }

        // Инициализация счётчиков по вопросам (сохраняем порядок и нулевые варианты)
        $q_stats = [];
        foreach ($questions_def as $q) {
            $counts = [];
            $scores_map = [];
            foreach (($q['answers'] ?? []) as $a) {
                $counts[$a['name']] = 0;
                $scores_map[$a['name']] = !empty($q['isScore']) ? (int) ($a['score'] ?? 0) : 0;
            }
            $q_stats[$q['id']] = [
                'id'         => $q['id'],
                'name'       => $q['name'],
                'type'       => (int) ($q['type'] ?? 0),
                'isScore'    => !empty($q['isScore']),
                'isRequired' => !empty($q['isRequired']),
                'counts'     => $counts,
                'scoresMap'  => $scores_map,
                'scoreSum'   => 0,
                'responses'  => 0,
            ];
        }

        foreach ($submissions as $sub) {
            $d = $sub['createdAt'];
            $date_map[$d] = ($date_map[$d] ?? 0) + 1;
            $total_score_sum += (int) $sub['totalScore'];

            foreach (($sub['filledQuestions'] ?? []) as $fq) {
                $key = $fq['id'] ?? '';
                if (!isset($q_stats[$key])) {
                    // Поиск по названию, если ID изменился
                    foreach ($q_stats as $k => $existing) {
                        if ($existing['name'] === ($fq['name'] ?? '')) {
                            $key = $k;
                            break;
                        }
                    }
                }
                if (!isset($q_stats[$key])) {
                    $q_stats[$key] = [
                        'id'         => $key ?: md5($fq['name'] ?? ''),
                        'name'       => $fq['name'] ?? 'Вопрос',
                        'type'       => (int) ($fq['type'] ?? 0),
                        'isScore'    => !empty($fq['isScore']),
                        'isRequired' => false,
                        'counts'     => [],
                        'scoresMap'  => [],
                        'scoreSum'   => 0,
                        'responses'  => 0,
                    ];
                }

                $q_stats[$key]['responses']++;
                $answers = $fq['answers'] ?? [];
                $scores = $fq['scores'] ?? [];

                foreach ($answers as $i => $ans_name) {
                    $q_stats[$key]['counts'][$ans_name] = ($q_stats[$key]['counts'][$ans_name] ?? 0) + 1;
                    $sc = isset($scores[$i]) ? (int) $scores[$i] : ($q_stats[$key]['scoresMap'][$ans_name] ?? 0);
                    $q_stats[$key]['scoreSum'] += $sc;
                }
            }
        }

        ksort($date_map);
        $timeline = [];
        // Непрерывная шкала: каждый день диапазона присутствует на графике,
        // включая дни без ответов (для них значение 0).
        $range_start = $date_from ?: (!empty($date_map) ? array_key_first($date_map) : null);
        $range_end = $date_to ?: (!empty($date_map) ? array_key_last($date_map) : null);
        if ($range_start && $range_end && $range_start <= $range_end) {
            $cursor = new DateTimeImmutable($range_start . ' 00:00:00', new DateTimeZone('UTC'));
            $last = new DateTimeImmutable($range_end . ' 00:00:00', new DateTimeZone('UTC'));
            while ($cursor <= $last) {
                $date = $cursor->format('Y-m-d');
                $parts = explode('-', $date);
                $timeline[] = [
                    'date'    => $date,
                    'label'   => $parts[2] . '.' . $parts[1],
                    'answers' => (int) ($date_map[$date] ?? 0),
                ];
                $cursor = $cursor->modify('+1 day');
            }
        }

        $questions_out = [];
        foreach ($q_stats as $q) {
            $total = array_sum($q['counts']);
            $options = [];
            $idx = 0;
            foreach ($q['counts'] as $opt_name => $cnt) {
                $options[] = [
                    'name'    => $opt_name,
                    'count'   => (int) $cnt,
                    'percent' => $total > 0 ? round(($cnt / $total) * 100, 1) : 0,
                    'score'   => $q['scoresMap'][$opt_name] ?? 0,
                    'color'   => $palette[$idx % count($palette)],
                ];
                $idx++;
            }

            $questions_out[] = [
                'id'         => $q['id'],
                'name'       => $q['name'],
                'type'       => $q['type'],
                'isScore'    => $q['isScore'],
                'isRequired' => $q['isRequired'],
                'total'      => (int) $total,
                'responses'  => (int) $q['responses'],
                'avgScore'   => ($q['isScore'] && $q['responses'] > 0) ? round($q['scoreSum'] / $q['responses'], 2) : null,
                'scoreSum'   => (int) $q['scoreSum'],
                'options'    => $options,
            ];
        }

        $total_subs = count($submissions);
        $dates = array_keys($date_map);

        return [
            'anketId'   => $anket_id,
            'name'      => $post->post_title,
            'from'      => $date_from ?: '',
            'to'        => $date_to ?: '',
            'summary'   => [
                'totalSubmissions'  => $total_subs,
                'uniqueDays'        => count($date_map),
                'hasScores'         => $has_score_questions,
                'avgScore'          => ($has_score_questions && $total_subs > 0) ? round($total_score_sum / $total_subs, 2) : null,
                'maxPossibleScore'  => $max_possible_score,
                'minDate'           => $dates[0] ?? null,
                'maxDate'           => !empty($dates) ? $dates[count($dates) - 1] : null,
                'questionsCount'    => count($questions_out),
            ],
            'timeline'  => $timeline,
            'questions' => $questions_out,
        ];
    }

    public static function get_overview(): array {
        global $wpdb;
        $table = Anketa_DB::table_submissions();
        $counts = wp_count_posts('anket');
        $total_ankets = (int) ($counts->publish ?? 0) + (int) ($counts->draft ?? 0);
        $total_subs = (int) $wpdb->get_var("SELECT COUNT(*) FROM {$table}");
        $today_ts = current_time('timestamp');

        $last_7 = (int) $wpdb->get_var($wpdb->prepare(
            "SELECT COUNT(*) FROM {$table} WHERE submitted_date >= %s",
            date('Y-m-d', $today_ts - 6 * DAY_IN_SECONDS)
        ));
        $last_30 = (int) $wpdb->get_var($wpdb->prepare(
            "SELECT COUNT(*) FROM {$table} WHERE submitted_date >= %s",
            date('Y-m-d', $today_ts - 29 * DAY_IN_SECONDS)
        ));

        $top_rows = $wpdb->get_results(
            "SELECT anket_id, COUNT(*) AS cnt FROM {$table} GROUP BY anket_id ORDER BY cnt DESC LIMIT 5",
            ARRAY_A
        );
        $top = [];
        foreach ($top_rows as $r) {
            $p = get_post((int) $r['anket_id']);
            if (!$p) {
                continue;
            }
            $top[] = [
                'id'    => (int) $p->ID,
                'name'  => $p->post_title,
                'count' => (int) $r['cnt'],
                'url'   => home_url('/anket/' . $p->ID . '/'),
            ];
        }

        return [
            'totalAnkets'      => $total_ankets,
            'publishedAnkets'  => (int) ($counts->publish ?? 0),
            'totalSubmissions' => $total_subs,
            'last7Days'        => $last_7,
            'last30Days'       => $last_30,
            'topAnkets'        => $top,
        ];
    }

    public static function build_csv(int $anket_id, ?string $date_from = null, ?string $date_to = null): string {
        $questions = Anketa_DB::get_questions($anket_id);
        $submissions = Anketa_DB::get_submissions($anket_id, $date_from, $date_to);

        $stream = fopen('php://temp', 'r+');
        // UTF-8 BOM для корректного открытия кириллицы в Excel
        fwrite($stream, "\xEF\xBB\xBF");

        $headers = ['ID', 'Дата', 'Итоговый балл'];
        foreach ($questions as $q) {
            $headers[] = $q['name'];
        }
        fputcsv($stream, $headers, ';');

        foreach ($submissions as $sub) {
            $ans_by_id = [];
            $ans_by_name = [];
            foreach (($sub['filledQuestions'] ?? []) as $fq) {
                $joined = implode(', ', $fq['answers'] ?? []);
                if (!empty($fq['id'])) {
                    $ans_by_id[$fq['id']] = $joined;
                }
                if (!empty($fq['name'])) {
                    $ans_by_name[$fq['name']] = $joined;
                }
            }

            $row = [
                $sub['id'],
                $sub['createdAt'],
                $sub['totalScore'],
            ];
            foreach ($questions as $q) {
                $row[] = $ans_by_id[$q['id']] ?? ($ans_by_name[$q['name']] ?? '');
            }
            fputcsv($stream, $row, ';');
        }

        rewind($stream);
        $csv = stream_get_contents($stream);
        fclose($stream);
        return $csv ?: '';
    }
}
