/**
 * BOOKFUN · Datos de actividad de demostración.
 * El nombre, el correo y la foto vienen de la cuenta creada en Acceso; la racha y las
 * páginas por día son reales (StreakService, localStorage). Lo que sigue es el
 * "historial previo" ilustrativo que completa las estadísticas del panel.
 */
(function (BookFun) {
  'use strict';

  BookFun.data.activity = {
    /** Libros terminados antes de usar Bookfun (se suman a los terminados en la app). */
    finishedBooks: 12,
    lastSession: 'Hoy, 21:10',
  };
})(window.BookFun);
