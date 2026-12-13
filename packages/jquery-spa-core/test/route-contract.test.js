/*
    *  -----------------------------------------------------------------------------------  *
    *  -----  route-contract.test.js  --  /packages/jquery-spa-core/test/route-contract.test.js  -----  *
    *  -----------------------------------------------------------------------------------  *
*/


//  -----  aserciones de node  -----
import assert from 'node:assert/strict';

//  -----  runner y hooks de node  -----
import test, { after, before } from 'node:test';

//  -----  dom de jsdom compartido por la suite  -----
import { cleanupDom, createDom } from './helpers/dom.js';

//  -----  servidor estático de fixtures  -----
import { createFixtureServer } from './helpers/http-server.js';

//  -----  arranque de jQuery y del plugin sobre el dom de prueba  -----
import { installJQuery, mountSpa, registerSpaPlugin, trackHistoryReplaceState, waitForSpaEvent } from './helpers/spa.js';



/** @type {{ baseUrl: string, close: () => Promise<void> }} - `servidor de fixtures de la suite` */
let fixtureServer;







/** @type {RouteManifest[]} - `manifiesto de prueba de las rutas` */
const TEST_MANIFEST = [

    { id: 'route-a', path: '/', file: 'route-a' },
    { id: 'route-b', path: '/route-b', file: 'route-b' },
    { id: 'route-broken', path: '/broken', file: 'route-broken' },
    { id: '404NotFoundPage', path: '/404-not-found', file: 'route-a' },
];



/**
 * ----------------------------------
 * -----  `setupSpaDom()`  ---------
 * ----------------------------------
 * - Monta un dom aislado con jQuery y el plugin ya registrado.
 * @async
 * @return {Promise<import('jsdom').JSDOM>} - `dom de la prueba`.
 */
const setupSpaDom = async () => {

    //  -----  construir el dom apuntando al servidor de fixtures  -----
    const dom = createDom(undefined, { url: `${fixtureServer.baseUrl}/` });

    //  -----  cargar jQuery sobre el dom de la prueba  -----
    await installJQuery();

    //  -----  registrar el plugin SPA v5 en el jQuery de este dom  -----
    registerSpaPlugin();

    //  -----  devolver el dom montado  -----
    return dom;
};



before(async () => {

    //  -----  levantar el servidor de fixtures en un puerto efímero  -----
    fixtureServer = await createFixtureServer();

    //  -----  publicar la base para los módulos de ruta de los fixtures  -----
    globalThis.__FIXTURE_BASE__ = fixtureServer.baseUrl;
});



after(async () => {

    //  -----  cerrar el servidor de fixtures  -----
    await fixtureServer.close();
});



test('A4 — una ruta con file route-a importa route-a.js y toma su primer export', async (t) => {

    //  -----  montar el dom aislado de la prueba  -----
    await setupSpaDom();

    //  -----  ejecutar la prueba con el dom montado  -----
    try {

        //  -----  esperar el evento de ruta cargada antes de navegar  -----
        const routeLoaded = waitForSpaEvent('spa:route-loaded');

        //  -----  arrancar la navegación inicial en la raíz del manifiesto  -----
        mountSpa({ routeManifest: TEST_MANIFEST, url: '/' });

        //  -----  observar el replaceState con el que init cierra la ruta  -----
        const initSettled = trackHistoryReplaceState(t);

        //  -----  esperar a que la ruta quede pintada  -----
        const { detail } = await routeLoaded;

        //  -----  esperar a que init termine de confirmar la ruta  -----
        await initSettled;

        //  -----  la ruta cargada es el export de route-a.js  -----
        assert.equal(detail.route.id, 'route-a');

        //  -----  el import usado fue ${routeModulesBase}/route-a.js  -----
        assert.deepEqual(globalThis.__loadedRouteModules, ['route-a']);

        //  -----  el html de la vista llegó al contenedor de la ruta  -----
        assert.match(globalThis.document.querySelector('#main')?.innerHTML ?? '', /id="view-a"/);
    }
    finally {

        //  -----  desmontar el dom de la prueba  -----
        cleanupDom();
    }
});



test('A4 — con dos exports en route-b.js gana el primero del módulo', async (t) => {

    //  -----  montar el dom aislado de la prueba  -----
    await setupSpaDom();

    //  -----  ejecutar la prueba con el dom montado  -----
    try {

        //  -----  esperar el evento de ruta cargada antes de navegar  -----
        const routeLoaded = waitForSpaEvent('spa:route-loaded');

        //  -----  navegar a la ruta con dos exports  -----
        mountSpa({ routeManifest: TEST_MANIFEST, url: '/route-b' });

        //  -----  observar el replaceState con el que init cierra la ruta  -----
        const initSettled = trackHistoryReplaceState(t);

        //  -----  esperar a que la ruta quede pintada  -----
        const { detail } = await routeLoaded;

        //  -----  esperar a que init termine de confirmar la ruta  -----
        await initSettled;

        //  -----  el módulo importado fue route-b.js  -----
        assert.ok(globalThis.__loadedRouteModules, 'los fixtures registraron su import');

        //  -----  el último módulo evaluado es el de la ruta navegada  -----
        assert.equal(globalThis.__loadedRouteModules.at(-1), 'route-b');

        //  -----  ganó el primer export del módulo (firstExport)  -----
        assert.equal(detail.route.id, 'route-b-first');

        //  -----  el html inyectado es el del primer export, no el del segundo  -----
        assert.match(globalThis.document.querySelector('#main')?.innerHTML ?? '', /id="view-b"/);
    }
    finally {

        //  -----  desmontar el dom de la prueba  -----
        cleanupDom();
    }
});



test('A5 — un módulo roto entrega la 404 y no se reintenta en una segunda navegación', async (t) => {

    //  -----  montar el dom aislado de la prueba  -----
    await setupSpaDom();

    //  -----  espiar la consola: el aviso de módulo roto es la prueba del no-reintento  -----
    const warnSpy = t.mock.method(globalThis.console, 'warn');

    /** @type {() => Array<{ arguments: unknown[] }>} - `avisos de módulo roto ya emitidos` */
    const brokenWarnings = () => warnSpy.mock.calls

        //  -----  quedarse con los avisos de módulo roto  -----
        .filter((call) => call.arguments.some((arg) => String(arg).includes('Módulo de ruta previamente roto')));

    //  -----  ejecutar la prueba con el dom montado  -----
    try {

        //  -----  esperar la primera ruta  -----
        const firstLoad = waitForSpaEvent('spa:route-loaded');

        //  -----  navegación inicial a la ruta cuyo módulo lanza al importarse  -----
        mountSpa({ routeManifest: TEST_MANIFEST, url: '/broken' });

        //  -----  observar el replaceState con el que init cierra la ruta  -----
        const initSettled = trackHistoryReplaceState(t);

        //  -----  esperar a que la 404 quede pintada  -----
        const first = await firstLoad;

        //  -----  esperar a que init termine de confirmar la ruta  -----
        await initSettled;

        //  -----  la ruta pintada es la 404 del manifiesto  -----
        assert.equal(first.detail.route.id, 'route-a');

        //  -----  el módulo roto se importó una sola vez  -----
        assert.equal(globalThis.__brokenRouteImports, 1);

        //  -----  en la primera navegación el módulo aún no estaba marcado como roto  -----
        assert.equal(brokenWarnings().length, 0);

        //  -----  esperar la segunda navegación  -----
        const secondLoad = waitForSpaEvent('spa:route-loaded');

        //  -----  abrir el enlace al módulo roto desde la vista ya pintada  -----
        (/** @type {HTMLElement} */ (globalThis.document.querySelector('#link-route-broken'))).click();

        //  -----  esperar a que la segunda navegación termine  -----
        const second = await secondLoad;

        //  -----  la segunda navegación vuelve a la 404  -----
        assert.equal(second.detail.route.id, 'route-a');

        //  -----  el módulo roto no se volvió a evaluar  -----
        assert.equal(globalThis.__brokenRouteImports, 1);

        //  -----  el plugin omitió el reimport y lo avisó una sola vez  -----
        assert.equal(brokenWarnings().length, 1);

        //  -----  el aviso nombra el módulo roto concreto  -----
        assert.match(String(brokenWarnings()[0].arguments.join(' ')), /route-broken/);
    }
    finally {

        //  -----  devolver la consola a su estado normal  -----
        warnSpy.mock.restore();

        //  -----  desmontar el dom de la prueba  -----
        cleanupDom();
    }
});
