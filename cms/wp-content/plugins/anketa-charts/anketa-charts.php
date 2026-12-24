<?php
/**
 * Plugin Name: Анкета Графики и Аналитика
 * Description: Расширение для «Анкета CMS»: интерактивный линейный график динамики ответов, стековые диаграммы по вопросам, фильтр по диапазону дат, расчёт баллов, экспорт в CSV/Excel, шорткод [anketa_stats id="..."], виджет консоли и настройки Settings API.
 * Version: 1.0.0
 * Author: Anketa Team
 * Text Domain: anketa-charts
 */

if (!defined('ABSPATH')) {
    exit;
}

define('ANKETA_CHARTS_VERSION', '1.0.0');
define('ANKETA_CHARTS_PATH', plugin_dir_path(__FILE__));
define('ANKETA_CHARTS_URL', plugin_dir_url(__FILE__));

require_once ANKETA_CHARTS_PATH . 'includes/class-charts-service.php';
require_once ANKETA_CHARTS_PATH . 'includes/class-charts-rest.php';
require_once ANKETA_CHARTS_PATH . 'includes/class-charts-admin.php';

function anketa_charts_get_options(): array {
    $defaults = [
        'accent_color'      => '#866EE8',
        'show_percentages'  => 1,
        'show_scores'       => 1,
        'show_csv_export'   => 1,
        'default_range'     => 'all', // all | 7d | 30d | month
        'palette_preset'    => 'anketa', // anketa | pastel | contrast
    ];
    $saved = get_option('anketa_charts_options', []);
    return wp_parse_args(is_array($saved) ? $saved : [], $defaults);
}

register_activation_hook(__FILE__, function () {
    if (get_option('anketa_charts_options') === false) {
        update_option('anketa_charts_options', anketa_charts_get_options());
    }
});

add_action('plugins_loaded', function () {
    Anketa_Charts_REST::init();
    Anketa_Charts_Admin::init();
});

add_action('wp_enqueue_scripts', function () {
    wp_register_style(
        'anketa-charts-css',
        ANKETA_CHARTS_URL . 'assets/css/charts.css',
        [],
        ANKETA_CHARTS_VERSION
    );
    wp_register_script(
        'anketa-charts-js',
        ANKETA_CHARTS_URL . 'assets/js/charts.js',
        [],
        ANKETA_CHARTS_VERSION,
        true
    );
});

function anketa_charts_enqueue_assets(): void {
    $opts = anketa_charts_get_options();
    wp_enqueue_style('anketa-charts-css');
    wp_enqueue_script('anketa-charts-js');
    wp_localize_script('anketa-charts-js', 'AnketaChartsConfig', [
        'restUrl'         => esc_url_raw(rest_url('anketa-charts/v1')),
        'accentColor'     => $opts['accent_color'],
        'showPercentages' => !empty($opts['show_percentages']),
        'showScores'      => !empty($opts['show_scores']),
        'showCsvExport'   => !empty($opts['show_csv_export']),
        'defaultRange'    => $opts['default_range'],
    ]);
}

add_shortcode('anketa_stats', function ($atts) {
    $atts = shortcode_atts([
        'id' => 0,
    ], $atts, 'anketa_stats');

    $anket_id = (int) $atts['id'];
    if ($anket_id <= 0 && isset($_GET['id'])) {
        $anket_id = (int) $_GET['id'];
    }
    if ($anket_id <= 0) {
        $qid = (int) get_query_var('anket_id');
        if ($qid > 0) {
            $anket_id = $qid;
        }
    }

    if ($anket_id <= 0 || !class_exists('Anketa_DB')) {
        return '<div class="ac-empty-box">Укажите корректный идентификатор анкеты: <code>[anketa_stats id="123"]</code></div>';
    }

    $post = get_post($anket_id);
    if (!$post || $post->post_type !== 'anket') {
        return '<div class="ac-empty-box">Анкета не найдена.</div>';
    }

    anketa_charts_enqueue_assets();
    $opts = anketa_charts_get_options();
    $initial = Anketa_Charts_Service::get_anket_stats($anket_id);
    $fill_url = home_url('/anket/' . $anket_id . '/fill/');
    $export_url = rest_url('anketa-charts/v1/anket/' . $anket_id . '/export');

    ob_start();
    ?>
    <div class="ac-root"
         data-anketa-charts
         data-anket-id="<?php echo esc_attr((string) $anket_id); ?>"
         data-export-url="<?php echo esc_url($export_url); ?>"
         data-initial="<?php echo esc_attr(wp_json_encode($initial, JSON_UNESCAPED_UNICODE)); ?>">

        <div class="ac-toolbar-head">
            <div class="ac-subtitle-row">
                <span class="ac-subtitle">Статистика по: <strong><?php echo esc_html($post->post_title); ?></strong></span>
                <a class="ac-fill-link" href="<?php echo esc_url($fill_url); ?>">Пройти анкету →</a>
            </div>

            <div class="ac-controls">
                <div class="ac-date-picker" data-ac-datepicker>
                    <button type="button" class="ac-date-trigger" data-ac-date-toggle>
                        <span data-ac-date-label>За всё время</span>
                        <span class="ac-arrow">▾</span>
                    </button>
                    <div class="ac-date-popup" data-ac-date-popup hidden>
                        <div class="ac-date-presets">
                            <button type="button" data-preset="all" class="is-active">Всё время</button>
                            <button type="button" data-preset="today">Сегодня</button>
                            <button type="button" data-preset="yesterday">Вчера</button>
                            <button type="button" data-preset="week">Эта неделя</button>
                            <button type="button" data-preset="last_week">Прошлая неделя</button>
                            <button type="button" data-preset="month">Этот месяц</button>
                            <button type="button" data-preset="last_month">Прошлый месяц</button>
                        </div>
                        <div class="ac-date-custom">
                            <label>
                                <span>С</span>
                                <input type="date" data-ac-from />
                            </label>
                            <label>
                                <span>По</span>
                                <input type="date" data-ac-to />
                            </label>
                            <button type="button" class="ac-btn-apply" data-ac-apply>Применить</button>
                        </div>
                    </div>
                </div>

                <div class="ac-tabs">
                    <button type="button" class="ac-pill is-active" data-ac-tab="charts">Диаграммы</button>
                    <?php if (!empty($opts['show_scores'])): ?>
                        <button type="button" class="ac-pill" data-ac-tab="summary">Сводка и баллы</button>
                    <?php endif; ?>
                    <?php if (!empty($opts['show_csv_export'])): ?>
                        <a class="ac-pill ac-pill-export" data-ac-export href="<?php echo esc_url($export_url); ?>">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                                <path d="M12 3v12m0 0l-4-4m4 4l4-4M4 17v2a2 2 0 002 2h12a2 2 0 002-2v-2"/>
                            </svg>
                            <span>Экспорт в Excel</span>
                        </a>
                    <?php endif; ?>
                </div>
            </div>
        </div>

        <div class="ac-kpi-grid" data-ac-kpis></div>

        <div class="ac-panel" data-ac-panel="charts">
            <div class="ac-line-section">
                <h2 class="ac-section-title">Статистика ответов</h2>
                <div class="ac-line-wrap" data-ac-line-chart></div>
            </div>

            <div class="ac-bars-list" data-ac-bars-list></div>
        </div>

        <?php if (!empty($opts['show_scores'])): ?>
            <div class="ac-panel" data-ac-panel="summary" hidden>
                <div class="ac-summary-wrap" data-ac-summary></div>
            </div>
        <?php endif; ?>
    </div>
    <?php
    return ob_get_clean();
});

add_shortcode('anketa_summary', function () {
    if (!class_exists('Anketa_DB')) {
        return '';
    }
    $data = Anketa_Charts_Service::get_overview();
    ob_start();
    ?>
    <div class="ac-kpi-grid" style="margin:16px 0;">
        <div class="ac-kpi-card">
            <span class="ac-kpi-label">Всего анкет</span>
            <strong class="ac-kpi-value"><?php echo esc_html((string) $data['totalAnkets']); ?></strong>
        </div>
        <div class="ac-kpi-card">
            <span class="ac-kpi-label">Всего ответов</span>
            <strong class="ac-kpi-value"><?php echo esc_html((string) $data['totalSubmissions']); ?></strong>
        </div>
        <div class="ac-kpi-card">
            <span class="ac-kpi-label">За 7 дней</span>
            <strong class="ac-kpi-value"><?php echo esc_html((string) $data['last7Days']); ?></strong>
        </div>
    </div>
    <?php
    return ob_get_clean();
});
