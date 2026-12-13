/*
    *  ---------------------------------------------------------------------------  *
    *  -----  smoke.test.js  --  /packages/jquery-spa-core/test/smoke.test.js  -----  *
    *  ---------------------------------------------------------------------------  *
*/



//  -----  aserciones de node  -----
import assert from 'node:assert/strict';

//  -----  runner de tests de node  -----
import test from 'node:test';

//  -----  dom de jsdom compartido por la suite  -----
import { cleanupDom, createDom } from './helpers/dom.js';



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
