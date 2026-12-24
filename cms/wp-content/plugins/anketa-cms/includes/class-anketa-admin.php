<?php

if (!defined('ABSPATH')) {
    exit;
}

class Anketa_Admin {
    public static function init(): void {
        add_action('admin_menu', [__CLASS__, 'register_menu']);
    }

    public static function register_menu(): void {
        add_menu_page(
            'Анкета CMS',
            'Анкета CMS',
            'manage_options',
            'anketa-dashboard',
            [__CLASS__, 'render_dashboard'],
            'dashicons-chart-bar',
            25
        );

        add_submenu_page(
            'anketa-dashboard',
            'Обзор системы',
            'Обзор',
            'manage_options',
            'anketa-dashboard',
            [__CLASS__, 'render_dashboard']
        );

        add_submenu_page(
            'anketa-dashboard',
            'Все ответы',
            'Ответы',
            'manage_options',
            'anketa-submissions',
            [__CLASS__, 'render_submissions']
        );
    }

    public static function render_dashboard(): void {
        if (!current_user_can('manage_options')) {
            return;
        }

        $notice = '';
        if (isset($_POST['anketa_seed_action']) && check_admin_referer('anketa_seed_nonce')) {
            $res = Anketa_Seeder::run(true);
            $notice = sprintf(
                'Демо-данные пересозданы: анкет %d, заполнений %d.',
                $res['ankets'],
                $res['submissions']
            );
        }

        $counts = wp_count_posts('anket');
        $pub = (int) ($counts->publish ?? 0);
        $draft = (int) ($counts->draft ?? 0);

        global $wpdb;
        $table = Anketa_DB::table_submissions();
        $total_subs = (int) $wpdb->get_var("SELECT COUNT(*) FROM {$table}");
        $last_7 = (int) $wpdb->get_var($wpdb->prepare(
            "SELECT COUNT(*) FROM {$table} WHERE submitted_date >= %s",
            date('Y-m-d', current_time('timestamp') - 6 * DAY_IN_SECONDS)
        ));
        $emp_count = count(get_users([
            'meta_key'   => '_anketa_role',
            'meta_value' => 'EMPLOYEE',
            'fields'     => 'ID',
        ]));
        ?>
        <div class="wrap">
            <h1>Анкета CMS — Панель управления</h1>
            <?php if ($notice): ?>
                <div class="notice notice-success is-dismissible"><p><?php echo esc_html($notice); ?></p></div>
            <?php endif; ?>

            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:16px;margin:20px 0;">
                <div style="background:#fff;border:1px solid #dcdcde;border-left:4px solid #866EE8;padding:16px;border-radius:8px;">
                    <div style="color:#666;font-size:13px;">Опубликовано анкет</div>
                    <div style="font-size:28px;font-weight:700;margin-top:4px;"><?php echo esc_html((string) $pub); ?></div>
                </div>
                <div style="background:#fff;border:1px solid #dcdcde;border-left:4px solid #b5b2c2;padding:16px;border-radius:8px;">
                    <div style="color:#666;font-size:13px;">Черновиков</div>
                    <div style="font-size:28px;font-weight:700;margin-top:4px;"><?php echo esc_html((string) $draft); ?></div>
                </div>
                <div style="background:#fff;border:1px solid #dcdcde;border-left:4px solid #57B157;padding:16px;border-radius:8px;">
                    <div style="color:#666;font-size:13px;">Всего ответов</div>
                    <div style="font-size:28px;font-weight:700;margin-top:4px;"><?php echo esc_html((string) $total_subs); ?></div>
                </div>
                <div style="background:#fff;border:1px solid #dcdcde;border-left:4px solid #AFD8F8;padding:16px;border-radius:8px;">
                    <div style="color:#666;font-size:13px;">Ответов за 7 дней</div>
                    <div style="font-size:28px;font-weight:700;margin-top:4px;"><?php echo esc_html((string) $last_7); ?></div>
                </div>
                <div style="background:#fff;border:1px solid #dcdcde;border-left:4px solid #F5CC4A;padding:16px;border-radius:8px;">
                    <div style="color:#666;font-size:13px;">Сотрудников</div>
                    <div style="font-size:28px;font-weight:700;margin-top:4px;"><?php echo esc_html((string) $emp_count); ?></div>
                </div>
            </div>

            <div style="background:#fff;border:1px solid #dcdcde;padding:20px;border-radius:8px;max-width:720px;">
                <h2 style="margin-top:0;">Быстрые действия</h2>
                <p>
                    <a class="button button-primary" href="<?php echo esc_url(home_url('/ankets/')); ?>" target="_blank">Открыть сайт</a>
                    <a class="button" href="<?php echo esc_url(home_url('/anket/create/')); ?>" target="_blank">Конструктор анкет</a>
                    <a class="button" href="<?php echo esc_url(admin_url('edit.php?post_type=anket')); ?>">Список анкет в WP</a>
                    <a class="button" href="<?php echo esc_url(admin_url('admin.php?page=anketa-submissions')); ?>">Журнал ответов</a>
                </p>
                <hr />
                <form method="post">
                    <?php wp_nonce_field('anketa_seed_nonce'); ?>
                    <p class="description">Восстановление стартовых демо-анкет и ~74 заполненных ответов за последний месяц (текущие анкеты будут заменены).</p>
                    <button type="submit" name="anketa_seed_action" class="button" onclick="return confirm('Пересоздать все демо-данные?');">Восстановить демо-данные</button>
                </form>
            </div>
        </div>
        <?php
    }

    public static function render_submissions(): void {
        if (!current_user_can('manage_options')) {
            return;
        }

        if (isset($_GET['delete_sub'], $_GET['_wpnonce']) && wp_verify_nonce($_GET['_wpnonce'], 'anketa_del_sub_' . (int) $_GET['delete_sub'])) {
            Anketa_DB::delete_submission((int) $_GET['delete_sub']);
            echo '<div class="notice notice-success is-dismissible"><p>Ответ удалён.</p></div>';
        }

        $filter_anket = isset($_GET['anket_id']) ? (int) $_GET['anket_id'] : 0;
        $ankets = get_posts([
            'post_type'      => 'anket',
            'post_status'    => ['publish', 'draft'],
            'posts_per_page' => -1,
        ]);
        $titles = [];
        foreach ($ankets as $a) {
            $titles[$a->ID] = $a->post_title;
        }

        global $wpdb;
        $table = Anketa_DB::table_submissions();
        if ($filter_anket > 0) {
            $rows = $wpdb->get_results($wpdb->prepare(
                "SELECT * FROM {$table} WHERE anket_id = %d ORDER BY id DESC LIMIT 200",
                $filter_anket
            ), ARRAY_A);
        } else {
            $rows = $wpdb->get_results("SELECT * FROM {$table} ORDER BY id DESC LIMIT 200", ARRAY_A);
        }
        ?>
        <div class="wrap">
            <h1>Ответы (заполненные анкеты)</h1>

            <form method="get" style="margin:12px 0;">
                <input type="hidden" name="page" value="anketa-submissions" />
                <select name="anket_id">
                    <option value="0">Все анкеты</option>
                    <?php foreach ($ankets as $a): ?>
                        <option value="<?php echo esc_attr((string) $a->ID); ?>" <?php selected($filter_anket, $a->ID); ?>>
                            <?php echo esc_html($a->post_title); ?>
                        </option>
                    <?php endforeach; ?>
                </select>
                <button type="submit" class="button">Фильтровать</button>
            </form>

            <table class="wp-list-table widefat fixed striped">
                <thead>
                    <tr>
                        <th style="width:60px;">ID</th>
                        <th>Анкета</th>
                        <th style="width:110px;">Дата</th>
                        <th style="width:80px;">Баллы</th>
                        <th>Ответы</th>
                        <th style="width:90px;">Действие</th>
                    </tr>
                </thead>
                <tbody>
                    <?php if (empty($rows)): ?>
                        <tr><td colspan="6">Ответов пока нет.</td></tr>
                    <?php else: ?>
                        <?php foreach ($rows as $row): ?>
                            <?php
                            $ans_list = json_decode($row['answers_json'], true) ?: [];
                            $del_url = wp_nonce_url(
                                admin_url('admin.php?page=anketa-submissions&delete_sub=' . (int) $row['id'] . ($filter_anket ? '&anket_id=' . $filter_anket : '')),
                                'anketa_del_sub_' . (int) $row['id']
                            );
                            ?>
                            <tr>
                                <td>#<?php echo esc_html((string) $row['id']); ?></td>
                                <td>
                                    <a href="<?php echo esc_url(home_url('/anket/' . (int) $row['anket_id'] . '/')); ?>" target="_blank">
                                        <?php echo esc_html($titles[(int) $row['anket_id']] ?? ('Анкета #' . $row['anket_id'])); ?>
                                    </a>
                                </td>
                                <td><?php echo esc_html(mysql2date('d.m.Y', $row['submitted_date'] . ' 00:00:00')); ?></td>
                                <td><strong><?php echo esc_html((string) $row['total_score']); ?></strong></td>
                                <td style="font-size:12px;">
                                    <?php foreach ($ans_list as $fq): ?>
                                        <div><strong><?php echo esc_html($fq['name'] ?? ''); ?>:</strong> <?php echo esc_html(implode(', ', $fq['answers'] ?? [])); ?></div>
                                    <?php endforeach; ?>
                                </td>
                                <td><a href="<?php echo esc_url($del_url); ?>" style="color:#b32d2e;" onclick="return confirm('Удалить этот ответ?');">Удалить</a></td>
                            </tr>
                        <?php endforeach; ?>
                    <?php endif; ?>
                </tbody>
            </table>
        </div>
        <?php
    }
}
