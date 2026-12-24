<?php

if (!defined('ABSPATH')) {
    exit;
}

define('ANKETA_THEME_VERSION', '1.0.0');

add_action('after_setup_theme', function () {
    add_theme_support('title-tag');
    add_theme_support('html5', ['search-form', 'comment-form', 'comment-list', 'gallery', 'caption', 'style', 'script']);
});

add_filter('show_admin_bar', function ($show) {
    return current_user_can('manage_options') && isset($_GET['wpbar']) ? $show : false;
});

add_action('init', function () {
    add_rewrite_tag('%anket_id%', '([0-9]+)');
    add_rewrite_tag('%anket_view%', '(results|fill)');
    add_rewrite_tag('%account_id%', '([0-9]+)');

    add_rewrite_rule('^anket/([0-9]+)/fill/?$', 'index.php?anket_id=$matches[1]&anket_view=fill', 'top');
    add_rewrite_rule('^anket/([0-9]+)/?$', 'index.php?anket_id=$matches[1]&anket_view=results', 'top');
    add_rewrite_rule('^account/([0-9]+)/?$', 'index.php?pagename=account&account_id=$matches[1]', 'top');
});

add_filter('query_vars', function ($vars) {
    $vars[] = 'anket_id';
    $vars[] = 'anket_view';
    $vars[] = 'account_id';
    return $vars;
});

add_filter('template_include', function ($template) {
    $anket_id = (int) get_query_var('anket_id');
    if ($anket_id > 0) {
        $view = get_query_var('anket_view') ?: 'results';
        $target = $view === 'fill'
            ? get_template_directory() . '/page-anket-fill.php'
            : get_template_directory() . '/page-anket-results.php';
        if (file_exists($target)) {
            return $target;
        }
    }

    if (is_page('create')) {
        $parent = wp_get_post_parent_id(get_queried_object_id());
        if ($parent) {
            $parent_post = get_post($parent);
            if ($parent_post && $parent_post->post_name === 'anket') {
                $target = get_template_directory() . '/page-anket-create.php';
                if (file_exists($target)) {
                    return $target;
                }
            }
        }
    }

    return $template;
});

add_action('wp_enqueue_scripts', function () {
    $uri = get_template_directory_uri();

    wp_enqueue_style(
        'anketa-theme-style',
        $uri . '/assets/css/theme.css',
        [],
        ANKETA_THEME_VERSION
    );

    wp_enqueue_script(
        'anketa-theme-app',
        $uri . '/assets/js/app.js',
        [],
        ANKETA_THEME_VERSION,
        true
    );

    $current_user = is_user_logged_in() ? wp_get_current_user() : null;

    wp_localize_script('anketa-theme-app', 'AnketaConfig', [
        'restUrl'    => esc_url_raw(rest_url('anketa/v1')),
        'homeUrl'    => esc_url_raw(home_url('/')),
        'anketsUrl'  => esc_url_raw(home_url('/ankets/')),
        'createUrl'  => esc_url_raw(home_url('/anket/create/')),
        'accountUrl' => esc_url_raw(home_url('/account/')),
        'themeUrl'   => esc_url_raw($uri),
        'nonce'      => wp_create_nonce('anketa_action'),
        'restNonce'  => wp_create_nonce('wp_rest'),
        'user'       => $current_user ? [
            'id'    => (int) $current_user->ID,
            'name'  => $current_user->display_name,
            'email' => $current_user->user_email,
            'role'  => get_user_meta($current_user->ID, '_anketa_role', true) ?: (current_user_can('manage_options') ? 'ADMIN' : 'HEAD'),
        ] : null,
        'icons'      => [
            'one'       => $uri . '/assets/icons/one-var.svg',
            'many'      => $uri . '/assets/icons/many-var.svg',
            'plus'      => $uri . '/assets/icons/plus.svg',
            'x'         => $uri . '/assets/icons/x.svg',
            'points'    => $uri . '/assets/icons/points.svg',
            'menu'      => $uri . '/assets/icons/menu.svg',
            'eyeOpen'   => $uri . '/assets/icons/eye%20open.svg',
            'eyeClosed' => $uri . '/assets/icons/eye%20closed.svg',
            'arrDown'   => $uri . '/assets/icons/arr-down.svg',
        ],
    ]);
});

function anketa_icon_url(string $filename): string {
    return get_template_directory_uri() . '/assets/icons/' . rawurlencode($filename);
}

/**
 * Пустая страница-заглушка для гостя: заголовок раздела, предложение войти
 * или зарегистрироваться и кнопки, открывающие общую модалку авторизации.
 */
function anketa_render_auth_required(string $title, string $subtitle, string $message): void {
    ?>
    <div class="page-head-border">
        <h1 class="page-title"><?php echo esc_html($title); ?></h1>
        <?php if ($subtitle !== ''): ?>
            <span class="page-subtitle"><?php echo esc_html($subtitle); ?></span>
        <?php endif; ?>
    </div>
    <div class="page-body empty-center">
        <p class="empty-state"><?php echo esc_html($message); ?></p>
        <div class="account-cta">
            <button type="button" class="primary-pill-btn" data-open-auth="login">Войти</button>
            <button type="button" class="secondary-pill-btn" data-open-auth="register">Регистрация</button>
        </div>
    </div>
    <?php
}
