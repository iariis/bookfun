/**
 * BOOKFUN · AuthService
 * Registro e inicio de sesión de demostración. Las cuentas viven en el
 * navegador (localStorage); no hay servidor ni base de datos real (alcance 1.9).
 * La contraseña se guarda como hash no criptográfico para no dejarla en texto plano.
 */
(function (BookFun) {
  'use strict';

  const { STORAGE_KEYS, APP } = BookFun.config;
  const { StorageService } = BookFun.services;
  const { hash, isEmail } = BookFun.utils.format;

  const listeners = new Set();
  const notify = () => listeners.forEach((fn) => fn(currentUser()));

  const users = () => StorageService.get(STORAGE_KEYS.USERS, []);
  const saveUsers = (list) => StorageService.set(STORAGE_KEYS.USERS, list);
  const normalizeEmail = (email) => String(email || '').trim().toLowerCase();

  function currentUser() {
    const session = StorageService.get(STORAGE_KEYS.SESSION, null);
    if (!session) return null;
    const user = users().find((u) => u.email === session.email);
    return user ? { name: user.name, email: user.email, createdAt: user.createdAt, photo: user.photo || null } : null;
  }

  /**
   * Actualiza datos del perfil de la cuenta en sesión (foto como data URL ya reducida,
   * o nombre). Devuelve el usuario actualizado.
   */
  function updateProfile(changes = {}) {
    const session = StorageService.get(STORAGE_KEYS.SESSION, null);
    if (!session) return null;
    const list = users().map((u) => {
      if (u.email !== session.email) return u;
      const next = { ...u };
      if ('photo' in changes) next.photo = changes.photo || null;
      if (changes.name && String(changes.name).trim()) next.name = String(changes.name).trim();
      return next;
    });
    saveUsers(list);
    notify();
    return currentUser();
  }

  const isAuthenticated = () => Boolean(currentUser());
  const hasAccounts = () => users().length > 0;

  /** Valida y devuelve un mapa de errores por campo (vacío si está todo bien). */
  function validate({ name, email, password }, mode) {
    const errors = {};
    if (mode === 'register' && !String(name || '').trim()) errors.name = 'Contanos tu nombre.';
    if (!normalizeEmail(email)) errors.email = 'Ingresá tu correo.';
    else if (!isEmail(email)) errors.email = 'Ese correo no parece válido.';
    if (!password) errors.password = 'Ingresá una contraseña.';
    else if (mode === 'register' && password.length < APP.minPasswordLength) errors.password = `Usá al menos ${APP.minPasswordLength} caracteres.`;
    return errors;
  }

  function register({ name, email, password }) {
    const errors = validate({ name, email, password }, 'register');
    if (Object.keys(errors).length) return { ok: false, errors };

    const list = users();
    const normalized = normalizeEmail(email);
    if (list.some((u) => u.email === normalized)) {
      return { ok: false, errors: { email: 'Ya existe una cuenta con ese correo. Probá iniciar sesión.' } };
    }

    const user = { name: String(name).trim(), email: normalized, passwordHash: hash(password), createdAt: new Date().toISOString() };
    saveUsers([...list, user]);
    StorageService.set(STORAGE_KEYS.SESSION, { email: normalized, since: new Date().toISOString() });
    notify();
    return { ok: true, user: currentUser(), isNew: true };
  }

  function login({ email, password }) {
    const errors = validate({ email, password }, 'login');
    if (Object.keys(errors).length) return { ok: false, errors };

    const normalized = normalizeEmail(email);
    const user = users().find((u) => u.email === normalized);
    if (!user || user.passwordHash !== hash(password)) {
      return { ok: false, errors: { form: 'El correo o la contraseña no coinciden.' } };
    }

    StorageService.set(STORAGE_KEYS.SESSION, { email: normalized, since: new Date().toISOString() });
    notify();
    return { ok: true, user: currentUser(), isNew: false };
  }

  function logout() {
    StorageService.remove(STORAGE_KEYS.SESSION);
    notify();
  }

  const onChange = (fn) => {
    listeners.add(fn);
    return () => listeners.delete(fn);
  };

  BookFun.services.AuthService = { register, login, logout, currentUser, updateProfile, isAuthenticated, hasAccounts, onChange };
})(window.BookFun);
