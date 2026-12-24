<div class="modal-overlay" id="auth-modal" hidden>
    <div class="reg-container">
        <div class="reg-content">
            <h2 class="reg-title" id="auth-modal-title">Вход</h2>
            <img class="exit-icon" id="close-auth-modal" src="<?php echo esc_url(anketa_icon_url('x.svg')); ?>" alt="Закрыть" />

            <div class="auth-switcher">
                <button type="button" class="auth-switch-btn is-active" data-auth-mode="login">Вход</button>
                <button type="button" class="auth-switch-btn" data-auth-mode="register">Регистрация</button>
            </div>

            <form class="reg-form" id="login-form">
                <div class="reg-fields">
                    <div class="reg-field-container">
                        <input type="email" class="reg-field" id="login-email" placeholder="Электронная почта" required />
                    </div>
                    <div class="reg-field-container">
                        <div class="icon-input-wrap">
                            <input type="password" class="reg-field" id="login-password" placeholder="Пароль" required />
                            <button type="button" class="toggle-pass-btn" data-toggle-pass="login-password" aria-label="Показать пароль">
                                <img src="<?php echo esc_url(anketa_icon_url('eye closed.svg')); ?>" alt="" />
                            </button>
                        </div>
                    </div>
                </div>
                <p class="demo-hint-small">Демо: <code>manager@anketa.local</code> / <code>anketa_demo_2026</code></p>
                <div class="api-error-message" id="login-error" hidden></div>
                <button type="submit" class="reg-button" id="login-submit-btn">Войти</button>
            </form>

            <form class="reg-form" id="register-form" hidden>
                <div class="reg-fields">
                    <div class="reg-field-container">
                        <input type="text" class="reg-field" id="reg-name" placeholder="ФИО" required />
                    </div>
                    <div class="reg-field-container">
                        <input type="email" class="reg-field" id="reg-email" placeholder="Электронная почта" required />
                    </div>
                    <div class="reg-field-container">
                        <div class="icon-input-wrap">
                            <input type="password" class="reg-field" id="reg-password" placeholder="Пароль (от 8 символов)" required minlength="8" />
                            <button type="button" class="toggle-pass-btn" data-toggle-pass="reg-password" aria-label="Показать пароль">
                                <img src="<?php echo esc_url(anketa_icon_url('eye closed.svg')); ?>" alt="" />
                            </button>
                        </div>
                    </div>
                    <div class="reg-field-container">
                        <input type="password" class="reg-field" id="reg-password-confirm" placeholder="Повторите пароль" required minlength="8" />
                    </div>
                </div>
                <label class="checkbox-label">
                    <input type="checkbox" id="reg-personal-data" required />
                    <span>Согласен на обработку персональных данных</span>
                </label>
                <div class="api-error-message" id="reg-error" hidden></div>
                <button type="submit" class="reg-button" id="reg-submit-btn">Зарегистрироваться</button>
            </form>
        </div>
    </div>
</div>
