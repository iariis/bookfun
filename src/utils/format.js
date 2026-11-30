/**
 * BOOKFUN · Utilidades de formato.
 */
(function (BookFun) {
  'use strict';

  const percent = (part, total) => {
    if (!total) return 0;
    return Math.min(100, Math.max(0, Math.round((part / total) * 100)));
  };

  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  const greeting = (date = new Date()) => {
    const hour = date.getHours();
    if (hour < 12) return 'Buenos días';
    if (hour < 20) return 'Buenas tardes';
    return 'Buenas noches';
  };

  const capitalize = (text) => (text ? text.charAt(0).toUpperCase() + text.slice(1) : '');

  /** "Viernes, 27 de noviembre" */
  const longDate = (date = new Date()) =>
    capitalize(date.toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' }));

  const number = (value) => Number(value).toLocaleString('es-AR');

  const initials = (name) =>
    String(name || '')
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join('') || 'B';

  const firstName = (name) => String(name || '').trim().split(' ')[0] || 'Lector';

  /** Minutos → "1 h 41 min" */
  const minutes = (total) => {
    const hours = Math.floor(total / 60);
    const rest = total % 60;
    if (hours === 0) return `${rest} min`;
    return rest ? `${hours} h ${rest} min` : `${hours} h`;
  };

  /** Hash no criptográfico (djb2) para no guardar contraseñas en texto plano en la demo. */
  const hash = (text) => {
    let h = 5381;
    for (let i = 0; i < text.length; i += 1) h = ((h << 5) + h + text.charCodeAt(i)) | 0;
    return (h >>> 0).toString(36);
  };

  const isEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(value).trim());

  const normalizeText = (text) =>
    String(text)
      .toLowerCase()
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '');

  BookFun.utils.format = { percent, clamp, greeting, capitalize, longDate, number, initials, firstName, minutes, hash, isEmail, normalizeText };
})(window.BookFun);
