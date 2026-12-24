<?php

if (!defined('ABSPATH')) {
    exit;
}

class Anketa_REST {
    public static function init(): void {
        add_action('rest_api_init', [__CLASS__, 'register_routes']);
    }

    public static function can_write(WP_REST_Request $request): bool {
        if (current_user_can('edit_posts')) {
            return true;
        }
        $nonce = $request->get_header('X-Anketa-Nonce');
        if ($nonce && wp_verify_nonce($nonce, 'anketa_action')) {
            return true;
        }
        return false;
    }

    public static function can_manage_account(WP_REST_Request $request): bool {
        return is_user_logged_in();
    }

    public static function register_routes(): void {
        register_rest_route('anketa/v1', '/health', [
            'methods'             => 'GET',
            'callback'            => [__CLASS__, 'health'],
            'permission_callback' => '__return_true',
        ]);

        // Анкеты
        register_rest_route('anketa/v1', '/ankets', [
            [
                'methods'             => 'GET',
                'callback'            => [__CLASS__, 'list_ankets'],
                'permission_callback' => '__return_true',
            ],
            [
                'methods'             => 'POST',
                'callback'            => [__CLASS__, 'create_anket'],
                'permission_callback' => [__CLASS__, 'can_write'],
            ],
        ]);

        register_rest_route('anketa/v1', '/ankets/(?P<id>\d+)', [
            [
                'methods'             => 'GET',
                'callback'            => [__CLASS__, 'get_anket'],
                'permission_callback' => '__return_true',
            ],
            [
                'methods'             => 'PUT,PATCH',
                'callback'            => [__CLASS__, 'update_anket'],
                'permission_callback' => [__CLASS__, 'can_write'],
            ],
            [
                'methods'             => 'DELETE',
                'callback'            => [__CLASS__, 'delete_anket'],
                'permission_callback' => [__CLASS__, 'can_write'],
            ],
        ]);

        // Публичное прохождение анкеты
        register_rest_route('anketa/v1', '/ankets/(?P<id>\d+)/submit', [
            'methods'             => 'POST',
            'callback'            => [__CLASS__, 'submit_anket'],
            'permission_callback' => '__return_true',
        ]);

        // Авторизация
        register_rest_route('anketa/v1', '/auth/login', [
            'methods'             => 'POST',
            'callback'            => [__CLASS__, 'login'],
            'permission_callback' => '__return_true',
        ]);
        register_rest_route('anketa/v1', '/auth/register', [
            'methods'             => 'POST',
            'callback'            => [__CLASS__, 'register_user'],
            'permission_callback' => '__return_true',
        ]);
        register_rest_route('anketa/v1', '/auth/logout', [
            'methods'             => 'POST',
            'callback'            => [__CLASS__, 'logout'],
            'permission_callback' => '__return_true',
        ]);
        register_rest_route('anketa/v1', '/auth/me', [
            'methods'             => 'GET',
            'callback'            => [__CLASS__, 'me'],
            'permission_callback' => '__return_true',
        ]);

        // Профиль и сотрудники
        register_rest_route('anketa/v1', '/account', [
            [
                'methods'             => 'GET',
                'callback'            => [__CLASS__, 'get_account'],
                'permission_callback' => [__CLASS__, 'can_manage_account'],
            ],
            [
                'methods'             => 'PUT,PATCH',
                'callback'            => [__CLASS__, 'update_account'],
                'permission_callback' => [__CLASS__, 'can_manage_account'],
            ],
        ]);

        register_rest_route('anketa/v1', '/account/employers', [
            'methods'             => 'POST',
            'callback'            => [__CLASS__, 'create_employer'],
            'permission_callback' => [__CLASS__, 'can_manage_account'],
        ]);

        register_rest_route('anketa/v1', '/account/employers/(?P<id>\d+)', [
            'methods'             => 'DELETE',
            'callback'            => [__CLASS__, 'delete_employer'],
            'permission_callback' => [__CLASS__, 'can_manage_account'],
        ]);
    }

    public static function health(): WP_REST_Response {
        $total = wp_count_posts('anket');
        global $wpdb;
        $table = Anketa_DB::table_submissions();
        $submissions = (int) $wpdb->get_var("SELECT COUNT(*) FROM {$table}");

        return new WP_REST_Response([
            'status'      => 'ok',
            'cms'         => 'WordPress',
            'plugin'      => 'anketa-cms',
            'version'     => ANKETA_CMS_VERSION,
            'ankets'      => (int) ($total->publish ?? 0) + (int) ($total->draft ?? 0),
            'submissions' => $submissions,
        ], 200);
    }

    public static function list_ankets(WP_REST_Request $request): WP_REST_Response {
        $search = sanitize_text_field($request->get_param('search') ?? '');
        $sort = sanitize_key($request->get_param('sort') ?? 'newest');
        $mine = (bool) $request->get_param('mine');

        $args = [
            'post_type'      => 'anket',
            'post_status'    => ['publish', 'draft'],
            'posts_per_page' => -1,
        ];

        if ($search !== '') {
            $args['s'] = $search;
        }
        if ($mine && is_user_logged_in()) {
            $args['author'] = get_current_user_id();
        }

        $posts = get_posts($args);
        $ids = wp_list_pluck($posts, 'ID');
        $counts = Anketa_DB::count_submissions_map($ids);

        $items = [];
        foreach ($posts as $post) {
            $items[] = Anketa_DB::format_anket_summary($post, $counts[$post->ID] ?? 0);
        }

        usort($items, function ($a, $b) use ($sort) {
            switch ($sort) {
                case 'oldest':
                    return strcmp($a['dateLastUpdate'], $b['dateLastUpdate']) ?: ($a['id'] <=> $b['id']);
                case 'alpha':
                    return mb_strcasecmp($a['name'], $b['name']);
                case 'status':
                    return strcmp($a['status'], $b['status']) ?: strcmp($b['dateLastUpdate'], $a['dateLastUpdate']);
                case 'newest':
                default:
                    return strcmp($b['dateLastUpdate'], $a['dateLastUpdate']) ?: ($b['id'] <=> $a['id']);
            }
        });

        return new WP_REST_Response($items, 200);
    }

    public static function get_anket(WP_REST_Request $request): WP_REST_Response {
        $id = (int) $request['id'];
        $post = get_post($id);
        if (!$post || $post->post_type !== 'anket') {
            return new WP_REST_Response(['message' => 'Анкета не найдена'], 404);
        }

        $summary = Anketa_DB::format_anket_summary($post);
        $summary['questions'] = Anketa_DB::get_questions($id);
        $summary['answers'] = Anketa_DB::get_submissions(
            $id,
            $request->get_param('from'),
            $request->get_param('to')
        );

        return new WP_REST_Response($summary, 200);
    }

    public static function create_anket(WP_REST_Request $request): WP_REST_Response {
        $body = $request->get_json_params() ?: [];
        $name = sanitize_text_field($body['name'] ?? '');
        if ($name === '') {
            return new WP_REST_Response(['message' => 'Введите название анкеты'], 400);
        }

        $questions = Anketa_DB::sanitize_questions($body['questions'] ?? []);
        if (empty($questions)) {
            return new WP_REST_Response(['message' => 'Добавьте хотя бы один вопрос с вариантами ответа'], 400);
        }

        $status_param = strtoupper(sanitize_text_field($body['status'] ?? 'PUBLISH'));
        $post_status = ($status_param === 'UNPUBLISH' || $status_param === 'DRAFT') ? 'draft' : 'publish';

        $author_id = is_user_logged_in() ? get_current_user_id() : 0;

        $post_id = wp_insert_post([
            'post_type'   => 'anket',
            'post_title'  => $name,
            'post_status' => $post_status,
            'post_author' => $author_id,
        ]);

        if (is_wp_error($post_id) || !$post_id) {
            return new WP_REST_Response(['message' => 'Не удалось сохранить анкету'], 500);
        }

        update_post_meta($post_id, '_anketa_questions', wp_json_encode($questions, JSON_UNESCAPED_UNICODE));
        update_post_meta($post_id, '_anketa_updated_at', current_time('Y-m-d'));
        if ($author_id) {
            update_post_meta($post_id, '_anketa_assigned_users', [$author_id]);
        }

        do_action('anketa_created', $post_id, $questions);

        $post = get_post($post_id);
        $response = Anketa_DB::format_anket_summary($post, 0);
        $response['questions'] = $questions;

        return new WP_REST_Response($response, 201);
    }

    public static function update_anket(WP_REST_Request $request): WP_REST_Response {
        $id = (int) $request['id'];
        $post = get_post($id);
        if (!$post || $post->post_type !== 'anket') {
            return new WP_REST_Response(['message' => 'Анкета не найдена'], 404);
        }

        $body = $request->get_json_params() ?: [];
        $update = ['ID' => $id];

        if (isset($body['name'])) {
            $name = sanitize_text_field($body['name']);
            if ($name === '') {
                return new WP_REST_Response(['message' => 'Название не может быть пустым'], 400);
            }
            $update['post_title'] = $name;
        }

        if (isset($body['status'])) {
            $st = strtoupper(sanitize_text_field($body['status']));
            $update['post_status'] = ($st === 'UNPUBLISH' || $st === 'DRAFT') ? 'draft' : 'publish';
        }

        wp_update_post($update);

        if (isset($body['questions'])) {
            $questions = Anketa_DB::sanitize_questions($body['questions']);
            update_post_meta($id, '_anketa_questions', wp_json_encode($questions, JSON_UNESCAPED_UNICODE));
        }
        update_post_meta($id, '_anketa_updated_at', current_time('Y-m-d'));

        return new WP_REST_Response(Anketa_DB::format_anket_summary(get_post($id)), 200);
    }

    public static function delete_anket(WP_REST_Request $request): WP_REST_Response {
        $id = (int) $request['id'];
        $post = get_post($id);
        if (!$post || $post->post_type !== 'anket') {
            return new WP_REST_Response(['message' => 'Анкета не найдена'], 404);
        }

        wp_delete_post($id, true);
        return new WP_REST_Response(['deleted' => true, 'id' => $id], 200);
    }

    public static function submit_anket(WP_REST_Request $request): WP_REST_Response {
        $id = (int) $request['id'];
        $post = get_post($id);
        if (!$post || $post->post_type !== 'anket') {
            return new WP_REST_Response(['message' => 'Анкета не найдена'], 404);
        }
        if ($post->post_status !== 'publish') {
            return new WP_REST_Response(['message' => 'Анкета не опубликована и недоступна для заполнения'], 403);
        }

        $questions = Anketa_DB::get_questions($id);
        $body = $request->get_json_params() ?: [];
        $raw_answers = isset($body['answers']) && is_array($body['answers']) ? $body['answers'] : [];

        $filled = [];
        $total_score = 0;

        foreach ($questions as $q) {
            $qid = $q['id'];
            $selected = $raw_answers[$qid] ?? [];
            if (!is_array($selected)) {
                $selected = $selected !== '' ? [$selected] : [];
            }
            $selected = array_values(array_filter(array_map('sanitize_text_field', $selected), fn($v) => $v !== ''));

            if (!empty($q['isRequired']) && empty($selected)) {
                return new WP_REST_Response([
                    'message' => 'Пожалуйста, ответьте на обязательный вопрос: «' . $q['name'] . '»',
                ], 400);
            }

            if (empty($selected)) {
                continue;
            }

            // Валидируем выбранные варианты строго по определению анкеты
            $valid_map = [];
            foreach (($q['answers'] ?? []) as $ans) {
                $valid_map[$ans['name']] = !empty($q['isScore']) ? (int) ($ans['score'] ?? 0) : 0;
            }

            $accepted = [];
            $scores = [];
            foreach ($selected as $val) {
                if (array_key_exists($val, $valid_map)) {
                    $accepted[] = $val;
                    $scores[] = $valid_map[$val];
                    $total_score += $valid_map[$val];
                    if ((int) ($q['type'] ?? 0) === 0) {
                        break; // Для single берём только первый валидный вариант
                    }
                }
            }

            if (!empty($q['isRequired']) && empty($accepted)) {
                return new WP_REST_Response([
                    'message' => 'Выбран некорректный ответ на вопрос: «' . $q['name'] . '»',
                ], 400);
            }

            if (!empty($accepted)) {
                $filled[] = [
                    'id'      => $qid,
                    'name'    => $q['name'],
                    'type'    => (int) ($q['type'] ?? 0),
                    'isScore' => !empty($q['isScore']),
                    'answers' => $accepted,
                    'scores'  => $scores,
                ];
            }
        }

        $employee_id = !empty($body['employeeId']) ? (int) $body['employeeId'] : null;
        if ($employee_id && !get_userdata($employee_id)) {
            $employee_id = null;
        }
        $respondent_id = is_user_logged_in() ? get_current_user_id() : null;

        $submission_id = Anketa_DB::insert_submission(
            $id,
            $filled,
            $total_score,
            current_time('Y-m-d'),
            $respondent_id,
            $employee_id
        );

        do_action('anketa_submission_created', $submission_id, $id, $filled, $total_score);

        return new WP_REST_Response([
            'id'         => $submission_id,
            'anketId'    => $id,
            'totalScore' => $total_score,
            'message'    => 'Спасибо! Ваши ответы успешно сохранены.',
        ], 201);
    }

    public static function login(WP_REST_Request $request): WP_REST_Response {
        $body = $request->get_json_params() ?: [];
        $login = sanitize_text_field($body['email'] ?? ($body['login'] ?? ''));
        $password = (string) ($body['password'] ?? '');

        if ($login === '' || $password === '') {
            return new WP_REST_Response(['message' => 'Введите электронную почту и пароль'], 400);
        }

        if (is_email($login)) {
            $user_obj = get_user_by('email', $login);
            $user_login = $user_obj ? $user_obj->user_login : $login;
        } else {
            $user_login = $login;
        }

        $user = wp_signon([
            'user_login'    => $user_login,
            'user_password' => $password,
            'remember'      => true,
        ], is_ssl());

        if (is_wp_error($user)) {
            return new WP_REST_Response(['message' => 'Неверная почта или пароль'], 401);
        }

        wp_set_current_user($user->ID);

        return new WP_REST_Response([
            'user'      => self::format_user($user),
            'nonce'     => wp_create_nonce('anketa_action'),
            'restNonce' => wp_create_nonce('wp_rest'),
        ], 200);
    }

    public static function register_user(WP_REST_Request $request): WP_REST_Response {
        $body = $request->get_json_params() ?: [];
        $name = sanitize_text_field($body['name'] ?? '');
        $email = sanitize_email($body['email'] ?? '');
        $password = (string) ($body['password'] ?? '');

        if ($name === '' || !is_email($email)) {
            return new WP_REST_Response(['message' => 'Укажите корректное ФИО и электронную почту'], 400);
        }
        if (strlen($password) < 8) {
            return new WP_REST_Response(['message' => 'Пароль должен содержать не менее 8 символов'], 400);
        }
        if (email_exists($email)) {
            return new WP_REST_Response(['message' => 'Пользователь с такой почтой уже существует'], 409);
        }

        $base_login = sanitize_user(strstr($email, '@', true), true);
        if (!$base_login) {
            $base_login = 'user';
        }
        $login = $base_login;
        $i = 1;
        while (username_exists($login)) {
            $login = $base_login . $i++;
        }

        $uid = wp_insert_user([
            'user_login'   => $login,
            'user_email'   => $email,
            'user_pass'    => $password,
            'display_name' => $name,
            'first_name'   => $name,
            'role'         => 'subscriber',
        ]);

        if (is_wp_error($uid)) {
            return new WP_REST_Response(['message' => $uid->get_error_message()], 400);
        }

        update_user_meta($uid, '_anketa_role', 'HEAD');
        wp_set_current_user($uid);
        wp_set_auth_cookie($uid, true, is_ssl());

        $user = get_userdata($uid);

        return new WP_REST_Response([
            'user'      => self::format_user($user),
            'nonce'     => wp_create_nonce('anketa_action'),
            'restNonce' => wp_create_nonce('wp_rest'),
        ], 201);
    }

    public static function logout(): WP_REST_Response {
        wp_logout();
        return new WP_REST_Response(['ok' => true], 200);
    }

    public static function me(): WP_REST_Response {
        if (!is_user_logged_in()) {
            return new WP_REST_Response(['user' => null], 200);
        }
        return new WP_REST_Response(['user' => self::format_user(wp_get_current_user())], 200);
    }

    public static function get_account(): WP_REST_Response {
        $user = wp_get_current_user();
        $uid = (int) $user->ID;

        $employers_query = get_users([
            'meta_key'   => '_anketa_head_id',
            'meta_value' => $uid,
            'orderby'    => 'ID',
            'order'      => 'ASC',
        ]);

        $employers = [];
        foreach ($employers_query as $emp) {
            $employers[] = [
                'id'              => (int) $emp->ID,
                'headId'          => $uid,
                'name'            => $emp->display_name,
                'email'           => $emp->user_email,
                'answer_quantity' => (int) get_user_meta($emp->ID, '_anketa_answer_quantity', true),
            ];
        }

        $posts = get_posts([
            'post_type'      => 'anket',
            'post_status'    => ['publish', 'draft'],
            'author'         => $uid,
            'posts_per_page' => -1,
        ]);

        // Для администратора показываем также все анкеты, если у него нет своих
        if (empty($posts) && current_user_can('manage_options')) {
            $posts = get_posts([
                'post_type'      => 'anket',
                'post_status'    => ['publish', 'draft'],
                'posts_per_page' => -1,
            ]);
        }

        $counts = Anketa_DB::count_submissions_map(wp_list_pluck($posts, 'ID'));
        $ankets = [];
        foreach ($posts as $p) {
            $ankets[] = Anketa_DB::format_anket_summary($p, $counts[$p->ID] ?? 0);
        }

        return new WP_REST_Response([
            'id'        => $uid,
            'name'      => $user->display_name,
            'email'     => $user->user_email,
            'role'      => get_user_meta($uid, '_anketa_role', true) ?: (current_user_can('manage_options') ? 'ADMIN' : 'HEAD'),
            'employers' => $employers,
            'ankets'    => $ankets,
        ], 200);
    }

    public static function update_account(WP_REST_Request $request): WP_REST_Response {
        $user = wp_get_current_user();
        $body = $request->get_json_params() ?: [];

        $name = sanitize_text_field($body['name'] ?? $user->display_name);
        $email = sanitize_email($body['email'] ?? $user->user_email);

        if ($name === '' || !is_email($email)) {
            return new WP_REST_Response(['message' => 'Укажите корректное имя и электронную почту'], 400);
        }

        $existing = get_user_by('email', $email);
        if ($existing && (int) $existing->ID !== (int) $user->ID) {
            return new WP_REST_Response(['message' => 'Эта почта уже используется другим пользователем'], 409);
        }

        $res = wp_update_user([
            'ID'           => $user->ID,
            'display_name' => $name,
            'first_name'   => $name,
            'user_email'   => $email,
        ]);

        if (is_wp_error($res)) {
            return new WP_REST_Response(['message' => $res->get_error_message()], 400);
        }

        return new WP_REST_Response([
            'id'    => (int) $user->ID,
            'name'  => $name,
            'email' => $email,
        ], 200);
    }

    public static function create_employer(WP_REST_Request $request): WP_REST_Response {
        $head_id = get_current_user_id();
        $body = $request->get_json_params() ?: [];
        $name = sanitize_text_field($body['name'] ?? '');
        $email = sanitize_email($body['email'] ?? '');

        if ($name === '' || !is_email($email)) {
            return new WP_REST_Response(['message' => 'Укажите ФИО и корректную почту сотрудника'], 400);
        }
        if (email_exists($email)) {
            return new WP_REST_Response(['message' => 'Пользователь с такой почтой уже существует'], 409);
        }

        $base_login = sanitize_user(strstr($email, '@', true), true) ?: 'emp';
        $login = $base_login;
        $i = 1;
        while (username_exists($login)) {
            $login = $base_login . $i++;
        }

        $uid = wp_insert_user([
            'user_login'   => $login,
            'user_email'   => $email,
            'user_pass'    => wp_generate_password(16, true),
            'display_name' => $name,
            'first_name'   => $name,
            'role'         => 'subscriber',
        ]);

        if (is_wp_error($uid)) {
            return new WP_REST_Response(['message' => $uid->get_error_message()], 400);
        }

        update_user_meta($uid, '_anketa_role', 'EMPLOYEE');
        update_user_meta($uid, '_anketa_head_id', $head_id);
        update_user_meta($uid, '_anketa_answer_quantity', 0);

        return new WP_REST_Response([
            'id'              => (int) $uid,
            'headId'          => $head_id,
            'name'            => $name,
            'email'           => $email,
            'answer_quantity' => 0,
        ], 201);
    }

    public static function delete_employer(WP_REST_Request $request): WP_REST_Response {
        $head_id = get_current_user_id();
        $emp_id = (int) $request['id'];
        $owner = (int) get_user_meta($emp_id, '_anketa_head_id', true);

        if ($owner !== $head_id && !current_user_can('manage_options')) {
            return new WP_REST_Response(['message' => 'Недостаточно прав'], 403);
        }

        require_once ABSPATH . 'wp-admin/includes/user.php';
        $deleted = wp_delete_user($emp_id);
        return new WP_REST_Response(['deleted' => (bool) $deleted, 'id' => $emp_id], $deleted ? 200 : 400);
    }

    private static function format_user(WP_User $user): array {
        return [
            'id'    => (int) $user->ID,
            'name'  => $user->display_name,
            'email' => $user->user_email,
            'role'  => get_user_meta($user->ID, '_anketa_role', true) ?: (user_can($user, 'manage_options') ? 'ADMIN' : 'HEAD'),
        ];
    }
}

if (!function_exists('mb_strcasecmp')) {
    function mb_strcasecmp(string $a, string $b): int {
        return strcmp(mb_strtolower($a, 'UTF-8'), mb_strtolower($b, 'UTF-8'));
    }
}
