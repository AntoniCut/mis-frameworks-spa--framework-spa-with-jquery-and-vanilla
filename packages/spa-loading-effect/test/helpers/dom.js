/*
    *  --------------------------------------------------------------------------  *
    *  -----  dom.js  --  /packages/spa-loading-effect/test/helpers/dom.js  -----  *
    *  --------------------------------------------------------------------------  *
*/



//  -----  dom de jsdom para ejercitar el efecto fuera del navegador  -----
import { JSDOM } from 'jsdom';



/** @type {string[]} - `globals que se copian del window al globalThis` */
const WINDOW_VALUES = ['document', 'Event', 'CustomEvent', 'HTMLElement', 'Element', 'Node'];

/** @type {Map<string, PropertyDescriptor|undefined>} - `descriptores previos de los globals tocados` */
const savedDescriptors = new Map();

/** - `vista indexable del globalThis, para borrar los globals que añade la suite` */
const globalRecord = /** @type {Record<string, unknown>} */ (/** @type {unknown} */ (globalThis));

/** @type {(() => void)[]} - `callbacks de requestAnimationFrame encolados por la suite` */
let pendingFrames = [];

/** @type {JSDOM|null} - `dom activo de la suite` */
let activeDom = null;



/**
 * ------------------------------------
 * -----  `windowRecord(window)`  -----
 * ------------------------------------
 * - Vista indexable por nombre de los globals de un window.
 * @param {import('jsdom').JSDOM['window']} window - Window activo del dom de prueba.
 * @return {Record<string, unknown>} - `Globals del window indexados por nombre`.
 */
const windowRecord = (window) => {

    //  -----  tratar el window como un registro de globals  -----
    return /** @type {Record<string, unknown>} */ (/** @type {unknown} */ (window));
};



/**
 * ------------------------------------
 * -----  `saveDescriptor(name)`  -----
 * ------------------------------------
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
 * -----------------------------------------
 * -----  `assignGlobal(name, value)`  -----
 * -----------------------------------------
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
 * ------------------------------------
 * -----  `bridgeWindow(window)`  -----
 * ------------------------------------
 * - Copia al globalThis los globals del window que usa el efecto.
 * - Instala un `requestAnimationFrame` que encola los callbacks para que la suite los ejecute a mano.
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

    //  -----  encolar los frames en vez de esperar al navegador  -----
    assignGlobal('requestAnimationFrame', (
        /** @type {() => void} */
        callback
    ) => {

        //  -----  guardar el callback para flushFrames  -----
        pendingFrames.push(callback);

        //  -----  devolver un identificador estable  -----
        return pendingFrames.length;
    });
};



/**
 * -------------------------------
 * -----  `createDom(html)`  -----
 * -------------------------------
 * - Construye un dom de jsdom y publica sus globals en el globalThis.
 * @param {string} html - Html inicial del documento de prueba.
 * @return {JSDOM} - `dom de prueba ya montado`.
 */
export const createDom = (html) => {

    //  -----  construir el dom con el html pedido  -----
    const dom = new JSDOM(html);

    //  -----  publicar los globals del window en el globalThis  -----
    bridgeWindow(dom.window);

    //  -----  recordar el dom activo para poder cerrarlo  -----
    activeDom = dom;

    //  -----  devolver el dom montado  -----
    return dom;
};



/**
 * -----------------------------
 * -----  `flushFrames()`  -----
 * -----------------------------
 * - Ejecuta los callbacks de `requestAnimationFrame` encolados hasta ahora.
 * @return {void}
 */
export const flushFrames = () => {

    /** @type {(() => void)[]} - `callbacks encolados en este instante` */
    const frames = pendingFrames;

    //  -----  vaciar la cola antes de ejecutarla  -----
    pendingFrames = [];

    //  -----  recorrer los callbacks pendientes  -----
    for (const frame of frames)
        //  -----  ejecutar el frame como lo haría el navegador  -----
        frame();
};



/**
 * ----------------------------
 * -----  `cleanupDom()`  -----
 * ----------------------------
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

    //  -----  olvidar los frames encolados  -----
    pendingFrames = [];

    //  -----  cerrar el window del dom de prueba  -----
    activeDom?.window.close();

    //  -----  olvidar el dom activo  -----
    activeDom = null;
    
};
