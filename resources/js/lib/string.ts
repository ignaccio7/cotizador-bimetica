/**
 * Convierte un texto libre en identificador snake_case (sin tildes, minúsculas y guiones bajos).
 */
export function toSnakeCase(text: string): string {
    return text
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '');
}
