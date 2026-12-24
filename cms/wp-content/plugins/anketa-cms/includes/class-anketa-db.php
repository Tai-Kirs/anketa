<?php

if (!defined('ABSPATH')) {
    exit;
}

class Anketa_DB {
    public static function table_submissions(): string {
        global $wpdb;
        return $wpdb->prefix . 'anketa_submissions';
    }

    public static function install(): void {
        global $wpdb;
        $table = self::table_submissions();
        $charset_collate = $wpdb->get_charset_collate();

        $sql = "CREATE TABLE IF NOT EXISTS {$table} (
            id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
            anket_id BIGINT UNSIGNED NOT NULL,
            respondent_id BIGINT UNSIGNED NULL,
            employee_id BIGINT UNSIGNED NULL,
            answers_json LONGTEXT NOT NULL,
            total_score INT NOT NULL DEFAULT 0,
            submitted_date DATE NOT NULL,
            created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (id),
            KEY idx_anket_date (anket_id, submitted_date),
            KEY idx_employee (employee_id)
        ) {$charset_collate};";

        require_once ABSPATH . 'wp-admin/includes/upgrade.php';
        dbDelta($sql);

        update_option('anketa_cms_db_version', ANKETA_CMS_DB_VERSION);
    }

    public static function sanitize_questions($raw): array {
        if (is_string($raw)) {
            $decoded = json_decode($raw, true);
            $raw = is_array($decoded) ? $decoded : [];
        }
        if (!is_array($raw)) {
            return [];
        }

        $questions = [];
        foreach ($raw as $idx => $q) {
            if (!is_array($q)) {
                continue;
            }
            $name = sanitize_text_field($q['name'] ?? '');
            if ($name === '') {
                continue;
            }
            $q_id = sanitize_key($q['id'] ?? ('q_' . ($idx + 1) . '_' . substr(md5($name . $idx), 0, 6)));
            if ($q_id === '') {
                $q_id = 'q_' . ($idx + 1);
            }
            $type = isset($q['type']) ? (int) $q['type'] : 0;
            if ($type !== 1) {
                $type = 0; // 0 = single, 1 = multiple
            }
            $is_required = !empty($q['isRequired']);
            $is_score = !empty($q['isScore']);

            $answers = [];
            $raw_answers = isset($q['answers']) && is_array($q['answers']) ? $q['answers'] : [];
            foreach ($raw_answers as $a_idx => $a) {
                if (!is_array($a)) {
                    continue;
                }
                $a_name = sanitize_text_field($a['name'] ?? '');
                if ($a_name === '') {
                    continue;
                }
                $a_id = sanitize_key($a['id'] ?? ('a_' . ($a_idx + 1) . '_' . substr(md5($a_name . $a_idx), 0, 6)));
                if ($a_id === '') {
                    $a_id = 'a_' . ($a_idx + 1);
                }
                $score = $is_score ? max(0, min(99, (int) ($a['score'] ?? 0))) : 0;
                $answers[] = [
                    'id'    => $a_id,
                    'name'  => $a_name,
                    'score' => $score,
                ];
            }

            if (empty($answers)) {
                continue;
            }

            $questions[] = [
                'id'         => $q_id,
                'name'       => $name,
                'isRequired' => $is_required,
                'isScore'    => $is_score,
                'type'       => $type,
                'answers'    => $answers,
            ];
        }

        return $questions;
    }

    public static function get_questions(int $anket_id): array {
        $raw = get_post_meta($anket_id, '_anketa_questions', true);
        if (empty($raw)) {
            return [];
        }
        if (is_string($raw)) {
            $decoded = json_decode($raw, true);
            return is_array($decoded) ? $decoded : [];
        }
        return is_array($raw) ? $raw : [];
    }

    public static function count_submissions(int $anket_id): int {
        global $wpdb;
        $table = self::table_submissions();
        return (int) $wpdb->get_var($wpdb->prepare(
            "SELECT COUNT(*) FROM {$table} WHERE anket_id = %d",
            $anket_id
        ));
    }

    public static function count_submissions_map(array $anket_ids): array {
        global $wpdb;
        if (empty($anket_ids)) {
            return [];
        }
        $ids = array_map('intval', $anket_ids);
        $placeholders = implode(',', array_fill(0, count($ids), '%d'));
        $table = self::table_submissions();
        $rows = $wpdb->get_results($wpdb->prepare(
            "SELECT anket_id, COUNT(*) AS cnt FROM {$table} WHERE anket_id IN ({$placeholders}) GROUP BY anket_id",
            ...$ids
        ), ARRAY_A);

        $map = [];
        foreach ($rows as $row) {
            $map[(int) $row['anket_id']] = (int) $row['cnt'];
        }
        return $map;
    }

    public static function get_submissions(int $anket_id, ?string $date_from = null, ?string $date_to = null): array {
        global $wpdb;
        $table = self::table_submissions();

        $where = ['anket_id = %d'];
        $params = [$anket_id];

        if ($date_from && preg_match('/^\d{4}-\d{2}-\d{2}$/', $date_from)) {
            $where[] = 'submitted_date >= %s';
            $params[] = $date_from;
        }
        if ($date_to && preg_match('/^\d{4}-\d{2}-\d{2}$/', $date_to)) {
            $where[] = 'submitted_date <= %s';
            $params[] = $date_to;
        }

        $sql = "SELECT * FROM {$table} WHERE " . implode(' AND ', $where) . " ORDER BY submitted_date ASC, id ASC";
        $rows = $wpdb->get_results($wpdb->prepare($sql, ...$params), ARRAY_A);

        $result = [];
        foreach ($rows as $row) {
            $answers = json_decode($row['answers_json'], true);
            $result[] = [
                'id'              => (int) $row['id'],
                'anketId'         => (int) $row['anket_id'],
                'respondentId'    => $row['respondent_id'] ? (int) $row['respondent_id'] : null,
                'employeeId'      => $row['employee_id'] ? (int) $row['employee_id'] : null,
                'createdAt'       => $row['submitted_date'],
                'createdDateTime' => $row['created_at'],
                'totalScore'      => (int) $row['total_score'],
                'filledQuestions' => is_array($answers) ? $answers : [],
            ];
        }
        return $result;
    }

    public static function insert_submission(
        int $anket_id,
        array $filled_questions,
        int $total_score,
        ?string $submitted_date = null,
        ?int $respondent_id = null,
        ?int $employee_id = null
    ): int {
        global $wpdb;
        $table = self::table_submissions();
        $date = ($submitted_date && preg_match('/^\d{4}-\d{2}-\d{2}$/', $submitted_date))
            ? $submitted_date
            : current_time('Y-m-d');
        $datetime = $date . ' ' . current_time('H:i:s');

        $wpdb->insert(
            $table,
            [
                'anket_id'       => $anket_id,
                'respondent_id'  => $respondent_id ?: null,
                'employee_id'    => $employee_id ?: null,
                'answers_json'   => wp_json_encode($filled_questions, JSON_UNESCAPED_UNICODE),
                'total_score'    => $total_score,
                'submitted_date' => $date,
                'created_at'     => $datetime,
            ],
            ['%d', '%d', '%d', '%s', '%d', '%s', '%s']
        );

        $submission_id = (int) $wpdb->insert_id;

        if ($employee_id) {
            $current = (int) get_user_meta($employee_id, '_anketa_answer_quantity', true);
            update_user_meta($employee_id, '_anketa_answer_quantity', $current + 1);
        }

        return $submission_id;
    }

    public static function delete_submission(int $submission_id): bool {
        global $wpdb;
        $table = self::table_submissions();
        $row = $wpdb->get_row($wpdb->prepare("SELECT employee_id FROM {$table} WHERE id = %d", $submission_id), ARRAY_A);
        if (!$row) {
            return false;
        }
        $deleted = $wpdb->delete($table, ['id' => $submission_id], ['%d']);
        if ($deleted && !empty($row['employee_id'])) {
            $emp_id = (int) $row['employee_id'];
            $cnt = self::count_employee_answers($emp_id);
            update_user_meta($emp_id, '_anketa_answer_quantity', $cnt);
        }
        return (bool) $deleted;
    }

    public static function count_employee_answers(int $employee_id): int {
        global $wpdb;
        $table = self::table_submissions();
        return (int) $wpdb->get_var($wpdb->prepare(
            "SELECT COUNT(*) FROM {$table} WHERE employee_id = %d",
            $employee_id
        ));
    }

    public static function format_anket_summary(WP_Post $post, ?int $count = null): array {
        $questions = self::get_questions($post->ID);
        $updated = get_post_meta($post->ID, '_anketa_updated_at', true);
        if (!$updated) {
            $updated = substr($post->post_modified, 0, 10);
        }
        if ($count === null) {
            $count = self::count_submissions($post->ID);
        }
        $status = $post->post_status === 'publish' ? 'PUBLISH' : 'UNPUBLISH';

        return [
            'id'             => (int) $post->ID,
            'name'           => $post->post_title,
            'status'         => $status,
            'countOfAnswers' => $count,
            'questionsCount' => count($questions),
            'dateLastUpdate' => $updated,
            'authorId'       => (int) $post->post_author,
            'resultsUrl'     => home_url('/anket/' . $post->ID . '/'),
            'fillUrl'        => home_url('/anket/' . $post->ID . '/fill/'),
        ];
    }
}
