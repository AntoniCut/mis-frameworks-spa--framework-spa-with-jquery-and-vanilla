/*
    *  ------------------------------------------------------------------------------------------------------------  *
    *  -----  effect-loading-page.test.js  --  /packages/spa-loading-effect/test/effect-loading-page.test.js  -----  *
    *  ------------------------------------------------------------------------------------------------------------  *
*/



//  -----  aserciones de node  -----
import assert from 'node:assert/strict';

//  -----  runner de tests de node  -----
import test from 'node:test';

//  -----  dom de jsdom compartido por la suite  -----
import { cleanupDom, createDom, flushFrames } from './helpers/dom.js';

//  -----  efecto bajo prueba  -----
import { effectLoadingPage } from '../src/effect-loading-page.js';



/** - `html con los dos nodos que el efecto necesita` */
const LOADER_HTML = `<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="utf-8">
    <title>spa-loading-effect</title>
</head>
<body>
    <div id="loader"></div>
    <div id="layout"></div>
</body>
</html>`;

/** - `html sin el nodo del loader` */
const HTML_WITHOUT_LOADER = `<!DOCTYPE html>
<html lang="es">
<body>
    <div id="layout"></div>
</body>
</html>`;

/** - `html sin el nodo del layout` */
const HTML_WITHOUT_LAYOUT = `<!DOCTYPE html>
<html lang="es">
<body>
    <div id="loader"></div>
</body>
</html>`;



/**
 * ------------------------
 * -----  `settle()`  -----
 * ------------------------
 * - Deja correr las microtareas pendientes del efecto.
 * @return {Promise<void>} - `Termina cuando la cola de microtareas se vació`.
 */
const settle = () => {

    //  -----  esperar un turno real, fuera de los timers simulados  -----
    return new Promise((resolve) => {

        //  -----  resolver en el próximo setImmediate  -----
        setImmediate(resolve);
    });
};



/**
 * -----------------------------
 * -----  `textOf(call)`  ------
 * -----------------------------
 * - Junta los argumentos de texto de una llamada a consola, sin estilos ni objetos.
 * @param {{ method: string, args: unknown[] }} call - Llamada capturada.
 * @return {string} - `Texto plano de la llamada`.
 */
const textOf = (call) => {

    //  -----  quedarse solo con los argumentos de texto  -----
    return call.args.filter((arg) => typeof arg === 'string').join(' ');
};



/**
 * ---------------------------------
 * -----  `captureConsole(t)`  -----
 * ---------------------------------
 * - Registra las llamadas a consola y las restaura al terminar el test.
 * @param {import('node:test').TestContext} t - Contexto del test.
 * @return {{ method: string, args: unknown[] }[]} - `Llamadas capturadas en orden`.
 */
const captureConsole = (t) => {

    /** @type {{ method: string, args: unknown[] }[]} - `llamadas capturadas en orden` */
    const calls = [];

    //  -----  espiar los tres métodos que usa el efecto  -----
    for (const method of /** @type {const} */ (['log', 'warn', 'error'])) {

        /**
         * ----------------------------
         * -----  `record(args)`  -----
         * ----------------------------
         * - Guarda una llamada a consola con su método y argumentos.
         * @param {unknown[]} args - Argumentos crudos de la llamada.
         * @return {void}
         */
        const record = (...args) => {

            //  -----  guardar método y argumentos crudos  -----
            calls.push({ method, args });
        };

        //  -----  reemplazar el método guardando cada llamada  -----
        t.mock.method(console, method, record);
    }

    //  -----  devolver el registro de llamadas  -----
    return calls;
};



/**
 * --------------------------------------
 * -----  `markFirstRouteLoaded()`  -----
 * --------------------------------------
 * - Marca la ventana de prueba como si la primera ruta ya hubiera cargado.
 * @return {void}
 */
const markFirstRouteLoaded = () => {

    /** @type {Window & { __spaFirstRouteLoaded?: boolean }} - `ventana con la marca de la primera ruta` */
    const browserWindow = /** @type {Window & { __spaFirstRouteLoaded?: boolean }} */ (
        /** @type {unknown} */ (window)
    );

    //  -----  dejar la marca que espera el efecto  -----
    browserWindow.__spaFirstRouteLoaded = true;
};



test('A1: con la marca puesta funde layout y loader y quita el loader al terminar la transición', async (t) => {

    //  -----  simular solo los tiempos del efecto  -----
    t.mock.timers.enable({ apis: ['setTimeout'] });

    //  -----  espiar la consola del efecto  -----
    captureConsole(t);

    //  -----  montar el dom con los dos nodos  -----
    createDom(LOADER_HTML);

    //  -----  dar la primera ruta por cargada  -----
    markFirstRouteLoaded();

    //  -----  arrancar el efecto  -----
    effectLoadingPage();

    //  -----  dejar correr la espera de la ruta  -----
    await settle();

    //  -----  cumplir los 100 ms de gracia  -----
    t.mock.timers.tick(100);

    //  -----  dejar correr el resto de la cadena  -----
    await settle();

    /** @type {Element} - `loader de prueba` */
    const loader = /** @type {Element} */ (document.querySelector('#loader'));

    /** @type {Element} - `layout de prueba` */
    const layout = /** @type {Element} */ (document.querySelector('#layout'));

    //  -----  el layout todavía no tiene el fundido de entrada  -----
    assert.equal(layout.classList.contains('fade-in'), false);

    //  -----  ejecutar el frame pendiente  -----
    flushFrames();

    //  -----  el layout ya entró y el loader empezó a salir  -----
    assert.equal(layout.classList.contains('fade-in'), true);
    assert.equal(loader.classList.contains('fade-out'), true);

    //  -----  avisar que la transición de salida terminó  -----
    loader.dispatchEvent(new Event('transitionend'));

    //  -----  el loader ya no está en el dom  -----
    assert.equal(document.querySelector('#loader'), null);

    //  -----  desmontar el dom de prueba  -----
    cleanupDom();
});



test('A2: sin la marca no funde nada hasta que llega spa:first-route-loaded', async (t) => {

    //  -----  simular solo los tiempos del efecto  -----
    t.mock.timers.enable({ apis: ['setTimeout'] });

    //  -----  espiar la consola del efecto  -----
    captureConsole(t);

    //  -----  montar el dom sin la marca de primera ruta  -----
    createDom(LOADER_HTML);

    //  -----  arrancar el efecto  -----
    effectLoadingPage();

    //  -----  dejar correr la espera de la ruta  -----
    await settle();

    //  -----  avanzar los 100 ms de gracia por si se hubiera resuelto  -----
    t.mock.timers.tick(100);

    //  -----  dejar correr el resto de la cadena  -----
    await settle();

    //  -----  ejecutar el frame pendiente si existiera  -----
    flushFrames();

    /** @type {Element} - `loader de prueba` */
    const loader = /** @type {Element} */ (document.querySelector('#loader'));

    /** @type {Element} - `layout de prueba` */
    const layout = /** @type {Element} */ (document.querySelector('#layout'));

    //  -----  el efecto sigue esperando y no tocó las clases  -----
    assert.equal(layout.classList.contains('fade-in'), false);
    assert.equal(loader.classList.contains('fade-out'), false);

    //  -----  avisar que la primera ruta cargó  -----
    document.dispatchEvent(new Event('spa:first-route-loaded'));

    //  -----  dejar correr la espera resuelta  -----
    await settle();

    //  -----  cumplir los 100 ms de gracia  -----
    t.mock.timers.tick(100);

    //  -----  dejar correr el resto de la cadena  -----
    await settle();

    //  -----  ejecutar el frame pendiente  -----
    flushFrames();

    //  -----  ahora sí el layout entró y el loader salió  -----
    assert.equal(layout.classList.contains('fade-in'), true);
    assert.equal(loader.classList.contains('fade-out'), true);

    //  -----  desmontar el dom de prueba  -----
    cleanupDom();
});



test('A3: un spa:route-load-error no bloquea el loader y registra el fallo', async (t) => {

    //  -----  simular solo los tiempos del efecto  -----
    t.mock.timers.enable({ apis: ['setTimeout'] });

    //  -----  espiar la consola del efecto  -----
    const calls = captureConsole(t);

    //  -----  montar el dom sin la marca de primera ruta  -----
    createDom(LOADER_HTML);

    //  -----  arrancar el efecto  -----
    effectLoadingPage();

    //  -----  dejar correr la espera de la ruta  -----
    await settle();

    /** @type {Event} - `fallo de carga de la primera ruta` */
    const loadError = new Event('spa:route-load-error');

    //  -----  avisar que la primera ruta falló  -----
    document.dispatchEvent(loadError);

    //  -----  dejar correr la espera resuelta  -----
    await settle();

    //  -----  cumplir los 100 ms de gracia  -----
    t.mock.timers.tick(100);

    //  -----  dejar correr el resto de la cadena  -----
    await settle();

    //  -----  ejecutar el frame pendiente  -----
    flushFrames();

    /** @type {Element} - `loader de prueba` */
    const loader = /** @type {Element} */ (document.querySelector('#loader'));

    //  -----  el loader se funde igual que en el camino feliz  -----
    assert.equal(loader.classList.contains('fade-out'), true);

    /** @type {{ method: string, args: unknown[] }|undefined} - `salida del error de carga` */
    const errorCall = calls.find((call) => {

        //  -----  buscar el error con el texto del fallo de ruta  -----
        return call.method === 'error' && textOf(call).includes('Error en carga inicial de ruta SPA');
    });

    //  -----  el fallo quedó registrado  -----
    assert.ok(errorCall);

    //  -----  el error recibió el evento que lo disparó  -----
    assert.ok(errorCall.args.includes(loadError));

    //  -----  la salida lleva el scope del paquete  -----
    assert.match(textOf(errorCall), /\[spa-loading-effect\/effect-loading-page\]/);

    //  -----  desmontar el dom de prueba  -----
    cleanupDom();
});



test('A4: si falta el loader o el layout no toca el dom y registra el error', async (t) => {

    //  -----  simular solo los tiempos del efecto  -----
    t.mock.timers.enable({ apis: ['setTimeout'] });

    //  -----  espiar la consola del efecto  -----
    const calls = captureConsole(t);

    /** @type {{ name: string, html: string }[]} - `documentos incompletos a probar` */
    const scenarios = [
        { name: 'sin #loader', html: HTML_WITHOUT_LOADER },
        { name: 'sin #layout', html: HTML_WITHOUT_LAYOUT },
    ];

    //  -----  recorrer los dos documentos incompletos  -----
    for (const scenario of scenarios) {

        //  -----  vaciar las llamadas del escenario anterior  -----
        calls.length = 0;

        //  -----  montar el dom incompleto  -----
        createDom(scenario.html);

        //  -----  dar la primera ruta por cargada  -----
        markFirstRouteLoaded();

        /** - `html del cuerpo antes de arrancar el efecto` */
        const htmlBefore = document.body.innerHTML;

        //  -----  arrancar el efecto  -----
        effectLoadingPage();

        //  -----  dejar correr el efecto  -----
        await settle();

        /** @type {{ method: string, args: unknown[] }|undefined} - `salida del dom incompleto` */
        const errorCall = calls.find((call) => {

            //  -----  buscar el error del dom incompleto  -----
            return call.method === 'error' && textOf(call).includes('Loader o layout no encontrado en el DOM');
        });

        //  -----  el dom incompleto quedó registrado  -----
        assert.ok(errorCall, scenario.name);

        //  -----  la salida lleva el scope del paquete  -----
        assert.match(textOf(errorCall), /\[spa-loading-effect\/effect-loading-page\]/);

        //  -----  el dom quedó exactamente como estaba  -----
        assert.equal(document.body.innerHTML, htmlBefore);

        //  -----  desmontar el dom del escenario  -----
        cleanupDom();
    }
});



test('A5: sin marca y sin evento, a los 6000 ms el efecto se resuelve por fallback', async (t) => {

    //  -----  simular solo los tiempos del efecto  -----
    t.mock.timers.enable({ apis: ['setTimeout'] });

    //  -----  espiar la consola del efecto  -----
    const calls = captureConsole(t);

    //  -----  montar el dom sin la marca de primera ruta  -----
    createDom(LOADER_HTML);

    //  -----  arrancar el efecto  -----
    effectLoadingPage();

    //  -----  dejar correr la espera de la ruta  -----
    await settle();

    //  -----  agotar el tiempo límite de la primera ruta  -----
    t.mock.timers.tick(6000);

    //  -----  dejar correr la espera resuelta  -----
    await settle();

    /** @type {{ method: string, args: unknown[] }|undefined} - `salida del tiempo agotado` */
    const warnCall = calls.find((call) => {

        //  -----  buscar el aviso del fallback por tiempo  -----
        return call.method === 'warn' && textOf(call).includes('Timeout esperando primera ruta SPA');
    });

    //  -----  el fallback quedó registrado  -----
    assert.ok(warnCall);

    //  -----  el aviso nombra el tiempo agotado  -----
    assert.ok(textOf(warnCall).includes('6000ms'));

    //  -----  la salida lleva el scope del paquete  -----
    assert.match(textOf(warnCall), /\[spa-loading-effect\/effect-loading-page\]/);

    //  -----  cumplir los 100 ms de gracia  -----
    t.mock.timers.tick(100);

    //  -----  dejar correr el resto de la cadena  -----
    await settle();

    //  -----  ejecutar el frame pendiente  -----
    flushFrames();

    /** @type {Element} - `loader de prueba` */
    const loader = /** @type {Element} */ (document.querySelector('#loader'));

    //  -----  el loader se ocultó igual por el fallback  -----
    assert.equal(loader.classList.contains('fade-out'), true);

    //  -----  desmontar el dom de prueba  -----
    cleanupDom();
});



test('A6: un fallo dentro del efecto se registra y no queda como rechazo sin manejar', async (t) => {

    //  -----  simular solo los tiempos del efecto  -----
    t.mock.timers.enable({ apis: ['setTimeout'] });

    //  -----  espiar la consola del efecto  -----
    const calls = captureConsole(t);

    //  -----  montar el dom con los dos nodos  -----
    createDom(LOADER_HTML);

    //  -----  dar la primera ruta por cargada  -----
    markFirstRouteLoaded();

    /** @type {Error} - `fallo inyectado en la búsqueda del dom` */
    const boom = new Error('boom');

    /** @type {Document} - `documento de prueba` */
    const doc = /** @type {Document} */ (document);

    //  -----  hacer fallar la búsqueda de nodos  -----
    doc.querySelector = /** @type {typeof doc.querySelector} */ (() => {

        //  -----  lanzar el fallo inyectado  -----
        throw boom;
    });

    //  -----  arrancar el efecto  -----
    effectLoadingPage();

    //  -----  dejar correr el efecto hasta el rechazo  -----
    await settle();

    /** @type {{ method: string, args: unknown[] }|undefined} - `salida del rechazo` */
    const errorCall = calls.find((call) => {

        //  -----  buscar el error del efecto  -----
        return call.method === 'error' && textOf(call).includes('Error en runLoadingEffect');
    });

    //  -----  el rechazo quedó registrado  -----
    assert.ok(errorCall);

    //  -----  el error registrado es el que se lanzó  -----
    assert.ok(errorCall.args.includes(boom));

    //  -----  la salida lleva el scope del paquete  -----
    assert.match(textOf(errorCall), /\[spa-loading-effect\/effect-loading-page\]/);

    //  -----  desmontar el dom de prueba  -----
    cleanupDom();
});



test('A7: todas las salidas pasan por el logger con scope y versión', async (t) => {

    //  -----  simular solo los tiempos del efecto  -----
    t.mock.timers.enable({ apis: ['setTimeout'] });

    //  -----  espiar la consola del efecto  -----
    const calls = captureConsole(t);

    //  -----  montar el dom con los dos nodos  -----
    createDom(LOADER_HTML);

    //  -----  dar la primera ruta por cargada  -----
    markFirstRouteLoaded();

    //  -----  arrancar el efecto  -----
    effectLoadingPage();

    //  -----  dejar correr el efecto  -----
    await settle();

    /** @type {{ method: string, args: unknown[] }[]} - `separadores sueltos en consola` */
    const separators = calls.filter((call) => {

        //  -----  buscar los console.log('\n') de separación  -----
        return call.args.length === 1 && call.args[0] === '\n';
    });

    //  -----  ya no hay separadores sueltos  -----
    assert.deepEqual(separators, []);

    /** @type {{ method: string, args: unknown[] }|undefined} - `banner de arranque` */
    const banner = calls.find((call) => {

        //  -----  buscar la salida con el scope del paquete  -----
        return textOf(call).includes('spa-loading-effect/effect-loading-page');
    });

    //  -----  el banner salió por el logger  -----
    assert.ok(banner);

    //  -----  el banner nombra la versión del paquete  -----
    assert.ok(textOf(banner).includes('0.1.0'));

    //  -----  el banner usa el método de log del logger  -----
    assert.equal(banner.method, 'log');

    //  -----  desmontar el dom de prueba  -----
    cleanupDom();
});
