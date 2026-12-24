<?php
get_header();

$anketa_page_slug = get_post_field('post_name', get_queried_object_id());
if (!is_user_logged_in() && in_array($anketa_page_slug, ['anket-results', 'anket-fill'], true)) {
    $is_results_page = $anketa_page_slug === 'anket-results';
    anketa_render_auth_required(
        $is_results_page ? 'Просмотр результатов' : 'Прохождение анкеты',
        $is_results_page
            ? 'Войдите или зарегистрируйтесь, чтобы просматривать результаты анкет'
            : 'Войдите или зарегистрируйтесь, чтобы пройти анкету и сохранить ответы',
        $is_results_page
            ? 'Вы не вошли в профиль. Войдите или зарегистрируйтесь, чтобы увидеть результаты анкеты.'
            : 'Вы не вошли в профиль. Войдите или зарегистрируйтесь, чтобы перейти к вопросам анкеты.'
    );
    get_footer();
    return;
}
?>
<div class="page-head-border">
    <h1 class="page-title"><?php the_title(); ?></h1>
</div>
<div class="page-body">
    <?php
    while (have_posts()) :
        the_post();
        the_content();
    endwhile;
    ?>
</div>
<?php
get_footer();
