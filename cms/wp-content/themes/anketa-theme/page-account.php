<?php
get_header();

$is_logged_in = is_user_logged_in();
?>
<?php if (!$is_logged_in): ?>
    <?php
    anketa_render_auth_required(
        'Личный кабинет',
        'Войдите или зарегистрируйтесь, чтобы управлять профилем, сотрудниками и анкетами',
        'Вы не вошли в профиль. Войдите или зарегистрируйтесь, чтобы открыть личный кабинет.'
    );
    ?>
<?php else: ?>
    <?php
    $user = wp_get_current_user();
    $uid = (int) $user->ID;
    $employers_q = get_users([
        'meta_key'   => '_anketa_head_id',
        'meta_value' => $uid,
        'orderby'    => 'ID',
        'order'      => 'ASC',
    ]);
    $ankets_q = get_posts([
        'post_type'      => 'anket',
        'post_status'    => ['publish', 'draft'],
        'author'         => $uid,
        'posts_per_page' => -1,
    ]);
    if (empty($ankets_q) && current_user_can('manage_options')) {
        $ankets_q = get_posts([
            'post_type'      => 'anket',
            'post_status'    => ['publish', 'draft'],
            'posts_per_page' => -1,
        ]);
    }
    ?>
    <div class="account-header" data-account-page>
        <div class="account-name-section">
            <a class="go-back-button" href="<?php echo esc_url(home_url('/ankets/')); ?>">← Назад</a>
            <div class="name-section" id="account-view-block">
                <h1 class="name" id="account-name-display"><?php echo esc_html($user->display_name); ?></h1>
                <span class="email" id="account-email-display"><?php echo esc_html($user->user_email); ?></span>
            </div>
            <div class="name-section editing" id="account-edit-block" hidden>
                <input type="text" class="edit-input" id="account-name-input" value="<?php echo esc_attr($user->display_name); ?>" placeholder="Имя" />
                <input type="email" class="edit-input" id="account-email-input" value="<?php echo esc_attr($user->user_email); ?>" placeholder="Email" />
                <span class="error-field" id="account-save-error" hidden></span>
            </div>
        </div>
        <div class="account-actions">
            <button type="button" class="change-button" id="account-edit-btn">
                <img src="<?php echo esc_url(anketa_icon_url('pen.svg')); ?>" alt="Редактировать" />
                <span id="account-edit-label">Редактировать</span>
            </button>
            <button type="button" class="logout-button" id="account-logout-btn">Выйти</button>
        </div>
    </div>

    <div class="account-main-container">
        <div class="lists-container">
            <div class="employers-container">
                <h2 class="employers-title">Сотрудники</h2>
                <div class="employers-list" id="employers-list">
                    <?php if (empty($employers_q)): ?>
                        <p class="empty-list">Сотрудники не добавлены</p>
                    <?php else: ?>
                        <?php foreach ($employers_q as $emp): ?>
                            <?php $qty = (int) get_user_meta($emp->ID, '_anketa_answer_quantity', true); ?>
                            <div class="employer-card" data-emp-id="<?php echo esc_attr((string) $emp->ID); ?>">
                                <div class="employer-info">
                                    <span class="name"><?php echo esc_html($emp->display_name); ?></span>
                                    <span class="email"><?php echo esc_html($emp->user_email); ?></span>
                                </div>
                                <div class="right-section-info">
                                    <div class="answers-info">
                                        <span class="answers-text">Собрано ответов:</span>
                                        <span class="answer-quantity"><?php echo esc_html((string) $qty); ?></span>
                                    </div>
                                    <button type="button" class="delete-emp-btn" data-delete-emp="<?php echo esc_attr((string) $emp->ID); ?>" title="Удалить сотрудника">
                                        <img src="<?php echo esc_url(anketa_icon_url('x.svg')); ?>" alt="Удалить" width="20" height="20" />
                                    </button>
                                </div>
                            </div>
                        <?php endforeach; ?>
                    <?php endif; ?>
                </div>
                <button type="button" class="create-employer-button" id="open-employer-modal">
                    <img src="<?php echo esc_url(anketa_icon_url('plus.svg')); ?>" alt="Добавить" />
                    <span>Добавить сотрудника</span>
                </button>
            </div>

            <div class="ankets-container">
                <h2 class="ankets-title">Анкеты</h2>
                <div class="ankets-list">
                    <?php if (empty($ankets_q)): ?>
                        <p class="empty-list">Анкеты не найдены</p>
                    <?php else: ?>
                        <?php foreach ($ankets_q as $ap): ?>
                            <a class="anket-element" href="<?php echo esc_url(home_url('/anket/' . $ap->ID . '/')); ?>">
                                <span><?php echo esc_html($ap->post_title); ?></span>
                                <span class="anket-element-arrow">→</span>
                            </a>
                        <?php endforeach; ?>
                    <?php endif; ?>
                </div>
            </div>
        </div>
    </div>

    <div class="modal-overlay" id="employer-modal" hidden>
        <div class="reg-container">
            <div class="reg-content">
                <h2 class="reg-title">Новый сотрудник</h2>
                <img class="exit-icon" id="close-employer-modal" src="<?php echo esc_url(anketa_icon_url('x.svg')); ?>" alt="Закрыть" />
                <form class="reg-form" id="create-employer-form">
                    <div class="reg-fields">
                        <div class="reg-field-container">
                            <input type="text" class="reg-field" id="emp-name-input" placeholder="ФИО" required />
                        </div>
                        <div class="reg-field-container">
                            <input type="email" class="reg-field" id="emp-email-input" placeholder="Электронная почта" required />
                        </div>
                    </div>
                    <div class="api-error-message" id="emp-error" hidden></div>
                    <button type="submit" class="reg-button" id="emp-submit-btn">Добавить</button>
                </form>
            </div>
        </div>
    </div>
<?php endif; ?>
<?php
get_footer();
