/*
    *  --------------------------------------------------------  *
    *  -----  /tooltips.js  --  /src/scripts/tooltips.js  -----  *
    *  --------------------------------------------------------  *
*/

(($) => {


    /** - `logger de desarrollo del script` */
    const log = globalThis.DevLogger.createLogger({
        scope: 'site/scripts/tooltips',
        version: '1.0.0',
    });

    //  -----  separador del script  -----
    log.section('tooltips');


    /*
      -----------------------------------
      ----------  1. Tooltips  ----------
      -----------------------------------
  */

    if (typeof $.fn.tooltip !== 'function')
        return;

    //  -----  Evitar re-inicializar el widget al navegar entre rutas SPA  -----
    if ($(document).data('ui-tooltip')) {
        try {
            $(document).tooltip('destroy');
        } catch (_) { /* noop */ }
    }

    $(document).tooltip();

    
})(jQuery);
