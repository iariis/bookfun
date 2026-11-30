/**
 * BOOKFUN · Avatar
 * Foto de perfil del usuario si la cargó (data URL guardada en su cuenta) o sus
 * iniciales sobre el degradado de marca. Incluye la utilidad que reduce una imagen
 * elegida por el usuario a 192×192 px (JPEG) para guardarla en localStorage.
 *
 * Uso: Avatar(user, { size: 'lg' })  → size: '' | 'sm' | 'lg' | 'xl'
 */
(function (BookFun) {
  'use strict';

  const { html } = BookFun.utils.dom;
  const { initials } = BookFun.utils.format;

  function Avatar(user, { size = '', className = '' } = {}) {
    const sizeClass = size ? ` avatar--${size}` : '';
    if (user && user.photo) {
      return html`<span class="avatar avatar--photo${sizeClass} ${className}" aria-hidden="true"><img src="${user.photo}" alt="" /></span>`;
    }
    return html`<span class="avatar${sizeClass} ${className}" aria-hidden="true">${initials(user ? user.name : '')}</span>`;
  }

  /** Reduce la imagen elegida a un cuadrado de `px` lados y devuelve un data URL JPEG. */
  function fileToSquareDataUrl(file, px = 192) {
    return new Promise((resolve, reject) => {
      if (!file || !/^image\//.test(file.type)) {
        reject(new Error('El archivo no es una imagen.'));
        return;
      }
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('No se pudo leer la imagen.'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('No se pudo procesar la imagen.'));
        img.onload = () => {
          const side = Math.min(img.naturalWidth, img.naturalHeight);
          const sx = (img.naturalWidth - side) / 2;
          const sy = (img.naturalHeight - side) / 2;
          const canvas = document.createElement('canvas');
          canvas.width = px;
          canvas.height = px;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, sx, sy, side, side, 0, 0, px, px);
          resolve(canvas.toDataURL('image/jpeg', 0.86));
        };
        img.src = String(reader.result);
      };
      reader.readAsDataURL(file);
    });
  }

  BookFun.components.Avatar = Avatar;
  BookFun.utils.fileToSquareDataUrl = fileToSquareDataUrl;
})(window.BookFun);
