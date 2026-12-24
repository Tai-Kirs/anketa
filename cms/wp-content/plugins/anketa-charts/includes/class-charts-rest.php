<?php

if (!defined('ABSPATH')) {
    exit;
}

class Anketa_Charts_REST {
    public static function init(): void {
        add_action('rest_api_init', [__CLASS__, 'register_routes']);
    }

    public static function register_routes(): void {
        register_rest_route('anketa-charts/v1', '/overview', [
            'methods'             => 'GET',
            'callback'            => [__CLASS__, 'overview'],
            'permission_callback' => '__return_true',
        ]);

        register_rest_route('anketa-charts/v1', '/anket/(?P<id>\d+)/stats', [
            'methods'             => 'GET',
            'callback'            => [__CLASS__, 'stats'],
            'permission_callback' => '__return_true',
        ]);

        register_rest_route('anketa-charts/v1', '/anket/(?P<id>\d+)/export', [
            'methods'             => 'GET',
            'callback'            => [__CLASS__, 'export_csv'],
            'permission_callback' => '__return_true',
        ]);
    }

    public static function overview(): WP_REST_Response {
        return new WP_REST_Response(Anketa_Charts_Service::get_overview(), 200);
    }

    public static function stats(WP_REST_Request $request): WP_REST_Response {
        $id = (int) $request['id'];
        $from = sanitize_text_field($request->get_param('from') ?? '') ?: null;
        $to = sanitize_text_field($request->get_param('to') ?? '') ?: null;

        $data = Anketa_Charts_Service::get_anket_stats($id, $from, $to);
        if (empty($data)) {
            return new WP_REST_Response(['message' => 'Анкета не найдена'], 404);
        }
        return new WP_REST_Response($data, 200);
    }

    public static function export_csv(WP_REST_Request $request) {
        $opts = anketa_charts_get_options();
        if (empty($opts['show_csv_export']) && !current_user_can('edit_posts')) {
            return new WP_REST_Response(['message' => 'Экспорт отключён в настройках плагина'], 403);
        }

        $id = (int) $request['id'];
        $post = get_post($id);
        if (!$post || $post->post_type !== 'anket') {
            return new WP_REST_Response(['message' => 'Анкета не найдена'], 404);
        }

        $from = sanitize_text_field($request->get_param('from') ?? '') ?: null;
        $to = sanitize_text_field($request->get_param('to') ?? '') ?: null;

        $csv = Anketa_Charts_Service::build_csv($id, $from, $to);
        $filename = 'anketa-' . $id . '-results.csv';

        header('Content-Type: text/csv; charset=UTF-8');
        header('Content-Disposition: attachment; filename="' . $filename . '"');
        header('Cache-Control: no-store, no-cache, must-revalidate');
        echo $csv;
        exit;
    }
}
