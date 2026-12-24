<?php
get_header();

if (!is_user_logged_in()) {
    anketa_render_auth_required(
        'Прохождение анкеты',
        'Войдите или зарегистрируйтесь, чтобы пройти анкету и сохранить ответы',
        'Вы не вошли в профиль. Войдите или зарегистрируйтесь, чтобы перейти к вопросам анкеты.'
    );
    get_footer();
    return;
}

$anket_id = (int) get_query_var('anket_id');
if ($anket_id <= 0 && isset($_GET['id'])) {
    $anket_id = (int) $_GET['id'];
}

$post = $anket_id > 0 ? get_post($anket_id) : null;
$is_valid = $post && $post->post_type === 'anket';
$questions = $is_valid ? Anketa_DB::get_questions($anket_id) : [];
?>
<div class="page-head-border">
    <div class="head-back-row">
        <a href="<?php echo esc_url(home_url('/ankets/')); ?>" class="back-link">← К списку анкет</a>
        <?php if ($is_valid): ?>
            <a href="<?php echo esc_url(home_url('/anket/' . $anket_id . '/')); ?>" class="back-link">Графики и результаты →</a>
        <?php endif; ?>
    </div>
    <h1 class="page-title"><?php echo $is_valid ? esc_html($post->post_title) : 'Анкета не найдена'; ?></h1>
    <span class="page-subtitle">
        <?php if (!$is_valid): ?>
            Проверьте ссылку на анкету.
        <?php elseif ($post->post_status !== 'publish'): ?>
            Эта анкета находится в черновике и пока недоступна для заполнения.
        <?php else: ?>
            Пожалуйста, ответьте на вопросы ниже и нажмите «Отправить ответы».
        <?php endif; ?>
    </span>
</div>

<div class="page-body fill-page-body">
    <?php if ($is_valid && $post->post_status === 'publish'): ?>
        <form id="anket-fill-form" class="fill-form" data-anket-id="<?php echo esc_attr((string) $anket_id); ?>">
            <?php foreach ($questions as $idx => $q): ?>
                <?php
                $is_multi = ((int) ($q['type'] ?? 0) === 1);
                $is_req = !empty($q['isRequired']);
                ?>
                <div class="fill-question-card" data-question-id="<?php echo esc_attr($q['id']); ?>" data-required="<?php echo $is_req ? '1' : '0'; ?>">
                    <div class="fill-q-head">
                        <span class="fill-q-num">Вопрос <?php echo esc_html((string) ($idx + 1)); ?></span>
                        <span class="fill-q-type"><?php echo $is_multi ? 'Несколько вариантов' : 'Один вариант'; ?></span>
                    </div>
                    <h2 class="fill-q-title">
                        <?php echo esc_html($q['name']); ?>
                        <?php if ($is_req): ?><span class="req-star">*</span><?php endif; ?>
                    </h2>
                    <div class="fill-options">
                        <?php foreach (($q['answers'] ?? []) as $a_idx => $ans): ?>
                            <label class="fill-option">
                                <input type="<?php echo $is_multi ? 'checkbox' : 'radio'; ?>"
                                       name="q_<?php echo esc_attr($q['id']); ?><?php echo $is_multi ? '[]' : ''; ?>"
                                       value="<?php echo esc_attr($ans['name']); ?>" />
                                <span><?php echo esc_html($ans['name']); ?></span>
                            </label>
                        <?php endforeach; ?>
                    </div>
                </div>
            <?php endforeach; ?>

            <div class="api-error-message" id="fill-error" hidden></div>
            <div class="fill-actions">
                <button type="submit" class="publish-button" id="fill-submit-btn">Отправить ответы</button>
            </div>
        </form>

        <div class="fill-success" id="fill-success" hidden>
            <h2>Спасибо за участие!</h2>
            <p id="fill-success-msg">Ваши ответы успешно сохранены.</p>
            <p id="fill-success-score" class="score-result" hidden></p>
            <div class="fill-success-links">
                <a class="primary-pill-btn" href="<?php echo esc_url(home_url('/anket/' . $anket_id . '/')); ?>">Посмотреть графики результатов</a>
                <a class="secondary-pill-btn" href="<?php echo esc_url(home_url('/ankets/')); ?>">К списку анкет</a>
            </div>
        </div>
    <?php endif; ?>
</div>
<?php
get_footer();
