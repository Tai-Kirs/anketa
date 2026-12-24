<!DOCTYPE html>
<html <?php language_attributes(); ?>>
<head>
    <meta charset="<?php bloginfo('charset'); ?>" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <?php wp_head(); ?>
</head>
<body <?php body_class(); ?>>
<?php wp_body_open(); ?>
<?php
$is_ankets_active = is_front_page() || is_page('ankets');
$is_logged_in = is_user_logged_in();
$current_user = $is_logged_in ? wp_get_current_user() : null;
?>
<header class="header">
    <div class="left-section">
        <a href="<?php echo esc_url(home_url('/ankets/')); ?>" class="logo-link" aria-label="На главную">
            <img class="logo" src="<?php echo esc_url(anketa_icon_url('logo.svg')); ?>" alt="Анкета" />
        </a>
        <nav class="nav-links" aria-label="Основная навигация">
            <a href="<?php echo esc_url(home_url('/ankets/')); ?>" class="link-ankets <?php echo $is_ankets_active ? 'active' : ''; ?>">
                Список анкет
            </a>
        </nav>
    </div>

    <div class="right-section">
        <a class="anket-button" href="<?php echo esc_url(home_url('/anket/create/')); ?>" title="Создать анкету" aria-label="Создать анкету">
            <img class="anket-image" src="<?php echo esc_url(anketa_icon_url('plus.svg')); ?>" alt="Создать" />
        </a>

        <?php if ($is_logged_in && $current_user): ?>
            <a class="auth-button" href="<?php echo esc_url(home_url('/account/' . $current_user->ID . '/')); ?>">
                <img class="auth-image" src="<?php echo esc_url(anketa_icon_url('user.svg')); ?>" alt="Профиль" />
                <span class="auth-text">Профиль</span>
            </a>
        <?php else: ?>
            <button type="button" class="auth-button" data-open-auth="login">
                <img class="auth-image" src="<?php echo esc_url(anketa_icon_url('user.svg')); ?>" alt="Вход" />
                <span class="auth-text">Вход</span>
            </button>
        <?php endif; ?>
    </div>
</header>
<main class="site-main">
