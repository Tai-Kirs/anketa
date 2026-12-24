<?php

if (!defined('ABSPATH')) {
    exit;
}

class Anketa_Seeder {
    public static function run(bool $force = false): array {
        $existing = get_posts([
            'post_type'      => 'anket',
            'post_status'    => ['publish', 'draft'],
            'posts_per_page' => 1,
            'fields'         => 'ids',
        ]);

        if (!empty($existing) && !$force) {
            return [
                'skipped'     => true,
                'message'     => 'Данные уже загружены. Используйте --force для повторного сидинга.',
                'users'       => 0,
                'ankets'      => 0,
                'submissions' => 0,
            ];
        }

        if ($force) {
            $all = get_posts([
                'post_type'      => 'anket',
                'post_status'    => 'any',
                'posts_per_page' => -1,
                'fields'         => 'ids',
            ]);
            foreach ($all as $aid) {
                wp_delete_post($aid, true);
            }
            global $wpdb;
            $table = Anketa_DB::table_submissions();
            $wpdb->query("TRUNCATE TABLE {$table}");
        }

        $users_created = 0;

        // 1. Руководитель (демо-аккаунт)
        $manager = self::ensure_user('manager', 'manager@anketa.local', 'anketa_demo_2026', 'Анна Смирнова', 'HEAD', 0, $users_created);

        // 2. Сотрудники руководителя
        $emp1 = self::ensure_user('elena_emp', 'elena@anketa.local', 'anketa_emp_2026', 'Елена Морозова', 'EMPLOYEE', $manager, $users_created);
        $emp2 = self::ensure_user('dmitry_emp', 'dmitry@anketa.local', 'anketa_emp_2026', 'Дмитрий Волков', 'EMPLOYEE', $manager, $users_created);
        update_user_meta($emp1, '_anketa_answer_quantity', 0);
        update_user_meta($emp2, '_anketa_answer_quantity', 0);

        $employees = [$emp1, $emp2];

        // 3. Определяем демо-анкеты
        $demo_ankets = [
            [
                'title'  => 'Оценка качества обслуживания клиентов',
                'status' => 'publish',
                'days_ago' => 2,
                'questions' => [
                    [
                        'id' => 'q1',
                        'name' => 'Как вы оцениваете общий уровень обслуживания?',
                        'isRequired' => true,
                        'isScore' => true,
                        'type' => 0,
                        'answers' => [
                            ['id' => 'a1', 'name' => 'Отлично', 'score' => 5],
                            ['id' => 'a2', 'name' => 'Хорошо', 'score' => 4],
                            ['id' => 'a3', 'name' => 'Удовлетворительно', 'score' => 3],
                            ['id' => 'a4', 'name' => 'Плохо', 'score' => 1],
                        ],
                    ],
                    [
                        'id' => 'q2',
                        'name' => 'Какие каналы связи вы использовали?',
                        'isRequired' => true,
                        'isScore' => false,
                        'type' => 1,
                        'answers' => [
                            ['id' => 'a1', 'name' => 'Онлайн-чат на сайте', 'score' => 0],
                            ['id' => 'a2', 'name' => 'Телефон горячей линии', 'score' => 0],
                            ['id' => 'a3', 'name' => 'Электронная почта', 'score' => 0],
                            ['id' => 'a4', 'name' => 'Telegram-бот', 'score' => 0],
                        ],
                    ],
                    [
                        'id' => 'q3',
                        'name' => 'Насколько быстро был решён ваш вопрос?',
                        'isRequired' => true,
                        'isScore' => true,
                        'type' => 0,
                        'answers' => [
                            ['id' => 'a1', 'name' => 'Менее 15 минут', 'score' => 5],
                            ['id' => 'a2', 'name' => 'В течение часа', 'score' => 4],
                            ['id' => 'a3', 'name' => 'В течение дня', 'score' => 2],
                            ['id' => 'a4', 'name' => 'Более суток', 'score' => 0],
                        ],
                    ],
                    [
                        'id' => 'q4',
                        'name' => 'Порекомендуете ли вы нас коллегам?',
                        'isRequired' => false,
                        'isScore' => false,
                        'type' => 0,
                        'answers' => [
                            ['id' => 'a1', 'name' => 'Да, обязательно', 'score' => 0],
                            ['id' => 'a2', 'name' => 'Скорее да', 'score' => 0],
                            ['id' => 'a3', 'name' => 'Затрудняюсь ответить', 'score' => 0],
                            ['id' => 'a4', 'name' => 'Нет', 'score' => 0],
                        ],
                    ],
                ],
                'submissions_count' => 34,
                'weights' => [
                    'q1' => [46, 30, 16, 8],
                    'q2' => [50, 35, 25, 40],
                    'q3' => [38, 34, 20, 8],
                    'q4' => [48, 30, 15, 7],
                ],
                'spread_days' => 28,
            ],
            [
                'title'  => 'Удовлетворённость сотрудников условиями труда',
                'status' => 'publish',
                'days_ago' => 4,
                'questions' => [
                    [
                        'id' => 'q1',
                        'name' => 'Оцените комфорт вашего рабочего пространства',
                        'isRequired' => true,
                        'isScore' => true,
                        'type' => 0,
                        'answers' => [
                            ['id' => 'a1', 'name' => 'Полностью устраивает', 'score' => 5],
                            ['id' => 'a2', 'name' => 'В целом комфортно', 'score' => 4],
                            ['id' => 'a3', 'name' => 'Требует улучшений', 'score' => 2],
                        ],
                    ],
                    [
                        'id' => 'q2',
                        'name' => 'Какие бонусы для вас наиболее важны?',
                        'isRequired' => true,
                        'isScore' => false,
                        'type' => 1,
                        'answers' => [
                            ['id' => 'a1', 'name' => 'ДМС', 'score' => 0],
                            ['id' => 'a2', 'name' => 'Удалённый формат', 'score' => 0],
                            ['id' => 'a3', 'name' => 'Оплата обучения', 'score' => 0],
                            ['id' => 'a4', 'name' => 'Компенсация спорта', 'score' => 0],
                            ['id' => 'a5', 'name' => 'Премии за результат', 'score' => 0],
                        ],
                    ],
                    [
                        'id' => 'q3',
                        'name' => 'Как вы оцениваете взаимодействие внутри команды?',
                        'isRequired' => true,
                        'isScore' => true,
                        'type' => 0,
                        'answers' => [
                            ['id' => 'a1', 'name' => 'Высокий уровень доверия', 'score' => 5],
                            ['id' => 'a2', 'name' => 'Нормальное рабочее', 'score' => 3],
                            ['id' => 'a3', 'name' => 'Есть сложности', 'score' => 1],
                        ],
                    ],
                ],
                'submissions_count' => 24,
                'weights' => [
                    'q1' => [42, 40, 18],
                    'q2' => [55, 65, 38, 30, 60],
                    'q3' => [52, 36, 12],
                ],
                'spread_days' => 21,
            ],
            [
                'title'  => 'Обратная связь по корпоративному обучению',
                'status' => 'publish',
                'days_ago' => 1,
                'questions' => [
                    [
                        'id' => 'q1',
                        'name' => 'Насколько полезным оказался материал курса?',
                        'isRequired' => true,
                        'isScore' => true,
                        'type' => 0,
                        'answers' => [
                            ['id' => 'a1', 'name' => 'Очень полезно', 'score' => 5],
                            ['id' => 'a2', 'name' => 'Скорее полезно', 'score' => 4],
                            ['id' => 'a3', 'name' => 'Частично полезно', 'score' => 2],
                        ],
                    ],
                    [
                        'id' => 'q2',
                        'name' => 'Какой формат занятий вам понравился больше?',
                        'isRequired' => true,
                        'isScore' => false,
                        'type' => 0,
                        'answers' => [
                            ['id' => 'a1', 'name' => 'Практические воркшопы', 'score' => 0],
                            ['id' => 'a2', 'name' => 'Короткие видеоуроки', 'score' => 0],
                            ['id' => 'a3', 'name' => 'Разбор кейсов', 'score' => 0],
                        ],
                    ],
                ],
                'submissions_count' => 16,
                'weights' => [
                    'q1' => [56, 32, 12],
                    'q2' => [48, 22, 30],
                ],
                'spread_days' => 14,
            ],
            [
                'title'  => 'Индекс удовлетворённости работой — 2026',
                'status' => 'publish',
                'days_ago' => 0,
                'questions' => [
                    [
                        'id' => 'q1',
                        'name' => 'Как вы в целом оцениваете удовлетворённость работой?',
                        'isRequired' => true,
                        'isScore' => true,
                        'type' => 0,
                        'answers' => [
                            ['id' => 'a1', 'name' => 'Полностью удовлетворён', 'score' => 5],
                            ['id' => 'a2', 'name' => 'Скорее удовлетворён', 'score' => 4],
                            ['id' => 'a3', 'name' => 'Затрудняюсь ответить', 'score' => 3],
                            ['id' => 'a4', 'name' => 'Скорее не удовлетворён', 'score' => 2],
                            ['id' => 'a5', 'name' => 'Полностью не удовлетворён', 'score' => 1],
                        ],
                    ],
                    [
                        'id' => 'q2',
                        'name' => 'Какие факторы для вас наиболее важны в работе?',
                        'isRequired' => true,
                        'isScore' => false,
                        'type' => 1,
                        'answers' => [
                            ['id' => 'a1', 'name' => 'Заработная плата', 'score' => 0],
                            ['id' => 'a2', 'name' => 'Карьерный рост', 'score' => 0],
                            ['id' => 'a3', 'name' => 'Обучение и развитие', 'score' => 0],
                            ['id' => 'a4', 'name' => 'Гибкий график', 'score' => 0],
                            ['id' => 'a5', 'name' => 'Удалённая работа', 'score' => 0],
                            ['id' => 'a6', 'name' => 'Отношения в коллективе', 'score' => 0],
                            ['id' => 'a7', 'name' => 'Стабильность компании', 'score' => 0],
                            ['id' => 'a8', 'name' => 'Социальный пакет', 'score' => 0],
                        ],
                    ],
                    [
                        'id' => 'q3',
                        'name' => 'Насколько вы согласны с утверждением «Моя работа интересна и разнообразна»?',
                        'isRequired' => true,
                        'isScore' => true,
                        'type' => 0,
                        'answers' => [
                            ['id' => 'a1', 'name' => 'Полностью согласен', 'score' => 5],
                            ['id' => 'a2', 'name' => 'Скорее согласен', 'score' => 4],
                            ['id' => 'a3', 'name' => 'Нейтрально', 'score' => 3],
                            ['id' => 'a4', 'name' => 'Скорее не согласен', 'score' => 2],
                            ['id' => 'a5', 'name' => 'Полностью не согласен', 'score' => 1],
                        ],
                    ],
                    [
                        'id' => 'q4',
                        'name' => 'Как часто вы испытываете перегрузку на работе?',
                        'isRequired' => true,
                        'isScore' => true,
                        'type' => 0,
                        'answers' => [
                            ['id' => 'a1', 'name' => 'Ежедневно', 'score' => 1],
                            ['id' => 'a2', 'name' => 'Несколько раз в неделю', 'score' => 2],
                            ['id' => 'a3', 'name' => 'Несколько раз в месяц', 'score' => 3],
                            ['id' => 'a4', 'name' => 'Редко', 'score' => 4],
                            ['id' => 'a5', 'name' => 'Никогда', 'score' => 5],
                        ],
                    ],
                    [
                        'id' => 'q5',
                        'name' => 'Какой формат работы для вас предпочтителен?',
                        'isRequired' => true,
                        'isScore' => false,
                        'type' => 0,
                        'answers' => [
                            ['id' => 'a1', 'name' => 'Офис', 'score' => 0],
                            ['id' => 'a2', 'name' => 'Гибрид', 'score' => 0],
                            ['id' => 'a3', 'name' => 'Удалённо', 'score' => 0],
                            ['id' => 'a4', 'name' => 'Не имеет значения', 'score' => 0],
                        ],
                    ],
                    [
                        'id' => 'q6',
                        'name' => 'Что бы вы улучшили в первую очередь?',
                        'isRequired' => false,
                        'isScore' => false,
                        'type' => 1,
                        'answers' => [
                            ['id' => 'a1', 'name' => 'Условия офиса', 'score' => 0],
                            ['id' => 'a2', 'name' => 'Внутренние коммуникации', 'score' => 0],
                            ['id' => 'a3', 'name' => 'Признание и обратная связь', 'score' => 0],
                            ['id' => 'a4', 'name' => 'Обучение и развитие', 'score' => 0],
                            ['id' => 'a5', 'name' => 'Процессы и инструменты', 'score' => 0],
                            ['id' => 'a6', 'name' => 'Социальные программы', 'score' => 0],
                        ],
                    ],
                ],
                'submissions_count' => 28,
                'weights' => [
                    'q1' => [30, 40, 12, 12, 6],
                    'q2' => [75, 55, 48, 50, 42, 58, 62, 38],
                    'q3' => [26, 38, 18, 12, 6],
                    'q4' => [8, 18, 26, 30, 18],
                    'q5' => [24, 42, 24, 10],
                    'q6' => [35, 42, 38, 46, 32, 28],
                ],
                'spread_days' => 21,
            ],
            [
                'title'  => 'Опрос по планированию летнего мероприятия',
                'status' => 'draft',
                'days_ago' => 0,
                'questions' => [
                    [
                        'id' => 'q1',
                        'name' => 'Какой формат вы предпочитаете?',
                        'isRequired' => true,
                        'isScore' => false,
                        'type' => 0,
                        'answers' => [
                            ['id' => 'a1', 'name' => 'Выезд на природу', 'score' => 0],
                            ['id' => 'a2', 'name' => 'Городской квест', 'score' => 0],
                            ['id' => 'a3', 'name' => 'Ресторан и квиз', 'score' => 0],
                        ],
                    ],
                ],
                'submissions_count' => 0,
                'weights' => [],
                'spread_days' => 0,
            ],
        ];

        $ankets_created = 0;
        $submissions_created = 0;
        $today_ts = current_time('timestamp');

        // Детерминированный генератор для воспроизводимых графиков
        mt_srand(20261221);

        foreach ($demo_ankets as $cfg) {
            $updated_date = date('Y-m-d', $today_ts - ($cfg['days_ago'] * DAY_IN_SECONDS));
            $post_id = wp_insert_post([
                'post_type'   => 'anket',
                'post_title'  => $cfg['title'],
                'post_status' => $cfg['status'],
                'post_author' => $manager,
            ]);

            if (is_wp_error($post_id) || !$post_id) {
                continue;
            }

            update_post_meta($post_id, '_anketa_questions', wp_json_encode($cfg['questions'], JSON_UNESCAPED_UNICODE));
            update_post_meta($post_id, '_anketa_assigned_users', [$manager, $emp1, $emp2]);
            update_post_meta($post_id, '_anketa_updated_at', $updated_date);
            $ankets_created++;

            $count = (int) $cfg['submissions_count'];
            $spread = max(1, (int) $cfg['spread_days']);

            for ($i = 0; $i < $count; $i++) {
                // Распределяем ответы по дням с небольшими всплесками
                $day_offset = mt_rand(0, $spread - 1);
                $sub_date = date('Y-m-d', $today_ts - ($day_offset * DAY_IN_SECONDS));
                $emp_id = $employees[$i % count($employees)];

                $filled = [];
                $total_score = 0;

                foreach ($cfg['questions'] as $q) {
                    $q_weights = $cfg['weights'][$q['id']] ?? array_fill(0, count($q['answers']), 10);
                    $chosen_names = [];
                    $chosen_scores = [];

                    if ((int) $q['type'] === 1) {
                        foreach ($q['answers'] as $a_idx => $ans) {
                            $chance = $q_weights[$a_idx] ?? 30;
                            if (mt_rand(1, 100) <= $chance) {
                                $chosen_names[] = $ans['name'];
                                $sc = !empty($q['isScore']) ? (int) $ans['score'] : 0;
                                $chosen_scores[] = $sc;
                                $total_score += $sc;
                            }
                        }
                        if (empty($chosen_names)) {
                            $first = $q['answers'][0];
                            $chosen_names[] = $first['name'];
                            $sc = !empty($q['isScore']) ? (int) $first['score'] : 0;
                            $chosen_scores[] = $sc;
                            $total_score += $sc;
                        }
                    } else {
                        $pick = self::weighted_pick($q_weights);
                        $ans = $q['answers'][$pick] ?? $q['answers'][0];
                        $chosen_names[] = $ans['name'];
                        $sc = !empty($q['isScore']) ? (int) $ans['score'] : 0;
                        $chosen_scores[] = $sc;
                        $total_score += $sc;
                    }

                    $filled[] = [
                        'id'      => $q['id'],
                        'name'    => $q['name'],
                        'type'    => (int) $q['type'],
                        'isScore' => !empty($q['isScore']),
                        'answers' => $chosen_names,
                        'scores'  => $chosen_scores,
                    ];
                }

                Anketa_DB::insert_submission($post_id, $filled, $total_score, $sub_date, null, $emp_id);
                $submissions_created++;
            }
        }

        // Синхронизируем счётчики ответов сотрудников
        foreach ($employees as $eid) {
            update_user_meta($eid, '_anketa_answer_quantity', Anketa_DB::count_employee_answers($eid));
        }

        return [
            'skipped'     => false,
            'users'       => $users_created,
            'ankets'      => $ankets_created,
            'submissions' => $submissions_created,
        ];
    }

    private static function ensure_user(
        string $login,
        string $email,
        string $password,
        string $display_name,
        string $role,
        int $head_id,
        int &$created_counter
    ): int {
        $existing = get_user_by('email', $email);
        if ($existing) {
            $uid = (int) $existing->ID;
        } else {
            $uid = wp_insert_user([
                'user_login'   => $login,
                'user_email'   => $email,
                'user_pass'    => $password,
                'display_name' => $display_name,
                'first_name'   => $display_name,
                'role'         => 'subscriber',
            ]);
            if (is_wp_error($uid)) {
                return (int) get_current_user_id();
            }
            $created_counter++;
        }

        update_user_meta($uid, '_anketa_role', $role);
        if ($head_id > 0) {
            update_user_meta($uid, '_anketa_head_id', $head_id);
        }
        return (int) $uid;
    }

    private static function weighted_pick(array $weights): int {
        $sum = array_sum($weights);
        if ($sum <= 0) {
            return 0;
        }
        $r = mt_rand(1, $sum);
        $acc = 0;
        foreach ($weights as $idx => $w) {
            $acc += $w;
            if ($r <= $acc) {
                return (int) $idx;
            }
        }
        return 0;
    }
}
