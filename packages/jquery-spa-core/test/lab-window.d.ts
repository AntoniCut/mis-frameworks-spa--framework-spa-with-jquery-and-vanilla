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
 *   `<reference>` y TypeScript 6 y 7 dejaron de resolver.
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
 * - Window del dom de prueba: el `Window` del DOM con jQuery enganchado por la suite.
 * - Se ancla en `Window` y **no** en `import('jsdom').JSDOM['window']`: jsdom no publica
 *   tipos, así que esa referencia colapsaba a `any` sin avisar (y a un window ajeno en
 *   otros entornos).
 * - `jQuery` y `$` se quitan del `Window` heredado y se re-declaran opcionales: el repo
 *   aumenta `Window` con `jQuery: JQueryStatic` obligatorio, y un `LabJQuery` no llena ese
 *   tipo. Antes de `start()` el window del test no tiene jQuery, por eso son opcionales.
 */
type LabWindow = Omit<Window, 'jQuery' | '$'> & {

    /** - `jQuery cargado por el arranque o instalado por el test` */
    jQuery?: LabJQuery;

    /** - `alias de jQuery en el window` */
    $?: LabJQuery;
};



/**
 * ------------------------------------------
 * -----  guardas de las dos trampas  -------
 * ------------------------------------------
 * - `AssertTrue` falla la compilación cuando el tipo deja de cumplir lo que promete.
 */

/** - `exige que T sea true, para convertir una comprobación de tipos en un error` */
type AssertTrue<T extends true> = T;

/** - `true salvo cuando T es any, el modo en que un ancla rota pasa desapercibida` */
type NotAny<T> = 0 extends 1 & T ? false : true;

/** - `falla si LabWindow cayó en any (ancla rota)` */
type _LabWindowIsNotAny = AssertTrue<NotAny<LabWindow>>;

/** - `falla si un LabJQuery no se puede escribir en el window de prueba` */
type _LabJQueryIsWritable = AssertTrue<LabJQuery extends NonNullable<LabWindow['jQuery']> ? true : false>;
