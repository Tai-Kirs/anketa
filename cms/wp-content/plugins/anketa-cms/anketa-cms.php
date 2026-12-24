<?php
/**
 * Plugin Name: Анкета CMS (Ядро анкетирования)
 * Description: Ядро системы управления анкетами и опросами: CPT «Анкеты», таблица заполненных ответов, иерархия руководитель/сотрудники, REST API (/wp-json/anketa/v1/*), админ-панель и WP-CLI сидер.
 * Version: 1.0.0
 * Author: Anketa Team
 * Text Domain: anketa-cms
 */

if (!defined('ABSPATH')) {
    exit;
}

define('ANKETA_CMS_VERSION', '1.0.0');
define('ANKETA_CMS_DB_VERSION', '1.0.0');
define('ANKETA_CMS_PATH', plugin_dir_path(__FILE__));
define('ANKETA_CMS_URL', plugin_dir_url(__FILE__));

require_once ANKETA_CMS_PATH . 'includes/class-anketa-db.php';
require_once ANKETA_CMS_PATH . 'includes/class-anketa-cpt.php';
require_once ANKETA_CMS_PATH . 'includes/class-anketa-seeder.php';
require_once ANKETA_CMS_PATH . 'includes/class-anketa-rest.php';
require_once ANKETA_CMS_PATH . 'includes/class-anketa-admin.php';

register_activation_hook(__FILE__, function () {
    Anketa_DB::install();
    Anketa_CPT::register();
    Anketa_CMS_Roles::ensure_capabilities();
    flush_rewrite_rules();
});

class Anketa_CMS_Roles {
    public static function ensure_capabilities(): void {
        $role = get_role('subscriber');
        if ($role && !$role->has_cap('anketa_manage_own')) {
            $role->add_cap('anketa_manage_own');
        }
    }
}

add_action('init', function () {
    if (get_option('anketa_cms_db_version') !== ANKETA_CMS_DB_VERSION) {
        Anketa_DB::install();
    }
    Anketa_CMS_Roles::ensure_capabilities();
}, 1);

add_action('plugins_loaded', function () {
    Anketa_CPT::init();
    Anketa_REST::init();
    Anketa_Admin::init();
});

if (defined('WP_CLI') && WP_CLI) {
    WP_CLI::add_command('anketa seed', function ($args, $assoc_args) {
        $force = isset($assoc_args['force']);
        $result = Anketa_Seeder::run($force);
        if ($result['skipped']) {
            WP_CLI::success($result['message']);
        } else {
            WP_CLI::success(sprintf(
                'Сидинг завершён: пользователей %d, анкет %d, заполнений %d.',
                $result['users'],
                $result['ankets'],
                $result['submissions']
            ));
        }
    });
}
