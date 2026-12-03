import { computed } from 'vue';
import { useData, withBase } from 'vitepress';
import { chinese } from './translations';

export type Locale = 'en' | 'zh';
export function translate(text: string, locale: Locale) {
    if (locale === 'en') return text;
    if (chinese[text]) return chinese[text];
    for (const prefix of ['Group ', 'Tile ', 'Chain '])
        if (text.startsWith(prefix)) return (chinese[prefix] ?? prefix) + text.slice(prefix.length);
    return text;
}
export function useI18n() {
    const { lang } = useData();
    const locale = computed<Locale>(() => (lang.value.startsWith('zh') ? 'zh' : 'en'));
    const t = (text: string) => translate(text, locale.value);
    const link = (path: string) => withBase((locale.value === 'zh' ? '/zh' : '') + path);
    return { locale, t, link };
}
