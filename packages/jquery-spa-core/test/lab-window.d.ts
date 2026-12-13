/*
    *  -----------------------------------------------------------------------------  *
    *  -----  lab-window.d.ts  --  /packages/jquery-spa-core/test/  -----  *
    *  -----------------------------------------------------------------------------  *
*/



/**
 * --------------------------------
 * -----  `LabJQuery`  ------------
 * --------------------------------
 * - Tipo de la instancia de jQuery que carga la suite.
 * - Modela solo lo que los tests tocan del prototipo. No se usa el global
 *   `JQueryStatic` de `@types/jquery`: ese global vive en un `.d.ts` que llega por
 *   `<reference>` y TypeScript 6 y 7 dejaron de resolver, así que el editor lo perdía.
 */
type LabJQuery = {

    /** - `prototipo de jQuery: versión cargada y plugins registrados` */
    fn: {

        /** - `versión de jQuery cargada, por ejemplo 4.1.0` */
        jquery: string;

        /** - `plugin SPA que registra el core; A2 y A3 lo borran para re-registrarlo` */
        spaWithMethodLoadFromJQuery?: () => void;
    };
};



/**
 * ------------------------------------
 * -----  `LabWindow`  ----------------
 * ------------------------------------
 * - Window de jsdom con los globals de jQuery que engancha la suite de pruebas.
 * - `jQuery` y `$` son opcionales porque el arranque los escribe recién al cargar el core:
 *   antes de `start()` el window del test no los tiene.
 */
type LabWindow = import('jsdom').JSDOM['window'] & {

    /** - `jQuery cargado por el arranque o instalado por el test` */
    jQuery?: LabJQuery;

    /** - `alias de jQuery en el window` */
    $?: LabJQuery;
};
