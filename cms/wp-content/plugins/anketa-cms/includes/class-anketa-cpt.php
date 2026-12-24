<?php

if (!defined('ABSPATH')) {
    exit;
}

class Anketa_CPT {
    public static function init(): void {
        add_action('init', [__CLASS__, 'register']);
        add_action('add_meta_boxes', [__CLASS__, 'add_meta_boxes']);
        add_action('save_post_anket', [__CLASS__, 'save_meta'], 10, 2);
        add_filter('manage_anket_posts_columns', [__CLASS__, 'columns']);
        add_action('manage_anket_posts_custom_column', [__CLASS__, 'column_content'], 10, 2);
        add_action('before_delete_post', [__CLASS__, 'cleanup_submissions']);
    }

    public static function register(): void {
        register_post_type('anket', [
            'labels' => [
                'name'               => 'Анкеты',
                'singular_name'      => 'Анкета',
                'add_new'            => 'Создать анкету',
                'add_new_item'       => 'Новая анкета',
                'edit_item'          => 'Редактировать анкету',
                'new_item'           => 'Новая анкета',
                'view_item'          => 'Открыть анкету',
                'search_items'       => 'Поиск анкет',
                'not_found'          => 'Анкеты не найдены',
                'not_found_in_trash' => 'В корзине анкет нет',
                'menu_name'          => 'Анкеты',
            ],
            'public'             => false,
            'show_ui'            => true,
            'show_in_menu'       => 'anketa-dashboard',
            'supports'           => ['title', 'author'],
            'capability_type'    => 'post',
            'map_meta_cap'       => true,
            'has_archive'        => false,
            'rewrite'            => false,
            'show_in_rest'       => false,
        ]);
    }

    public static function columns(array $columns): array {
        $new = [];
        $new['cb'] = $columns['cb'];
        $new['title'] = 'Название анкеты';
        $new['anket_status'] = 'Статус';
        $new['anket_questions'] = 'Вопросов';
        $new['anket_answers'] = 'Ответов';
        $new['anket_updated'] = 'Обновлена';
        $new['anket_links'] = 'Действия';
        return $new;
    }

    public static function column_content(string $column, int $post_id): void {
        $post = get_post($post_id);
        if (!$post) {
            return;
        }
        switch ($column) {
            case 'anket_status':
                if ($post->post_status === 'publish') {
                    echo '<span style="background:#e6dffb;color:#3d2d7b;padding:3px 10px;border-radius:12px;font-weight:500;">Опубликована</span>';
                } else {
                    echo '<span style="background:#ecebf0;color:#555;padding:3px 10px;border-radius:12px;">Черновик</span>';
                }
                break;
            case 'anket_questions':
                echo esc_html((string) count(Anketa_DB::get_questions($post_id)));
                break;
            case 'anket_answers':
                echo '<strong>' . esc_html((string) Anketa_DB::count_submissions($post_id)) . '</strong>';
                break;
            case 'anket_updated':
                $updated = get_post_meta($post_id, '_anketa_updated_at', true) ?: substr($post->post_modified, 0, 10);
                echo esc_html(mysql2date('d.m.Y', $updated . ' 00:00:00'));
                break;
            case 'anket_links':
                $results_url = home_url('/anket/' . $post_id . '/');
                $fill_url = home_url('/anket/' . $post_id . '/fill/');
                echo '<a href="' . esc_url($results_url) . '" target="_blank">Графики</a> | ';
                echo '<a href="' . esc_url($fill_url) . '" target="_blank">Пройти</a>';
                break;
        }
    }

    public static function add_meta_boxes(): void {
        add_meta_box(
            'anketa_questions_box',
            'Вопросы и варианты ответов',
            [__CLASS__, 'render_questions_metabox'],
            'anket',
            'normal',
            'high'
        );
        add_meta_box(
            'anketa_links_box',
            'Ссылки и шорткод',
            [__CLASS__, 'render_links_metabox'],
            'anket',
            'side',
            'default'
        );
    }

    public static function render_links_metabox(WP_Post $post): void {
        $results_url = home_url('/anket/' . $post->ID . '/');
        $fill_url = home_url('/anket/' . $post->ID . '/fill/');
        $count = Anketa_DB::count_submissions($post->ID);
        ?>
        <p><strong>Ответов собрано:</strong> <?php echo esc_html((string) $count); ?></p>
        <p>
            <a class="button button-primary" style="width:100%;text-align:center;margin-bottom:6px;" href="<?php echo esc_url($results_url); ?>" target="_blank">Открыть графики и результаты</a>
            <a class="button" style="width:100%;text-align:center;" href="<?php echo esc_url($fill_url); ?>" target="_blank">Открыть форму прохождения</a>
        </p>
        <p style="margin-top:10px;"><strong>Шорткод графиков:</strong></p>
        <code style="display:block;padding:6px 8px;background:#f4f2fb;border-radius:6px;">[anketa_stats id="<?php echo esc_attr((string) $post->ID); ?>"]</code>
        <?php
    }

    public static function render_questions_metabox(WP_Post $post): void {
        wp_nonce_field('anketa_save_questions', 'anketa_questions_nonce');
        $questions = Anketa_DB::get_questions($post->ID);
        $json = wp_json_encode($questions, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
        ?>
        <p class="description" style="margin-bottom:10px;">
            Удобнее создавать и редактировать анкеты в <a href="<?php echo esc_url(home_url('/anket/create/')); ?>" target="_blank">визуальном конструкторе на сайте</a>.
            Здесь вопросы отображаются в структурированном JSON-формате (`type`: `0` — один вариант, `1` — несколько вариантов).
        </p>
        <div id="anketa-admin-questions-preview" style="margin-bottom:12px;">
            <?php if (empty($questions)): ?>
                <p><em>Вопросы ещё не добавлены.</em></p>
            <?php else: ?>
                <ol style="margin-left:18px;">
                    <?php foreach ($questions as $q): ?>
                        <li style="margin-bottom:8px;">
                            <strong><?php echo esc_html($q['name']); ?></strong>
                            <span style="color:#666;font-size:12px;">
                                (<?php echo ((int) ($q['type'] ?? 0) === 1) ? 'Несколько вариантов' : 'Один вариант'; ?>
                                <?php echo !empty($q['isRequired']) ? ', обязательный' : ''; ?>
                                <?php echo !empty($q['isScore']) ? ', с баллами' : ''; ?>)
                            </span>
                            <ul style="list-style:disc;margin:4px 0 0 18px;">
                                <?php foreach (($q['answers'] ?? []) as $ans): ?>
                                    <li>
                                        <?php echo esc_html($ans['name']); ?>
                                        <?php if (!empty($q['isScore'])): ?>
                                            <span style="color:#866EE8;font-weight:600;">— <?php echo esc_html((string) ($ans['score'] ?? 0)); ?> б.</span>
                                        <?php endif; ?>
                                    </li>
                                <?php endforeach; ?>
                            </ul>
                        </li>
                    <?php endforeach; ?>
                </ol>
            <?php endif; ?>
        </div>
        <details>
            <summary style="cursor:pointer;font-weight:600;margin-bottom:6px;">Редактировать JSON вопросов</summary>
            <textarea name="anketa_questions_json" rows="12" style="width:100%;font-family:monospace;font-size:12px;"><?php echo esc_textarea($json ?: '[]'); ?></textarea>
        </details>
        <?php
    }

    public static function save_meta(int $post_id, WP_Post $post): void {
        if (!isset($_POST['anketa_questions_nonce']) || !wp_verify_nonce($_POST['anketa_questions_nonce'], 'anketa_save_questions')) {
            return;
        }
        if (defined('DOING_AUTOSAVE') && DOING_AUTOSAVE) {
            return;
        }
        if (!current_user_can('edit_post', $post_id)) {
            return;
        }
        if (isset($_POST['anketa_questions_json'])) {
            $raw = wp_unslash($_POST['anketa_questions_json']);
            $sanitized = Anketa_DB::sanitize_questions($raw);
            update_post_meta($post_id, '_anketa_questions', wp_json_encode($sanitized, JSON_UNESCAPED_UNICODE));
        }
        update_post_meta($post_id, '_anketa_updated_at', current_time('Y-m-d'));
    }

    public static function cleanup_submissions(int $post_id): void {
        if (get_post_type($post_id) !== 'anket') {
            return;
        }
        global $wpdb;
        $table = Anketa_DB::table_submissions();
        $wpdb->delete($table, ['anket_id' => $post_id], ['%d']);
    }
}
