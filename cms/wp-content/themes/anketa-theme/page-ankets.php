<?php
get_header();

if (!is_user_logged_in()) {
    anketa_render_auth_required(
        'Список анкет',
        'Войдите или зарегистрируйтесь, чтобы просматривать анкеты и результаты опросов',
        'Вы не вошли в профиль. Войдите или зарегистрируйтесь, чтобы увидеть список анкет.'
    );
    get_footer();
    return;
}

$posts = get_posts([
    'post_type'      => 'anket',
    'post_status'    => ['publish', 'draft'],
    'author'         => get_current_user_id(),
    'posts_per_page' => -1,
]);
$counts = class_exists('Anketa_DB') ? Anketa_DB::count_submissions_map(wp_list_pluck($posts, 'ID')) : [];
$ankets = [];
foreach ($posts as $p) {
    $ankets[] = Anketa_DB::format_anket_summary($p, $counts[$p->ID] ?? 0);
}
usort($ankets, fn($a, $b) => strcmp($b['dateLastUpdate'], $a['dateLastUpdate']) ?: ($b['id'] <=> $a['id']));
?>
<div class="page-head-border">
    <h1 class="page-title">Список анкет</h1>
    <span class="page-subtitle">Выберите анкету из списка ниже для просмотра результатов</span>
</div>

<div class="page-body list-page-body" data-ankets-page data-initial="<?php echo esc_attr(wp_json_encode($ankets, JSON_UNESCAPED_UNICODE)); ?>">
    <div class="list-toolbar">
        <div class="icon-input-wrap search-wrap">
            <input type="text" class="icon-input" id="ankets-search" placeholder="Поиск" autocomplete="off" />
            <img class="input-icon-right" src="<?php echo esc_url(anketa_icon_url('search.svg')); ?>" alt="Поиск" />
        </div>

        <div class="filter-container" id="ankets-filter">
            <button type="button" class="filter-button" id="filter-trigger">
                <span id="filter-current-label">Новые</span>
                <img src="<?php echo esc_url(anketa_icon_url('arr-down.svg')); ?>" class="arrow" alt="" />
            </button>
            <div class="filter-dropdown" id="filter-dropdown" hidden>
                <div class="filter-option selected" data-sort="newest">Новые</div>
                <div class="filter-option" data-sort="oldest">Старые</div>
                <div class="filter-option" data-sort="alpha">По алфавиту</div>
                <div class="filter-option" data-sort="status">По статусу</div>
            </div>
        </div>
    </div>

    <div class="ankets-cards-list" id="ankets-list">
        <?php if (empty($ankets)): ?>
            <div class="empty-state">Анкеты не найдены. Создайте первую анкету кнопкой «+» в шапке.</div>
        <?php else: ?>
            <?php foreach ($ankets as $a): ?>
                <?php
                $is_pub = ($a['status'] === 'PUBLISH');
                $status_label = $is_pub ? 'Опубликована' : 'Черновик';
                $status_class = $is_pub ? 'status-published' : 'status-draft';
                $date_ru = mysql2date('d.m.Y', $a['dateLastUpdate'] . ' 00:00:00');
                ?>
                <div class="anket-container"
                     data-anket-card
                     data-id="<?php echo esc_attr((string) $a['id']); ?>"
                     data-url="<?php echo esc_url($a['resultsUrl']); ?>">
                    <div class="top-container">
                        <span class="anket-title"><?php echo esc_html($a['name']); ?></span>
                        <div class="right-section">
                            <div class="status <?php echo esc_attr($status_class); ?>"><?php echo esc_html($status_label); ?></div>
                            <div class="card-menu-wrap">
                                <button type="button" class="card-menu-btn" data-menu-toggle aria-label="Меню анкеты">
                                    <img class="menu" src="<?php echo esc_url(anketa_icon_url('menu.svg')); ?>" alt="Меню" />
                                </button>
                                <div class="card-menu-dropdown" hidden>
                                    <a href="<?php echo esc_url($a['resultsUrl']); ?>">Графики и результаты</a>
                                    <?php if ($is_pub): ?>
                                        <a href="<?php echo esc_url($a['fillUrl']); ?>">Пройти анкету</a>
                                    <?php endif; ?>
                                    <button type="button" data-action="toggle-status" data-id="<?php echo esc_attr((string) $a['id']); ?>" data-status="<?php echo esc_attr($a['status']); ?>">
                                        <?php echo $is_pub ? 'В черновик' : 'Опубликовать'; ?>
                                    </button>
                                    <button type="button" class="danger-item" data-action="delete" data-id="<?php echo esc_attr((string) $a['id']); ?>">
                                        Удалить
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                    <div class="bottom-container">
                        <div class="info-container">
                            <div class="info-title">Количество ответов</div>
                            <div class="info-text"><?php echo esc_html((string) $a['countOfAnswers']); ?></div>
                        </div>
                        <div class="info-container date">
                            <div class="info-title">Дата последнего изменения</div>
                            <div class="info-text"><?php echo esc_html($date_ru); ?></div>
                        </div>
                    </div>
                </div>
            <?php endforeach; ?>
        <?php endif; ?>
    </div>
</div>
<?php
get_footer();
