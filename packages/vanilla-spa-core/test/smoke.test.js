/*
    *  ------------------------------------------------------------------------------  *
    *  -----  smoke.test.js  --  /packages/vanilla-spa-core/test/smoke.test.js  -----  *
    *  ------------------------------------------------------------------------------  *
*/



//  -----  aserciones de node  -----
import assert from 'node:assert/strict';

//  -----  runner de tests de node  -----
import test from 'node:test';

//  -----  dom de jsdom compartido por la suite  -----
import { cleanupDom, createDom } from './helpers/dom.js';

//  -----  servidor estático efímero de los fixtures  -----
import { createFixtureServer } from './helpers/http-server.js';



test('humo: el dom de jsdom expone window y document globales', () => {

    //  -----  construir el dom de prueba  -----
    createDom();

    //  -----  afirmar que el dom quedó montado  -----
    assert.equal(typeof globalThis.window, 'object');
    assert.equal(typeof globalThis.document, 'object');
    assert.equal(globalThis.document.body.tagName, 'BODY');
    assert.equal(globalThis.window.document, globalThis.document);

    //  -----  desmontar el dom de prueba  -----
    cleanupDom();

    //  -----  afirmar que los globals se retiraron  -----
    assert.equal(typeof globalThis.window, 'undefined');
});



test('humo: fetch de Node descarga una vista del servidor de fixtures con el dom activo', async (t) => {

    //  -----  levantar el servidor de fixtures en un puerto efímero  -----
    const server = await createFixtureServer();

    //  -----  cerrar el servidor al terminar el test  -----
    t.after(() => server.close());

    //  -----  montar el dom de jsdom para probar fetch bajo sus globals  -----
    createDom();

    //  -----  desmontar el dom al terminar el test  -----
    t.after(() => cleanupDom());

    //  -----  pedir la vista A al servidor de fixtures  -----
    const response = await fetch(`${server.baseUrl}/view-a.html`);

    //  -----  leer el cuerpo de la respuesta  -----
    const html = await response.text();

    //  -----  afirmar que la respuesta es la vista A  -----
    assert.equal(response.status, 200);
    assert.match(response.headers.get('content-type') ?? '', /text\/html/);
    assert.match(html, /<article id="view-a">/);
});



test('humo: un fetch abortado rechaza con AbortError y DOMException', async (t) => {

    //  -----  levantar el servidor de fixtures en un puerto efímero  -----
    const server = await createFixtureServer();

    //  -----  cerrar el servidor al terminar el test  -----
    t.after(() => server.close());

    //  -----  montar el dom de jsdom: no debe pisar DOMException ni AbortController  -----
    createDom();

    //  -----  desmontar el dom al terminar el test  -----
    t.after(() => cleanupDom());

    //  -----  retener la vista B para poder abortar la petición en vuelo  -----
    const hold = server.holdNextResponse('/view-b.html');

    //  -----  preparar el controlador de la petición  -----
    const controller = new AbortController();

    //  -----  lanzar la petición con la señal de aborto  -----
    const pending = fetch(`${server.baseUrl}/view-b.html`, { signal: controller.signal });

    //  -----  esperar a que el servidor reciba la petición  -----
    await hold.requested;

    //  -----  abortar la petición en vuelo  -----
    controller.abort();

    //  -----  afirmar que el rechazo es el AbortError de Node  -----
    await assert.rejects(pending, (error) => {

        /** @type {DOMException} - `error de aborto esperado` */
        const abortError = /** @type {DOMException} */ (error);

        //  -----  comprobar el tipo y el nombre del error de aborto  -----
        assert.ok(abortError instanceof DOMException);
        assert.equal(abortError.name, 'AbortError');

        //  -----  aceptar el error como el esperado  -----
        return true;
    });

    //  -----  liberar la respuesta retenida para que el servidor cierre limpio  -----
    hold.release();
});



test('humo: holdNextResponse retiene la respuesta hasta release()', async (t) => {

    //  -----  levantar el servidor de fixtures en un puerto efímero  -----
    const server = await createFixtureServer();

    //  -----  cerrar el servidor al terminar el test  -----
    t.after(() => server.close());

    //  -----  retener la vista A hasta que el test la libere  -----
    const hold = server.holdNextResponse('/view-a.html');

    /** - `true cuando la respuesta de la vista A ya quedó disponible` */
    let settled = false;

    //  -----  pedir la vista A, marcando cuándo resuelve  -----
    const pending = fetch(`${server.baseUrl}/view-a.html`).then((response) => {

        //  -----  marcar la respuesta como recibida  -----
        settled = true;

        //  -----  devolver la respuesta al test  -----
        return response;
    });

    //  -----  esperar a que la petición llegue al servidor  -----
    await hold.requested;

    //  -----  vaciar la cola de microtareas: la respuesta sigue retenida  -----
    await Promise.resolve();
    await Promise.resolve();

    //  -----  afirmar que la respuesta no se entregó antes de release()  -----
    assert.equal(settled, false);

    //  -----  liberar la respuesta retenida  -----
    hold.release();

    //  -----  esperar la respuesta ya liberada  -----
    const response = await pending;

    //  -----  afirmar que la respuesta llegó con la vista A  -----
    assert.equal(response.status, 200);
    assert.equal(settled, true);
});
