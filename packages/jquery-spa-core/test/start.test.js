/*
    *  -----------------------------------------------------------------------------  *
    *  -----  start.test.js  --  /packages/jquery-spa-core/test/start.test.js  -----  *
    *  -----------------------------------------------------------------------------  *
*/



//  -----  aserciones de node  -----
import assert from 'node:assert/strict';

//  -----  runner y dobles de módulo de node  -----
import test, { mock } from 'node:test';

//  -----  dom de jsdom compartido por la suite  -----
import { cleanupDom, createDom } from './helpers/dom.js';

//  -----  instalación de jQuery sobre el dom de prueba  -----
import { installJQuery } from './helpers/spa.js';



/** @type {string[]} - `llamadas al doble de la cadena clásica` */
const classicFallbackCalls = [];



/*
    *  ---------------------------------------------------------------------  *
    *  -----  doble del fallback CDN → local ANTES de cargar start.js  -----  *
    *  ---------------------------------------------------------------------  *
*/

/**
 * -------------------------------
 * -----  `fallbackMock {}`  -----
 * -------------------------------
 * - Las versiones antiguas de `@types/node` no declaran `exports`.
 * @type {Parameters<typeof mock.module>[1] & { exports: object }}
 */
const fallbackMock = {

    /** - `exportaciones del módulo simulado` */
    exports: {

        /** - `doble del fallback clásico, sin red y sin <script>` */
        fallbackJQueryJQueryUI: () => {

            //  -----  anotar que la cadena clásica se ejecutó  -----
            classicFallbackCalls.push('fallback-jquery-jquery-ui');

            //  -----  resolver como lo haría la cadena real  -----
            return Promise.resolve();
        },
    },
};

//  -----  interceptar el fallback clásico: evita inyectar <script> en jsdom  -----
mock.module(
    new URL('../src/libs/jquery/loaders/fallback-jquery-jquery-ui.js', import.meta.url).href,
    fallbackMock
);

//  -----  cargar el módulo real bajo prueba, ya con el doble aplicado  -----
const { start } = await import('../src/start.js');



/**
 * ------------------------------
 * -----  `runStart(options)`  -----
 * ------------------------------
 * - Ejecuta `start()` y espera a que el arranque invoque `initSpa`.
 * @param {Record<string, unknown>} options - Opciones extra para `start()`.
 * @return {Promise<{ initSpaCalls: number }>} - `Número de veces que se llamó a initSpa`.
 */
const runStart = async (options) => {

    /** @type {(value?: unknown) => void} - `resolución de la espera de initSpa` */
    let resolveInitSpa;

    /** - `promesa que se resuelve cuando start() llama a initSpa` */
    const initSpaCalled = new Promise((resolve) => { resolveInitSpa = resolve; });

    /** - `contador de llamadas a initSpa` */
    let initSpaCalls = 0;

    //  -----  arrancar el core con el callback de prueba  -----
    start({

        ...options,

        /** - `callback del sitio: cuenta la llamada y libera la espera` */
        initSpa: () => {
            initSpaCalls += 1;
            resolveInitSpa();
        },
    });

    //  -----  esperar a que el arranque llegue al callback del sitio  -----
    await initSpaCalled;

    //  -----  devolver el conteo observado  -----
    return { initSpaCalls };
};



test('A1 — start() sin initSpa lanza un error explícito', () => {

    //  -----  sin opciones: la llamada sin argumentos es deliberada  -----
    assert.throws(() => (/** @type {any} */ (start))(), { message: /start\(\) requiere options\.initSpa \(función\)/ });

    //  -----  con opciones pero sin initSpa: el caso inválido es deliberado  -----
    assert.throws(() => (/** @type {any} */ (start))({ isJQueryModule: true }), { message: /start\(\) requiere options\.initSpa/ });
});



test('A2 — la rama ESM registra el plugin y llama a initSpa', async () => {

    //  -----  construir el dom de prueba sin jQuery previo  -----
    const dom = createDom();

    //  -----  ejecutar la prueba con el dom montado  -----
    try {

        /** - `window de la prueba, con jQuery enganchado por el arranque` */
        const testWindow = /** @type {LabWindow} */ (/** @type {unknown} */ (dom.window));

        //  -----  afirmar que el arranque parte sin jQuery en el dom  -----
        assert.equal(testWindow.jQuery, undefined);

        //  -----  primera forma: start({ initSpa }), rama ESM por defecto  -----
        const firstRun = await runStart({});

        //  -----  el arranque cargó jQuery core en el window  -----
        assert.ok(testWindow.jQuery, 'el arranque dejó jQuery en el window');

        /** @type {LabJQuery} - `jQuery cargado por la rama ESM` */
        const $loaded = testWindow.jQuery;

        //  -----  la versión cargada es la 4.x  -----
        assert.match($loaded.fn.jquery, /^4\./);

        //  -----  el plugin quedó registrado en el prototipo de jQuery  -----
        assert.equal(typeof $loaded.fn.spaWithMethodLoadFromJQuery, 'function');

        //  -----  initSpa se llamó una sola vez  -----
        assert.equal(firstRun.initSpaCalls, 1);

        //  -----  olvidar el registro previo para atribuir el siguiente a start()  -----
        //  -----  el plugin es una propiedad requerida del prototipo: se borra como registro dinámico  -----
        delete $loaded.fn.spaWithMethodLoadFromJQuery;

        //  -----  segunda forma: start({ isJQueryModule: true, initSpa })  -----
        const secondRun = await runStart({ isJQueryModule: true });

        //  -----  el plugin se volvió a registrar  -----
        assert.equal(typeof $loaded.fn.spaWithMethodLoadFromJQuery, 'function');

        //  -----  initSpa se llamó una sola vez también en esta forma  -----
        assert.equal(secondRun.initSpaCalls, 1);
    }
    finally {

        //  -----  desmontar el dom de prueba  -----
        cleanupDom();
    }
});



test('A3 — la rama clásica registra el plugin, llama a initSpa y no usa la ESM', async () => {

    //  -----  construir el dom de prueba  -----
    const dom = createDom();

    //  -----  ejecutar la prueba con el dom montado  -----
    try {

        //  -----  instalar una instancia propia de jQuery atada a este dom  -----
        const $own = await installJQuery();

        //  -----  olvidar el registro previo para atribuir el registro a start()  -----
        //  -----  el plugin es opcional en el tipo: se borra como registro dinámico  -----
        delete $own.fn.spaWithMethodLoadFromJQuery;

        //  -----  arrancar en modo clásico  -----
        const classicRun = await runStart({ isJQueryModule: false });

        //  -----  la cadena clásica se ejecutó exactamente una vez  -----
        assert.equal(classicFallbackCalls.length, 1);

        //  -----  el plugin quedó registrado en el prototipo de jQuery  -----
        assert.equal(typeof $own.fn.spaWithMethodLoadFromJQuery, 'function');

        //  -----  initSpa se llamó una sola vez  -----
        assert.equal(classicRun.initSpaCalls, 1);

        //  -----  la rama ESM no reemplazó la instancia de jQuery del dom  -----
        assert.equal(/** @type {LabWindow} */ (/** @type {unknown} */ (dom.window)).jQuery, $own);
    }
    finally {

        //  -----  desmontar el dom de prueba  -----
        cleanupDom();
    }
});
