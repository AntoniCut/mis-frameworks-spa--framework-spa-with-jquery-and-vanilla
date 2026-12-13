/*
    *  ---------------------------------------------------------------------------------------  *
    *  -----  php-mysql-page.cjs.js  --  /src/scripts/pages/stack/php-mysql-page.cjs.js  -----  *
    *  ---------------------------------------------------------------------------------------  *
*/


(() => {

    /** @type {HTMLElement|null} - `aviso del script clásico` */
    const status = document.querySelector('[data-php-mysql-cjs-status]');

    //  -----  salir si el demo todavía no está en el DOM  -----
    if (!status)
        //  -----  no hay destino para el aviso  -----
        return;

    //  -----  confirmar que el script clásico ya se ejecutó  -----
    status.textContent = 'php-mysql-page.cjs.js cargado. La consulta la envía el módulo ESM.';

})();
