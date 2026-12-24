<?php
get_header();
?>
<div class="page-body empty-center">
    <h1 class="page-title">404 — Страница не найдена</h1>
    <p class="page-subtitle">Похоже, такой анкеты или раздела не существует.</p>
    <a class="primary-pill-btn" href="<?php echo esc_url(home_url('/ankets/')); ?>">К списку анкет</a>
</div>
<?php
get_footer();
