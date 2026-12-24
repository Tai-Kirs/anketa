import { useEffect } from 'react';

export const DEFAULT_TITLE = 'Анкета — конструктор анкет и онлайн-аналитика';
export const DEFAULT_DESCRIPTION =
    'Сервис для создания анкет, прохождения опросов, анализа результатов в диаграммах и экспорта данных в Excel.';

const setMeta = (attribute, key, content) => {
    let element = document.head.querySelector(`meta[${attribute}="${key}"]`);
    if (!element) {
        element = document.createElement('meta');
        element.setAttribute(attribute, key);
        document.head.appendChild(element);
    }
    element.setAttribute('content', content);
};

export function applySeo({
    title,
    description = DEFAULT_DESCRIPTION,
    path,
    robots = 'index, follow'
}) {
    if (typeof document === 'undefined') return;

    const fullTitle = title ? `${title} — Анкета` : DEFAULT_TITLE;
    const canonicalPath = path || window.location.pathname;
    const canonicalUrl = new URL(canonicalPath, window.location.origin).toString();

    document.title = fullTitle;
    document.documentElement.lang = 'ru';

    setMeta('name', 'description', description);
    setMeta('name', 'robots', robots);
    setMeta('property', 'og:title', fullTitle);
    setMeta('property', 'og:description', description);
    setMeta('property', 'og:type', 'website');
    setMeta('property', 'og:locale', 'ru_RU');
    setMeta('property', 'og:site_name', 'Анкета');
    setMeta('property', 'og:url', canonicalUrl);
    setMeta('name', 'twitter:card', 'summary');
    setMeta('name', 'twitter:title', fullTitle);
    setMeta('name', 'twitter:description', description);

    let canonical = document.head.querySelector('link[rel="canonical"]');
    if (!canonical) {
        canonical = document.createElement('link');
        canonical.setAttribute('rel', 'canonical');
        document.head.appendChild(canonical);
    }
    canonical.setAttribute('href', canonicalUrl);
}

export function useSeo({ title, description, path, robots }) {
    useEffect(() => {
        applySeo({ title, description, path, robots });
    }, [title, description, path, robots]);
}
