<?php

if (!defined('ABSPATH')) {
    exit;
}

class Anketa_Charts_Admin {
    public static function init(): void {
        add_action('admin_menu', [__CLASS__, 'register_menu'], 20);
        add_action('admin_init', [__CLASS__, 'register_settings']);
        add_action('wp_dashboard_setup', [__CLASS__, 'add_dashboard_widget']);
        add_action('add_meta_boxes', [__CLASS__, 'add_stats_metabox']);
    }

    public static function register_menu(): void {
        add_submenu_page(
            'anketa-dashboard',
            'Настройки графиков и аналитики',
            'Настройки графиков',
            'manage_options',
            'anketa-charts-settings',
            [__CLASS__, 'render_settings_page']
        );
    }

    public static function register_settings(): void {
        register_setting('anketa_charts_group', 'anketa_charts_options', [
            'type'              => 'array',
            'sanitize_callback' => [__CLASS__, 'sanitize_options'],
        ]);

        add_settings_section(
            'anketa_charts_main',
            'Отображение диаграмм и экспорта',
            function () {
                echo '<p>Параметры шорткода <code>[anketa_stats id="..."]</code> и страницы результатов.</p>';
            },
            'anketa-charts-settings'
        );

        add_settings_field('accent_color', 'Цвет линии графика', function () {
            $opts = anketa_charts_get_options();
            echo '<input type="color" name="anketa_charts_options[accent_color]" value="' . esc_attr($opts['accent_color']) . '" />';
        }, 'anketa-charts-settings', 'anketa_charts_main');

        add_settings_field('palette_preset', 'Палитра диаграмм', function () {
            $opts = anketa_charts_get_options();
            $presets = [
                'anketa'   => 'Стандартная (как в React-версии)',
                'pastel'   => 'Пастельная',
                'contrast' => 'Контрастная',
            ];
            echo '<select name="anketa_charts_options[palette_preset]">';
            foreach ($presets as $k => $label) {
                echo '<option value="' . esc_attr($k) . '" ' . selected($opts['palette_preset'], $k, false) . '>' . esc_html($label) . '</option>';
            }
            echo '</select>';
        }, 'anketa-charts-settings', 'anketa_charts_main');

        add_settings_field('show_percentages', 'Показывать проценты', function () {
            $opts = anketa_charts_get_options();
            echo '<label><input type="checkbox" name="anketa_charts_options[show_percentages]" value="1" ' . checked(!empty($opts['show_percentages']), true, false) . ' /> Отображать доли (%) в легенде вариантов</label>';
        }, 'anketa-charts-settings', 'anketa_charts_main');

        add_settings_field('show_scores', 'Вкладка «Сводка и баллы»', function () {
            $opts = anketa_charts_get_options();
            echo '<label><input type="checkbox" name="anketa_charts_options[show_scores]" value="1" ' . checked(!empty($opts['show_scores']), true, false) . ' /> Включить аналитику и средние баллы по вопросам</label>';
        }, 'anketa-charts-settings', 'anketa_charts_main');

        add_settings_field('show_csv_export', 'Экспорт в CSV/Excel', function () {
            $opts = anketa_charts_get_options();
            echo '<label><input type="checkbox" name="anketa_charts_options[show_csv_export]" value="1" ' . checked(!empty($opts['show_csv_export']), true, false) . ' /> Разрешить скачивание отчёта в формате CSV (UTF-8 BOM)</label>';
        }, 'anketa-charts-settings', 'anketa_charts_main');
    }

    public static function sanitize_options($input): array {
        $in = is_array($input) ? $input : [];
        $color = sanitize_hex_color($in['accent_color'] ?? '#866EE8') ?: '#866EE8';
        $palette = in_array($in['palette_preset'] ?? '', ['anketa', 'pastel', 'contrast'], true)
            ? $in['palette_preset']
            : 'anketa';

        return [
            'accent_color'     => $color,
            'palette_preset'   => $palette,
            'show_percentages' => empty($in['show_percentages']) ? 0 : 1,
            'show_scores'      => empty($in['show_scores']) ? 0 : 1,
            'show_csv_export'  => empty($in['show_csv_export']) ? 0 : 1,
            'default_range'    => 'all',
        ];
    }

    public static function render_settings_page(): void {
        if (!current_user_can('manage_options')) {
            return;
        }
        ?>
        <div class="wrap">
            <h1>Настройки графиков и аналитики</h1>
            <form method="post" action="options.php">
                <?php
                settings_fields('anketa_charts_group');
                do_settings_sections('anketa-charts-settings');
                submit_button('Сохранить настройки');
                ?>
            </form>
        </div>
        <?php
    }

    public static function add_dashboard_widget(): void {
        if (!class_exists('Anketa_DB')) {
            return;
        }
        wp_add_dashboard_widget(
            'anketa_charts_widget',
            'Анкета — Сводка результатов',
            [__CLASS__, 'render_dashboard_widget']
        );
    }

    public static function render_dashboard_widget(): void {
        $overview = Anketa_Charts_Service::get_overview();
        $max = 1;
        foreach ($overview['topAnkets'] as $t) {
            if ($t['count'] > $max) {
                $max = $t['count'];
            }
        }
        ?>
        <div style="display:flex;gap:12px;margin-bottom:14px;">
            <div style="flex:1;background:#f4f2fb;padding:10px;border-radius:8px;text-align:center;">
                <div style="font-size:20px;font-weight:700;color:#866EE8;"><?php echo esc_html((string) $overview['totalSubmissions']); ?></div>
                <div style="font-size:12px;color:#555;">Всего ответов</div>
            </div>
            <div style="flex:1;background:#f4f2fb;padding:10px;border-radius:8px;text-align:center;">
                <div style="font-size:20px;font-weight:700;color:#57B157;"><?php echo esc_html((string) $overview['last7Days']); ?></div>
                <div style="font-size:12px;color:#555;">За 7 дней</div>
            </div>
            <div style="flex:1;background:#f4f2fb;padding:10px;border-radius:8px;text-align:center;">
                <div style="font-size:20px;font-weight:700;color:#0f0439;"><?php echo esc_html((string) $overview['publishedAnkets']); ?></div>
                <div style="font-size:12px;color:#555;">Активных анкет</div>
            </div>
        </div>
        <?php if (!empty($overview['topAnkets'])): ?>
            <p style="margin:0 0 8px;font-weight:600;">Топ анкет по количеству ответов:</p>
            <?php foreach ($overview['topAnkets'] as $item): ?>
                <?php $pct = (int) round(($item['count'] / $max) * 100); ?>
                <div style="margin-bottom:8px;">
                    <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:2px;">
                        <a href="<?php echo esc_url($item['url']); ?>" target="_blank"><?php echo esc_html($item['name']); ?></a>
                        <strong><?php echo esc_html((string) $item['count']); ?></strong>
                    </div>
                    <div style="height:8px;background:#ecebf0;border-radius:4px;overflow:hidden;">
                        <div style="height:100%;width:<?php echo esc_attr((string) $pct); ?>%;background:#866EE8;border-radius:4px;"></div>
                    </div>
                </div>
            <?php endforeach; ?>
        <?php else: ?>
            <p>Пока нет заполненных ответов.</p>
        <?php endif; ?>
        <?php
    }

    public static function add_stats_metabox(): void {
        add_meta_box(
            'anketa_charts_preview',
            'Экспресс-аналитика (anketa-charts)',
            [__CLASS__, 'render_stats_metabox'],
            'anket',
            'normal',
            'default'
        );
    }

    public static function render_stats_metabox(WP_Post $post): void {
        $stats = Anketa_Charts_Service::get_anket_stats($post->ID);
        $summary = $stats['summary'] ?? [];
        if (empty($summary['totalSubmissions'])) {
            echo '<p>По этой анкете пока нет заполненных ответов.</p>';
            return;
        }
        ?>
        <p>
            <strong>Всего ответов:</strong> <?php echo esc_html((string) $summary['totalSubmissions']); ?> &nbsp;|&nbsp;
            <strong>Активных дней:</strong> <?php echo esc_html((string) $summary['uniqueDays']); ?>
            <?php if (!empty($summary['hasScores']) && $summary['avgScore'] !== null): ?>
                &nbsp;|&nbsp; <strong>Средний балл:</strong> <?php echo esc_html((string) $summary['avgScore']); ?> из <?php echo esc_html((string) $summary['maxPossibleScore']); ?>
            <?php endif; ?>
        </p>
        <?php foreach (($stats['questions'] ?? []) as $q): ?>
            <div style="margin:12px 0;padding:10px;border:1px solid #e2e0ea;border-radius:8px;">
                <div style="font-weight:600;margin-bottom:6px;"><?php echo esc_html($q['name']); ?></div>
                <div style="display:flex;height:18px;border-radius:6px;overflow:hidden;background:#f0eef5;">
                    <?php foreach ($q['options'] as $opt): ?>
                        <?php if ($opt['percent'] <= 0) continue; ?>
                        <div title="<?php echo esc_attr($opt['name'] . ': ' . $opt['count'] . ' (' . $opt['percent'] . '%)'); ?>"
                             style="width:<?php echo esc_attr((string) $opt['percent']); ?>%;background:<?php echo esc_attr($opt['color']); ?>;"></div>
                    <?php endforeach; ?>
                </div>
                <div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:6px;font-size:12px;color:#444;">
                    <?php foreach ($q['options'] as $opt): ?>
                        <span>
                            <span style="display:inline-block;width:9px;height:9px;border-radius:50%;background:<?php echo esc_attr($opt['color']); ?>;margin-right:4px;"></span>
                            <?php echo esc_html($opt['name']); ?>: <strong><?php echo esc_html((string) $opt['count']); ?></strong> (<?php echo esc_html((string) $opt['percent']); ?>%)
                        </span>
                    <?php endforeach; ?>
                </div>
            </div>
        <?php endforeach; ?>
        <?php
    }
}
