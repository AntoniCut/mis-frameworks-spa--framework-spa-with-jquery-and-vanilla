/*
    *  -------------------------------------------------------------------------  *
    *  -----  dom.js  --  /packages/jquery-spa-core/test/helpers/dom.js  -----  *
    *  -------------------------------------------------------------------------  *
*/



//  -----  dom de jsdom para ejercitar el plugin fuera del navegador  -----
import { JSDOM } from 'jsdom';



/** - `html por defecto del dom de prueba: contenedor del plugin y main de la ruta` */
const DEFAULT_HTML = `<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="utf-8">
    <title>jquery-spa-core fixtures</title>
</head>
<body>
    <div id="spa-root">
        <main id="main"></main>
    </div>
</body>
</html>`;



/** - `url por defecto del dom de prueba` */
const DEFAULT_URL = 'http://127.0.0.1/';



/** @type {string[]} - `globals que se copian del window al globalThis` */
const WINDOW_VALUES = [
    'document',
    'location',
    'history',
    'CustomEvent',
    'Event',
    'MouseEvent',
    'KeyboardEvent',
    'HTMLElement',
    'HTMLAnchorElement',
    'HTMLDivElement',
    'Element',
    'Node',
    'NodeList',
    'DocumentFragment',
    'DOMParser',
    'XMLHttpRequest',
    'SVGElement',
    'MutationObserver',
    'localStorage',
    'sessionStorage',
    'navigator',
];



/** @type {string[]} - `métodos del window que se copian ya atados a su window` */
const WINDOW_FUNCTIONS = [
    'getComputedStyle',
    'scrollTo',
    'requestAnimationFrame',
    'cancelAnimationFrame',
    'matchMedia',
];



/** @type {string[]} - `globals de jQuery expuestos desde el window activo` */
const JQUERY_GLOBALS = ['jQuery', '$'];



/** @type {Map<string, PropertyDescriptor|undefined>} - `descriptores previos de los globals tocados` */
const savedDescriptors = new Map();



/** - `vista indexable del globalThis, para borrar los globals que añade la suite` */
const globalRecord = /** @type {Record<string, unknown>} */ (/** @type {unknown} */ (globalThis));



/** @type {JSDOM|null} - `dom activo de la suite` */
let activeDom = null;



/**
 * --------------------------------------------
 * -----  `windowRecord(window)`  ------------
 * --------------------------------------------
 * - Vista indexable por nombre de los globals de un window.
 * - jsdom expone globals que `Window` no declara: una vista indexable por nombre evita el any implícito.
 * @param {import('jsdom').JSDOM['window']} window - Window activo del dom de prueba.
 * @return {Record<string, unknown>} - `Globals del window indexados por nombre`.
 */
const windowRecord = (window) => {

    //  -----  tratar el window como un registro de globals  -----
    return /** @type {Record<string, unknown>} */ (/** @type {unknown} */ (window));
};



/**
 * -----------------------------------------------
 * -----  `saveDescriptor(name)`  ----------------
 * -----------------------------------------------
 * - Guarda el descriptor previo de un global antes de reemplazarlo.
 * @param {string} name - Nombre del global.
 * @return {void}
 */
const saveDescriptor = (name) => {

    //  -----  guardar una sola vez el descriptor original  -----
    if (!savedDescriptors.has(name))
        //  -----  registrar el descriptor actual del global  -----
        savedDescriptors.set(name, Object.getOwnPropertyDescriptor(globalThis, name));
};



/**
 * -------------------------------------------
 * -----  `assignGlobal(name, value)`  -------
 * -------------------------------------------
 * - Asigna un valor plano a un global, recordando el descriptor previo.
 * @param {string} name - Nombre del global.
 * @param {unknown} value - Valor a asignar.
 * @return {void}
 */
const assignGlobal = (name, value) => {

    //  -----  recordar el descriptor previo  -----
    saveDescriptor(name);

    //  -----  reemplazar el global  -----
    Object.defineProperty(globalThis, name, {
        value,
        writable: true,
        configurable: true,
        enumerable: true,
    });
};



/**
 * ----------------------------------
 * -----  `bridgeJQuery(window)`  ---
 * ----------------------------------
 * - Expone `jQuery` y `$` como accesores del window activo.
 * - El plugin usa el `jQuery` global; el core lo escribe en `window`.
 * @param {import('jsdom').JSDOM['window']} window - Window activo del dom de prueba.
 * @return {void}
 */
const bridgeJQuery = (window) => {

    /** @type {Record<string, unknown>} - `globals del window indexados por nombre` */
    const windowValues = windowRecord(window);

    //  -----  recorrer los globals de jQuery  -----
    for (const name of JQUERY_GLOBALS) {

        //  -----  recordar el descriptor previo del global  -----
        saveDescriptor(name);

        //  -----  reenviar lecturas y escrituras al window activo  -----
        Object.defineProperty(globalThis, name, {
            configurable: true,
            enumerable: false,
            get: () => windowValues[name],

            /** - `escritura del global, redirigida al window` */
            set: (value) => {

                //  -----  dejar el valor en el window para que el plugin lo lea  -----
                windowValues[name] = value;
            },
        });
    }
};



/**
 * ---------------------------------------
 * -----  `bridgeWindow(window)`  --------
 * ---------------------------------------
 * - Copia al globalThis los globals del window que usa el código del core.
 * @param {import('jsdom').JSDOM['window']} window - Window activo del dom de prueba.
 * @return {void}
 */
const bridgeWindow = (window) => {

    /** @type {Record<string, unknown>} - `globals del window indexados por nombre` */
    const windowValues = windowRecord(window);

    //  -----  exponer el propio window  -----
    assignGlobal('window', window);

    //  -----  recorrer los valores del window  -----
    for (const name of WINDOW_VALUES) {

        //  -----  omitir los globals que este jsdom no define  -----
        if (windowValues[name] === undefined)
            //  -----  pasar al siguiente global  -----
            continue;

        //  -----  copiar el valor del window al global  -----
        assignGlobal(name, windowValues[name]);
    }

    //  -----  recorrer los métodos del window  -----
    for (const name of WINDOW_FUNCTIONS) {

        /** - `método del window en esta iteración` */
        const value = windowValues[name];

        //  -----  omitir los métodos que este jsdom no define  -----
        if (typeof value !== 'function')
            //  -----  pasar al siguiente método  -----
            continue;

        //  -----  copiar el método ya atado a su window  -----
        assignGlobal(name, value.bind(window));
    }

    //  -----  exponer jQuery y $ desde el window activo  -----
    bridgeJQuery(window);
};



/**
 * ----------------------------------------------
 * -----  `createDom(html, options = {})`  -----
 * ----------------------------------------------
 * - Construye un dom de jsdom y publica sus globals en el globalThis.
 * @param {string} [html] - Html inicial del documento de prueba.
 * @param {{ url?: string }} [options] - Url del documento de prueba.
 * @return {JSDOM} - `dom de prueba ya montado`.
 */
export const createDom = (html, options = {}) => {

    //  -----  construir el dom con la url pedida  -----
    const dom = new JSDOM(html ?? DEFAULT_HTML, {
        url: options.url ?? DEFAULT_URL,
        pretendToBeVisual: true,
    });

    //  -----  publicar los globals del window en el globalThis  -----
    bridgeWindow(dom.window);

    //  -----  recordar el dom activo para poder cerrarlo  -----
    activeDom = dom;

    //  -----  devolver el dom montado  -----
    return dom;
};



/**
 * ---------------------------
 * -----  `cleanupDom()`  ---
 * ---------------------------
 * - Cierra el dom activo y restaura los globals previos.
 * @return {void}
 */
export const cleanupDom = () => {

    //  -----  recorrer los globals que tocó la suite  -----
    for (const [name, descriptor] of savedDescriptors) {

        //  -----  dejar el global como estaba antes del test  -----
        if (descriptor)
            //  -----  restaurar el descriptor previo  -----
            Object.defineProperty(globalThis, name, descriptor);

        //  -----  borrar el global que no existía antes  -----
        else
            //  -----  retirar el global añadido por la suite  -----
            delete globalRecord[name];
    }

    //  -----  olvidar los descriptores guardados  -----
    savedDescriptors.clear();

    //  -----  cerrar el window del dom de prueba  -----
    activeDom?.window.close();

    //  -----  olvidar el dom activo  -----
    activeDom = null;
};
