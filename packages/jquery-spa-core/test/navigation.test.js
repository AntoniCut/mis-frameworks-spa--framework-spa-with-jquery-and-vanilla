/*
    *  -----------------------------------------------------------------------------------  *
    *  -----  navigation.test.js  --  /packages/jquery-spa-core/test/navigation.test.js  -----  *
    *  -----------------------------------------------------------------------------------  *
*/


//  -----  aserciones de node  -----
import assert from 'node:assert/strict';

//  -----  runner y hooks de node  -----
import test, { after, before } from 'node:test';

//  -----  dom de jsdom compartido por la suite  -----
import { cleanupDom, createDom } from './helpers/dom.js';

//  -----  servidor estático de fixtures con retención de respuestas  -----
import { createFixtureServer } from './helpers/http-server.js';

//  -----  arranque de jQuery y del plugin sobre el dom de prueba  -----
import { installJQuery, mountSpa, registerSpaPlugin, trackHistoryReplaceState, waitForSpaEvent } from './helpers/spa.js';



/** @type {Awaited<ReturnType<typeof createFixtureServer>>} - `servidor de fixtures de la suite` */
let fixtureServer;







/** - `base de la aplicación con la que se prueba el historial, como en producción` */
const TEST_BASE = '/app';



/** @type {RouteManifest[]} - `manifiesto de prueba de las rutas` */
const TEST_MANIFEST = [

    { id: 'route-a', path: '/', file: 'route-a' },
    { id: 'route-b', path: '/route-b', file: 'route-b' },
    { id: 'route-missing', path: '/missing', file: 'route-missing' },
    { id: 'route-components', path: '/components', file: 'route-components' },
];



/** - `html del dom de prueba con los huecos de layout que usa el plugin` */
const LAYOUT_HTML = `<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="utf-8">
    <title>jquery-spa-core navegación</title>
</head>
<body>
    <div id="spa-root">
        <div id="layout-slot"></div>
        <main id="main"></main>
        <footer id="layout-footer">
            <p id="footer-previo">Pie previo de la prueba</p>
        </footer>
    </div>
</body>
</html>`;



/**
 * ---------------------------
 * -----  `setupSpaDom()`  ---
 * ---------------------------
 * - Monta un dom aislado con jQuery y el plugin ya registrado.
 * @async
 * @param {string} [html] - Html opcional del documento de prueba.
 * @return {Promise<import('jsdom').JSDOM>} - `Dom de la prueba ya montado`.
 */
const setupSpaDom = async (html) => {

    //  -----  construir el dom apuntando al servidor de fixtures  -----
    const dom = createDom(html, { url: `${fixtureServer.baseUrl}/` });

    //  -----  cargar jQuery sobre el dom de la prueba  -----
    await installJQuery();

    //  -----  registrar el plugin SPA v6 en el jQuery de este dom  -----
    registerSpaPlugin();

    //  -----  devolver el dom montado  -----
    return dom;
};



/**
 * ----------------------------------
 * -----  `clickLink(selector)`  ----
 * ----------------------------------
 * - Dispara el clic real sobre un enlace del dom vivo.
 * @param {string} selector - Selector del enlace a pulsar.
 * @return {void}
 */
const clickLink = (selector) => {

    /** @type {HTMLElement|null} - `enlace de la vista pintada` */
    const link = /** @type {HTMLElement|null} */ (globalThis.document.querySelector(selector));

    //  -----  exigir que el enlace exista en la vista pintada  -----
    assert.ok(link, `falta el enlace ${selector} en la vista pintada`);

    //  -----  disparar el clic que escucha el plugin  -----
    link.click();
};



/**
 * -------------------------
 * -----  `mainHtml()`  ---
 * -------------------------
 * - Devuelve el html del contenedor principal del dom vivo.
 * @return {string} - `Html interno de #main`.
 */
const mainHtml = () => globalThis.document.querySelector('#main')?.innerHTML ?? '';



/**
 * ----------------------------------------------------
 * -----  `traceDiscardedNavigation(t, routeId)`  -----
 * ----------------------------------------------------
 * - Espera el aviso de navegación obsoleta que emite el plugin al descartar por token.
 * @param {import('node:test').TestContext} t - Contexto del test, que restaura el espía.
 * @param {string} routeId - Id de la ruta que debe quedar descartada.
 * @return {{ discarded: Promise<void>, calls: () => unknown[][], restore: () => void }} - `Espera del descarte, llamadas espiadas y restauración`.
 */
const traceDiscardedNavigation = (t, routeId) => {

    /** @type {() => void} - `resolución de la espera del descarte` */
    let resolveDiscarded;

    /** @type {Promise<void>} - `promesa que se resuelve cuando el plugin avisa del descarte` */
    const discarded = new Promise((resolve) => { resolveDiscarded = resolve; });

    //  -----  espiar console.log, donde el logger imprime los avisos de info  -----
    const logSpy = t.mock.method(globalThis.console, 'log', (/** @type {Parameters<Console['log']>} */ ...args) => {

        //  -----  resolver la espera cuando el aviso nombra la ruta descartada  -----
        if (args.some((arg) => String(arg).includes('Navegación descartada') && String(arg).includes(routeId)))
            //  -----  avisar de que el descarte ya ocurrió  -----
            resolveDiscarded();
    });

    /** @type {() => unknown[][]} - `argumentos de las llamadas espiadas` */
    const calls = () => logSpy.mock.calls.map((call) => call.arguments);

    //  -----  devolver la espera del descarte, el registro de llamadas y la restauración  -----
    return { discarded, calls, restore: () => logSpy.mock.restore() };
};



/**
 * ----------------------------------------
 * -----  `tracePushState(t)`  ------------
 * ----------------------------------------
 * - Espía `history.pushState` conservando su efecto real sobre el historial.
 * @param {import('node:test').TestContext} t - Contexto del test, que restaura el espía.
 * @return {{ calls: () => unknown[][], restore: () => void }} - `Llamadas registradas y restauración`.
 */
const tracePushState = (t) => {

    /** - `pushState original del history activo` */
    const originalPushState = globalThis.window.history.pushState.bind(globalThis.window.history);

    //  -----  espiar pushState aplicando el cambio de historial real  -----
    const pushStateSpy = t.mock.method(globalThis.window.history, 'pushState', (/** @type {Parameters<History['pushState']>} */ ...args) => {

        //  -----  aplicar el pushState real del navegador  -----
        originalPushState(...args);
    });

    //  -----  devolver las llamadas y la restauración del espía  -----
    return {
        calls: () => pushStateSpy.mock.calls.map((call) => call.arguments),
        restore: () => pushStateSpy.mock.restore(),
    };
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



test('A6 — durante la fase 1 el dom vivo no cambia mientras la vista está en vuelo', async (t) => {

    //  -----  montar el dom aislado de la prueba  -----
    await setupSpaDom();

    //  -----  ejecutar la prueba con el dom montado  -----
    try {

        //  -----  esperar el evento de ruta cargada antes de navegar  -----
        const initialLoad = waitForSpaEvent('spa:route-loaded');

        //  -----  arrancar la navegación inicial en la raíz del manifiesto  -----
        mountSpa({ routeManifest: TEST_MANIFEST, url: '/' });

        //  -----  observar el replaceState con el que init cierra la ruta  -----
        const initSettled = trackHistoryReplaceState(t);

        //  -----  esperar a que la vista A quede pintada  -----
        await initialLoad;

        //  -----  esperar a que init termine de confirmar la ruta  -----
        await initSettled;

        //  -----  retener la respuesta de la vista B hasta que la libere el test  -----
        const pendingViewB = fixtureServer.holdNextResponse('/view-b.html');

        /** - `html del dom vivo antes de disparar la navegación` */
        const domBeforeNavigation = globalThis.document.body.innerHTML;

        //  -----  esperar el evento de ruta cargada antes de disparar la navegación  -----
        const nextLoad = waitForSpaEvent('spa:route-loaded');

        //  -----  disparar la navegación a la vista B desde el enlace de la vista A  -----
        clickLink('#link-route-b');

        //  -----  esperar a que la fase 1 tenga la petición de la vista B en vuelo  -----
        await pendingViewB.requested;

        //  -----  el contenedor sigue mostrando la vista anterior mientras la fase 1 descarga  -----
        assert.match(mainHtml(), /id="view-a"/);

        //  -----  la fase 1 descargó sobre un documento inerte: el dom vivo quedó intacto  -----
        assert.equal(globalThis.document.body.innerHTML, domBeforeNavigation);

        //  -----  liberar la respuesta retenida  -----
        pendingViewB.release();

        //  -----  esperar a que la fase 2 vuelque la vista B  -----
        await nextLoad;

        //  -----  el contenedor ya muestra la vista B  -----
        assert.match(mainHtml(), /id="view-b"/);

        //  -----  el volcado reemplazó la vista anterior  -----
        assert.doesNotMatch(mainHtml(), /id="view-a"/);
    }
    finally {

        //  -----  desmontar el dom de la prueba  -----
        cleanupDom();
    }
});



test('A7 — una navegación en vuelo se descarta cuando llega otra más reciente', async (t) => {

    //  -----  montar el dom aislado de la prueba  -----
    await setupSpaDom();

    /** @type {ReturnType<typeof traceDiscardedNavigation>} - `traza del descarte por token` */
    const discardTrace = traceDiscardedNavigation(t, 'route-b-first');

    //  -----  ejecutar la prueba con el dom montado  -----
    try {

        //  -----  esperar el evento de ruta cargada antes de navegar  -----
        const initialLoad = waitForSpaEvent('spa:route-loaded');

        //  -----  arrancar la navegación inicial en la raíz del manifiesto  -----
        mountSpa({ routeManifest: TEST_MANIFEST, url: '/' });

        //  -----  observar el replaceState con el que init cierra la ruta  -----
        const initSettled = trackHistoryReplaceState(t);

        //  -----  esperar a que la vista A quede pintada  -----
        await initialLoad;

        //  -----  esperar a que init termine de confirmar la ruta  -----
        await initSettled;

        //  -----  retener la respuesta de la primera navegación  -----
        const pendingViewB = fixtureServer.holdNextResponse('/view-b.html');

        //  -----  disparar la primera navegación, hacia la vista B retenida  -----
        clickLink('#link-route-b');

        //  -----  esperar a que la primera navegación tenga su petición en vuelo  -----
        await pendingViewB.requested;

        //  -----  esperar el evento de ruta cargada de la segunda navegación  -----
        const secondLoad = waitForSpaEvent('spa:route-loaded');

        //  -----  disparar la segunda navegación con la primera todavía en vuelo  -----
        clickLink('#link-route-components');

        //  -----  gana la última: la ruta con components queda pintada  -----
        const second = await secondLoad;

        //  -----  la ruta pintada es la de la última navegación  -----
        assert.equal(second.detail.route.id, 'route-components');

        //  -----  el contenedor muestra la vista de la última navegación  -----
        assert.match(mainHtml(), /id="view-a"/);

        //  -----  liberar la respuesta de la navegación vieja  -----
        pendingViewB.release();

        //  -----  esperar a que el plugin avise del descarte por token  -----
        await discardTrace.discarded;

        //  -----  la navegación vieja nunca pintó la vista B  -----
        assert.doesNotMatch(mainHtml(), /id="view-b"/);

        /** @type {unknown[][]} - `avisos de descarte ya emitidos` */
        const discardWarnings = discardTrace.calls()

            //  -----  quedarse con los avisos de navegación obsoleta  -----
            .filter((args) => args.some((arg) => String(arg).includes('Navegación descartada')));

        //  -----  el descarte se avisó una sola vez  -----
        assert.equal(discardWarnings.length, 1);

        //  -----  el aviso nombra la ruta vieja, no la nueva  -----
        assert.match(discardWarnings[0].join(' '), /route-b-first/);

        //  -----  el aviso no nombra la ruta que ganó  -----
        assert.doesNotMatch(discardWarnings[0].join(' '), /route-components/);
    }
    finally {

        //  -----  devolver console.log a su estado normal  -----
        discardTrace.restore();

        //  -----  desmontar el dom de la prueba  -----
        cleanupDom();
    }
});



test('A8 — una vista que responde 404 se pinta como html de error y no rechaza', async (t) => {

    //  -----  montar el dom aislado de la prueba  -----
    await setupSpaDom();

    /** @type {string[]} - `fuentes de los errores de carga emitidos por el plugin` */
    const loadErrors = [];

    //  -----  anotar cualquier error de carga que emitiera el plugin  -----
    globalThis.document.addEventListener('spa:route-load-error', (event) => { loadErrors.push((/** @type {CustomEvent} */ (event)).detail.source); });

    //  -----  ejecutar la prueba con el dom montado  -----
    try {

        //  -----  esperar el evento de ruta cargada antes de navegar  -----
        const initialLoad = waitForSpaEvent('spa:route-loaded');

        //  -----  arrancar la navegación inicial en la raíz del manifiesto  -----
        mountSpa({ routeManifest: TEST_MANIFEST, url: '/' });

        //  -----  observar el replaceState con el que init cierra la ruta  -----
        const initSettled = trackHistoryReplaceState(t);

        //  -----  esperar a que la vista A quede pintada  -----
        await initialLoad;

        //  -----  esperar a que init termine de confirmar la ruta  -----
        await initSettled;

        //  -----  esperar el evento de ruta cargada de la vista ausente  -----
        const missingLoad = waitForSpaEvent('spa:route-loaded');

        //  -----  navegar a la ruta cuya vista responde 404  -----
        clickLink('#link-route-missing');

        //  -----  la carga se resuelve: el plugin no rechaza por el 404 de la vista  -----
        const { detail } = await missingLoad;

        //  -----  la ruta notificada es la de la vista ausente  -----
        assert.equal(detail.route.id, 'route-missing');

        //  -----  el contenedor pinta el html de error con el status y la url pedida  -----
        assert.equal(
            globalThis.document.querySelector('#main')?.textContent,
            `Error 404 al cargar: ${fixtureServer.baseUrl}/view-missing.html`
        );

        //  -----  el 404 de la vista no se notificó como error de carga  -----
        assert.deepEqual(loadErrors, []);
    }
    finally {

        //  -----  desmontar el dom de la prueba  -----
        cleanupDom();
    }
});



test('A9 — click empuja historial, init hace replaceState y popstate no empuja', async (t) => {

    //  -----  montar el dom aislado de la prueba  -----
    await setupSpaDom();

    /** @type {ReturnType<typeof tracePushState>} - `traza de los pushState de la navegación` */
    const pushTrace = tracePushState(t);

    //  -----  ejecutar la prueba con el dom montado  -----
    try {

        //  -----  esperar el evento de ruta cargada antes de navegar  -----
        const initialLoad = waitForSpaEvent('spa:route-loaded');

        //  -----  arrancar la navegación inicial bajo la base de la aplicación  -----
        mountSpa({ routeManifest: TEST_MANIFEST, url: TEST_BASE, base: TEST_BASE });

        //  -----  observar el replaceState con el que init cierra la ruta  -----
        const initSettled = trackHistoryReplaceState(t);

        //  -----  esperar a que la vista A quede pintada  -----
        await initialLoad;

        //  -----  esperar a que init termine de confirmar la ruta  -----
        await initSettled;

        //  -----  init no empuja historial  -----
        assert.equal(pushTrace.calls().length, 0);

        //  -----  init confirmó la ruta inicial con replaceState  -----
        assert.equal(globalThis.window.history.state.id, 'route-a');

        //  -----  init fijó el state con la ruta normalizada bajo la base  -----
        assert.equal(globalThis.window.history.state.path, `${TEST_BASE}/`);

        //  -----  init dejó la url de la ruta inicial  -----
        assert.equal(globalThis.window.location.pathname, `${TEST_BASE}/`);

        //  -----  esperar el evento de ruta cargada de la navegación por click  -----
        const clickLoad = waitForSpaEvent('spa:route-loaded');

        //  -----  navegar por click a la vista B  -----
        clickLink('#link-route-b');

        //  -----  esperar a que la vista B quede pintada  -----
        await clickLoad;

        //  -----  el click empuja una sola entrada de historial  -----
        assert.equal(pushTrace.calls().length, 1);

        /** @type {unknown[]} - `argumentos del pushState del click` */
        const pushArgs = pushTrace.calls()[0];

        //  -----  el state empujado es el de la ruta del enlace  -----
        assert.equal(/** @type {{ id: string }} */ (pushArgs[0]).id, 'route-b-first');

        //  -----  el pushState apunta a la url de la ruta bajo la base  -----
        assert.equal(pushArgs[2], `${TEST_BASE}/route-b`);

        //  -----  el navegador quedó en la url empujada  -----
        assert.equal(globalThis.window.location.pathname, `${TEST_BASE}/route-b`);

        //  -----  esperar el evento de ruta cargada del popstate  -----
        const popstateLoad = waitForSpaEvent('spa:route-loaded');

        //  -----  simular atrás/adelante con el state que dejó el plugin en init  -----
        globalThis.window.dispatchEvent(new globalThis.window.PopStateEvent('popstate', {
            state: { id: 'route-a', path: `${TEST_BASE}/`, routeFile: 'route-a', favicon: null },
        }));

        //  -----  esperar a que la ruta del historial quede pintada  -----
        const popped = await popstateLoad;

        //  -----  popstate no empuja historial  -----
        assert.equal(pushTrace.calls().length, 1);

        //  -----  la ruta pintada por popstate es la del state del historial  -----
        assert.equal(popped.detail.route.id, 'route-a');
    }
    finally {

        //  -----  devolver pushState a su estado normal  -----
        pushTrace.restore();

        //  -----  desmontar el dom de la prueba  -----
        cleanupDom();
    }
});



test('A10 — un components con url falsa oculta y vacía su contenedor', async (t) => {

    //  -----  montar el dom con los huecos de layout del plugin  -----
    await setupSpaDom(LAYOUT_HTML);

    //  -----  ejecutar la prueba con el dom montado  -----
    try {

        //  -----  esperar el evento de ruta cargada antes de navegar  -----
        const initialLoad = waitForSpaEvent('spa:route-loaded');

        //  -----  arrancar la navegación inicial en la raíz del manifiesto  -----
        mountSpa({ routeManifest: TEST_MANIFEST, url: '/' });

        //  -----  observar el replaceState con el que init cierra la ruta  -----
        const initSettled = trackHistoryReplaceState(t);

        //  -----  esperar a que la vista A quede pintada  -----
        await initialLoad;

        //  -----  esperar a que init termine de confirmar la ruta  -----
        await initSettled;

        /** @type {HTMLElement} - `contenedor del componente antes de navegar` */
        const footerBefore = /** @type {HTMLElement} */ (globalThis.document.querySelector('#layout-footer'));

        //  -----  el contenedor arranca visible  -----
        assert.equal(footerBefore.style.display, '');

        //  -----  el contenedor arranca con su contenido propio  -----
        assert.equal(footerBefore.children.length, 1);

        //  -----  esperar el evento de ruta cargada de la ruta con components  -----
        const componentsLoad = waitForSpaEvent('spa:route-loaded');

        //  -----  navegar a la ruta que trae la entrada sin url  -----
        clickLink('#link-route-components');

        //  -----  esperar a que la ruta con components quede pintada  -----
        const { detail } = await componentsLoad;

        //  -----  la ruta notificada es la de los components  -----
        assert.equal(detail.route.id, 'route-components');

        /** @type {HTMLElement} - `contenedor del componente después de navegar` */
        const footerAfter = /** @type {HTMLElement} */ (globalThis.document.querySelector('#layout-footer'));

        //  -----  la entrada sin url ocultó su contenedor  -----
        assert.equal(footerAfter.style.display, 'none');

        //  -----  la entrada sin url vació su contenedor  -----
        assert.equal(footerAfter.innerHTML, '');

        //  -----  el contenido previo del contenedor ya no está en el dom  -----
        assert.equal(globalThis.document.querySelector('#footer-previo'), null);

        /** @type {HTMLElement} - `hueco del componente con url real` */
        const slot = /** @type {HTMLElement} */ (globalThis.document.querySelector('#layout-slot'));

        //  -----  el componente con url real no se ocultó  -----
        assert.notEqual(slot.style.display, 'none');

        //  -----  el componente con url real inyectó el fragmento de layout  -----
        assert.match(slot.innerHTML, /id="layout-header"/);

        //  -----  la vista de la ruta también quedó pintada  -----
        assert.match(mainHtml(), /id="view-a"/);
    }
    finally {

        //  -----  desmontar el dom de la prueba  -----
        cleanupDom();
    }
});
