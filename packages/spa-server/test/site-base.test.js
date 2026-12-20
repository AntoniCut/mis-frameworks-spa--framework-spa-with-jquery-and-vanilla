/*
    *  ------------------------------------------------------------------------------  *
    *  -----  site-base.test.js  --  /packages/spa-server/test/site-base.test.js  -----  *
    *  ------------------------------------------------------------------------------  *
*/


//  -----  aserciones de node  -----
import assert from 'node:assert/strict';

//  -----  runner de tests de node  -----
import test from 'node:test';



/** - `mensaje de error cuando falta la variable SITE_BASE` */
const MISSING_MESSAGE = 'Falta la variable de entorno SITE_BASE. Defínela en .env (ver .env.example). Para la raíz del dominio use SITE_BASE= vacío.';

/** - `contador para importar una instancia nueva del módulo en cada caso` */
let caseCounter = 0;



/**
 * -------------------------------------
 * -----  `invalidMessage(value)`  -----
 * -------------------------------------
 * - Compone el mensaje de error de una SITE_BASE inválida.
 * @param {string} value - Valor crudo recibido en la variable.
 * @return {string} - `Mensaje de error esperado`.
 */
const invalidMessage = (value) => {

    //  -----  componer el mensaje con el valor crudo entre comillas  -----
    return `SITE_BASE no es válida: "${value}". Debe ser vacía (raíz), o empezar por "/" sin "/" final y sin "//".`;
};



/**
 * ---------------------------------------------
 * -----  `importFreshSiteBase(caseName)`  -----
 * ---------------------------------------------
 * - Importa site-base.js con una query distinta para obtener una instancia nueva.
 * @param {string} caseName - Nombre del caso, usado en la query.
 * @return {Promise<{ base: string }>} - `Módulo evaluado para este caso`.
 */
const importFreshSiteBase = async (caseName) => {

    //  -----  sumar el contador para que la url cambie en cada importación  -----
    caseCounter += 1;

    //  -----  importar una instancia nueva del módulo  -----
    return import(`../src/site-base.js?caso=${caseName}-${caseCounter}`);
};



/**
 * --------------------------------------------
 * -----  `restoreSiteBaseEnv(previous)`  -----
 * --------------------------------------------
 * - Deja `SITE_BASE` como estaba antes del caso.
 * @param {string | undefined} previous - Valor previo de la variable.
 * @return {void}
 */
const restoreSiteBaseEnv = (previous) => {

    //  -----  borrar la variable si antes no existía  -----
    if (previous === undefined) {

        //  -----  dejar el entorno como estaba  -----
        delete process.env.SITE_BASE;
    }
    //  -----  si antes existía, devolver su valor  -----
    else {

        //  -----  restaurar el valor previo  -----
        process.env.SITE_BASE = previous;
    }
};



/**
 * ----------------------------------------------------
 * -----  `loadWithSiteBase(caseName, rawValue)`  -----
 * ----------------------------------------------------
 * - Importa una instancia nueva con SITE_BASE puesta y restaura el entorno después.
 * @param {string} caseName - Nombre del caso.
 * @param {string | undefined} rawValue - Valor crudo de la variable, o `undefined` para ausente.
 * @return {Promise<{ base: string }>} - `Módulo evaluado para este caso`.
 */
const loadWithSiteBase = async (caseName, rawValue) => {

    /** - `valor previo de SITE_BASE` */
    const previous = process.env.SITE_BASE;

    //  -----  borrar la variable si el caso la quiere ausente  -----
    if (rawValue === undefined) {

        //  -----  quitar SITE_BASE del entorno  -----
        delete process.env.SITE_BASE;
    }
    //  -----  si hay valor, escribirlo en el entorno  -----
    else {

        //  -----  fijar el valor crudo del caso  -----
        process.env.SITE_BASE = rawValue;
    }

    //  -----  importar con el entorno del caso y restaurarlo siempre  -----
    try {

        //  -----  devolver la instancia nueva del módulo  -----
        return await importFreshSiteBase(caseName);
    }
    //  -----  restaurar el entorno aunque el import falle  -----
    finally {

        //  -----  dejar la variable como estaba  -----
        restoreSiteBaseEnv(previous);
    }
};



/**
 * -------------------------------------------
 * -----  `setFakeDocument(t, baseURI)`  -----
 * -------------------------------------------
 * - Instala un document simulado con la base indicada y lo borra al terminar el test.
 * @param {import('node:test').TestContext} t - Contexto del test.
 * @param {string} baseURI - Valor de document.baseURI.
 * @return {void}
 */
const setFakeDocument = (t, baseURI) => {

    //  -----  simular el document del navegador sin jsdom  -----
    Reflect.set(globalThis, 'document', { baseURI });

    //  -----  borrar el document simulado al terminar el test  -----
    t.after(() => {

        //  -----  quitar el global simulado  -----
        Reflect.deleteProperty(globalThis, 'document');
    });
};



//  -----  A1: SITE_BASE válida con subcarpeta  -----
test('SITE_BASE válida da el valor tal cual', async () => {

    /** - `módulo evaluado con una base con subcarpeta` */
    const siteBase = await loadWithSiteBase('valida', '/framework-spa-with-jquery-and-vanilla');

    //  -----  la base es el valor de la variable  -----
    assert.equal(siteBase.base, '/framework-spa-with-jquery-and-vanilla');
});



//  -----  A1: SITE_BASE vacía es la raíz del dominio  -----
test('SITE_BASE vacía da la raíz del dominio', async () => {

    /** - `módulo evaluado con la variable vacía` */
    const siteBase = await loadWithSiteBase('raiz-vacia', '');

    //  -----  la base es vacía  -----
    assert.equal(siteBase.base, '');
});



//  -----  A1: SITE_BASE con solo una barra es la raíz del dominio  -----
test("SITE_BASE con solo '/' da la raíz del dominio", async () => {

    /** - `módulo evaluado con la barra sola` */
    const siteBase = await loadWithSiteBase('raiz-barra', '/');

    //  -----  la base es vacía  -----
    assert.equal(siteBase.base, '');
});



//  -----  A1: los espacios alrededor se recortan  -----
test('SITE_BASE recorta los espacios alrededor', async () => {

    /** - `módulo evaluado con espacios laterales` */
    const siteBase = await loadWithSiteBase('espacios', '  /mi-sitio  ');

    //  -----  la base queda recortada  -----
    assert.equal(siteBase.base, '/mi-sitio');
});



//  -----  A1: sin SITE_BASE el módulo lanza el error exacto  -----
test('sin SITE_BASE lanza el error exacto', async () => {

    //  -----  importar sin la variable da el error de falta  -----
    await assert.rejects(loadWithSiteBase('ausente', undefined), { message: MISSING_MESSAGE });
});



//  -----  A1: SITE_BASE inválida lanza el error con el valor crudo  -----
test('SITE_BASE inválida lanza el error con el valor crudo', async () => {

    /** - `valores crudos que no cumplen el patrón de base` */
    const invalidValues = ['framework', '/a/', '/a//b', '/a b'];

    //  -----  recorrer cada valor inválido  -----
    for (const value of invalidValues) {

        //  -----  importar el valor inválido debe rechazar  -----
        await assert.rejects(loadWithSiteBase('invalida', value), { message: invalidMessage(value) });
    }
});



//  -----  A2: en navegador la base sale de document.baseURI  -----
test('en navegador la base sale de document.baseURI sin barra final', async (t) => {

    //  -----  simular un document con base en subcarpeta  -----
    setFakeDocument(t, 'http://localhost/framework-spa-with-jquery-and-vanilla/');

    /** - `módulo evaluado con el document en subcarpeta` */
    const subfolder = await loadWithSiteBase('navegador-subcarpeta', undefined);

    //  -----  la base sale del pathname sin la barra final  -----
    assert.equal(subfolder.base, '/framework-spa-with-jquery-and-vanilla');

    //  -----  simular un document en la raíz del dominio  -----
    Reflect.set(globalThis, 'document', { baseURI: 'http://localhost/' });

    /** - `módulo evaluado con el document en la raíz` */
    const root = await loadWithSiteBase('navegador-raiz', undefined);

    //  -----  en la raíz la base es vacía  -----
    assert.equal(root.base, '');
});



//  -----  A2: en navegador no se lee SITE_BASE  -----
test('en navegador no se lee SITE_BASE', async (t) => {

    //  -----  simular el document del navegador  -----
    setFakeDocument(t, 'http://localhost/mi-sitio/');

    /** - `módulo evaluado con un SITE_BASE inválido en el entorno` */
    const siteBase = await loadWithSiteBase('navegador-ignora-entorno', 'no-usar');

    //  -----  la base sale del document y no del entorno  -----
    assert.equal(siteBase.base, '/mi-sitio');
});
