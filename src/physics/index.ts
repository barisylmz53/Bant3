/**
 * Fizik motorunun tek açık API'si.
 * Bu katman DOM, React veya Canvas kullanmaz (eslint.config.js ile zorlanır)
 * ve Node'da headless çalışabilir.
 *
 * Faz 0: yalnızca masa verisi. Hareket ve çarpışma Faz 1-2'de eklenir.
 */
export { MATCH_TABLE, type TableSpec } from './table';
