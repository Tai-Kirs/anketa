<?php
get_header();

if (!is_user_logged_in()) {
    anketa_render_auth_required(
        'Создание анкеты',
        'Войдите или зарегистрируйтесь, чтобы создавать анкеты и сохранять их в профиле',
        'Вы не вошли в профиль. Войдите или зарегистрируйтесь, чтобы перейти к конструктору анкет.'
    );
    get_footer();
    return;
}
?>
<form id="anket-create-form" data-create-page>
    <div class="anketa-header-container">
        <div class="name-container">
            <input type="text"
                   id="anket-name-input"
                   class="anketa-name"
                   value="Новая анкета"
                   placeholder="Название анкеты"
                   required />
            <span class="error-field" id="anket-name-error" hidden>Введите название анкеты</span>
        </div>
        <div class="create-header-actions">
            <button type="button" class="draft-button" id="save-draft-btn">В черновик</button>
            <button type="submit" class="publish-button" id="publish-anket-btn">
                <img class="publish-button-icon" src="<?php echo esc_url(anketa_icon_url('check.svg')); ?>" alt="Опубликовать" />
                <span>Опубликовать</span>
            </button>
        </div>
    </div>

    <div class="main-container create-anket">
        <aside class="content-container">
            <h2 class="content-title">Содержание</h2>
            <div class="content-object-container" id="create-toc"></div>
        </aside>

        <div class="questions-container">
            <div id="questions-list" class="questions-list"></div>
            <div class="button-container">
                <button type="button" class="add-question-button" id="add-question-btn">
                    <img src="<?php echo esc_url(anketa_icon_url('plus.svg')); ?>" alt="Добавить" />
                    <span>Добавить вопрос</span>
                </button>
            </div>
            <div class="api-error-message" id="create-error" hidden></div>
        </div>
    </div>
</form>
<?php
get_footer();
