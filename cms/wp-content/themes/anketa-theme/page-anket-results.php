<?php
get_header();

if (!is_user_logged_in()) {
    anketa_render_auth_required(
        'Просмотр результатов',
        'Войдите или зарегистрируйтесь, чтобы просматривать результаты анкет',
        'Вы не вошли в профиль. Войдите или зарегистрируйтесь, чтобы увидеть результаты анкеты.'
    );
    get_footer();
    return;
}

$anket_id = (int) get_query_var('anket_id');
if ($anket_id <= 0 && isset($_GET['id'])) {
    $anket_id = (int) $_GET['id'];
}
?>
<div class="page-head-border">
    <div class="head-back-row">
        <a href="<?php echo esc_url(home_url('/ankets/')); ?>" class="back-link">← К списку анкет</a>
    </div>
    <h1 class="page-title">Просмотр результатов</h1>
    <span class="page-subtitle">
        Выберите диапазон дат для просмотра результатов анкетирования и изучите статистику в виде диаграмм, либо экспортируйте в Excel для детального анализа
    </span>
</div>

<div class="page-body">
    <?php echo do_shortcode('[anketa_stats id="' . $anket_id . '"]'); ?>
</div>
<?php
get_footer();
