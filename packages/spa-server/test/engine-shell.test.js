/*
    *  ------------------------------------------------------------------------------------  *
    *  -----  engine-shell.test.js  --  /packages/spa-server/test/engine-shell.test.js  -----  *
    *  ------------------------------------------------------------------------------------  *
*/


//  -----  aserciones de node  -----
import assert from 'node:assert/strict';

//  -----  runner de tests de node  -----
import test from 'node:test';

//  -----  validación y filtrado del shell por motor  -----
import { normalizeEngine, resolveConfiguredEngine, resolveEngineShell } from '../src/engine-shell.js';



/** - `shell de prueba con los bloques de los dos motores` */
const SHELL_WITH_BLOCKS = [
    '<html>',
    'SHELL-INICIO',
    '<!-- @engine:jquery:start -->',
    'JQUERY-SHELL',
    '<!-- @engine:jquery:end -->',
    '<!-- @engine:vanilla:start -->',
    'VANILLA-SHELL',
    '<!-- @engine:vanilla:end -->',
    'SHELL-FIN',
    '</html>',
].join('\n');



/**
 * -----------------------------------------
 * -----  `engineErrorMessage(value)`  -----
 * -----------------------------------------
 * - Compone el mensaje de error de un motor inválido.
 * @param {unknown} value - Valor crudo recibido como motor.
 * @return {string} - `Mensaje de error esperado`.
 */
const engineErrorMessage = (value) => `engine inválido: ${JSON.stringify(value)}. Usa "jquery" o "vanilla" en SPA_ENGINE o en spa.config.js.`;



/**
 * -------------------------------------------------------
 * -----  `assertThrowsMessage(callback, expected)`  -----
 * -------------------------------------------------------
 * - Afirma que la llamada lanza un error con el mensaje indicado.
 * @param {() => unknown} callback - Llamada que debe lanzar.
 * @param {string} expected - Mensaje exacto esperado.
 * @return {void}
 */
const assertThrowsMessage = (callback, expected) => {

    //  -----  comprobar el lanzamiento con el mensaje exacto  -----
    assert.throws(callback, { message: expected });
};



/**
 * ------------------------------------------------
 * -----  `resolveWithEnv(rawValue, config)`  -----
 * ------------------------------------------------
 * - Resuelve el motor con SPA_ENGINE puesta y restaura el entorno después.
 * @param {string | undefined} rawValue - Valor crudo de SPA_ENGINE, o `undefined` para ausente.
 * @param {unknown} config - Valor de spa.config.js → engine.
 * @return {string} - `Motor resuelto`.
 */
const resolveWithEnv = (rawValue, config) => {

    /** - `valor previo de SPA_ENGINE` */
    const previous = process.env.SPA_ENGINE;

    //  -----  borrar la variable si el caso la quiere ausente  -----
    if (rawValue === undefined) {

        //  -----  quitar SPA_ENGINE del entorno  -----
        delete process.env.SPA_ENGINE;
    }
    //  -----  si hay valor, escribirlo en el entorno  -----
    else {

        //  -----  fijar el valor crudo del caso  -----
        process.env.SPA_ENGINE = rawValue;
    }

    //  -----  resolver con el entorno del caso y restaurarlo siempre  -----
    try {

        //  -----  devolver el motor resuelto  -----
        return resolveConfiguredEngine(config);
    }
    //  -----  restaurar el entorno aunque la resolución falle  -----
    finally {

        //  -----  borrar la variable si antes no existía  -----
        if (previous === undefined) {

            //  -----  dejar el entorno como estaba  -----
            delete process.env.SPA_ENGINE;
        }
        //  -----  si antes existía, devolver su valor  -----
        else {

            //  -----  restaurar el valor previo  -----
            process.env.SPA_ENGINE = previous;
        }
    }
};



//  -----  A3: sin motor manda jquery  -----
test('normalizeEngine usa jquery cuando falta el motor', () => {

    //  -----  sin argumento devuelve jquery  -----
    assert.equal(normalizeEngine(), 'jquery');

    //  -----  con undefined devuelve jquery  -----
    assert.equal(normalizeEngine(undefined), 'jquery');

    //  -----  con null devuelve jquery  -----
    assert.equal(normalizeEngine(null), 'jquery');
});



//  -----  A3: los dos motores válidos pasan tal cual  -----
test('normalizeEngine acepta jquery y vanilla', () => {

    //  -----  jquery es un motor válido  -----
    assert.equal(normalizeEngine('jquery'), 'jquery');

    //  -----  vanilla es un motor válido  -----
    assert.equal(normalizeEngine('vanilla'), 'vanilla');
});



//  -----  A3: cualquier otro valor lanza el error de configuración  -----
test('normalizeEngine lanza con un motor inválido', () => {

    /** - `valores que no son motores válidos` */
    const invalidValues = ['', 'x', 7];

    //  -----  recorrer cada valor inválido  -----
    for (const value of invalidValues) {

        //  -----  el motor inválido lanza el mensaje exacto  -----
        assertThrowsMessage(() => normalizeEngine(value), engineErrorMessage(value));
    }
});



//  -----  A3: SPA_ENGINE con texto gana sobre la config  -----
test('resolveConfiguredEngine deja ganar SPA_ENGINE sobre la config', () => {

    //  -----  vanilla en el entorno gana a jquery en la config  -----
    assert.equal(resolveWithEnv('vanilla', 'jquery'), 'vanilla');

    //  -----  jquery en el entorno gana a vanilla en la config  -----
    assert.equal(resolveWithEnv('jquery', 'vanilla'), 'jquery');

    //  -----  los espacios del entorno se recortan  -----
    assert.equal(resolveWithEnv(' vanilla ', 'jquery'), 'vanilla');
});



//  -----  A3: entorno ausente o vacío cae a la config  -----
test('resolveConfiguredEngine cae a la config si SPA_ENGINE falta o está vacía', () => {

    //  -----  sin variable manda la config  -----
    assert.equal(resolveWithEnv(undefined, 'vanilla'), 'vanilla');

    //  -----  con la variable vacía manda la config  -----
    assert.equal(resolveWithEnv('', 'vanilla'), 'vanilla');

    //  -----  con la variable en blanco manda la config  -----
    assert.equal(resolveWithEnv('   ', 'vanilla'), 'vanilla');
});



//  -----  A3: sin entorno ni config manda jquery  -----
test('resolveConfiguredEngine usa jquery si no hay config ni entorno', () => {

    //  -----  sin variable y sin config devuelve jquery  -----
    assert.equal(resolveWithEnv(undefined, undefined), 'jquery');
});



//  -----  A3: el bloque del motor elegido queda sin marcadores  -----
test('resolveEngineShell conserva el bloque del motor elegido', () => {

    /** - `shell con solo el bloque de jquery` */
    const jqueryShell = resolveEngineShell(SHELL_WITH_BLOCKS, 'jquery');

    //  -----  queda el contenido de jquery y el resto del html  -----
    assert.ok(jqueryShell.includes('SHELL-INICIO'));
    assert.ok(jqueryShell.includes('JQUERY-SHELL'));
    assert.ok(jqueryShell.includes('SHELL-FIN'));

    //  -----  no queda el bloque de vanilla ni marcadores  -----
    assert.ok(!jqueryShell.includes('VANILLA-SHELL'));
    assert.ok(!jqueryShell.includes('@engine:'));

    /** - `shell con solo el bloque de vanilla` */
    const vanillaShell = resolveEngineShell(SHELL_WITH_BLOCKS, 'vanilla');

    //  -----  queda el contenido de vanilla y el resto del html  -----
    assert.ok(vanillaShell.includes('SHELL-INICIO'));
    assert.ok(vanillaShell.includes('VANILLA-SHELL'));
    assert.ok(vanillaShell.includes('SHELL-FIN'));

    //  -----  no queda el bloque de jquery ni marcadores  -----
    assert.ok(!vanillaShell.includes('JQUERY-SHELL'));
    assert.ok(!vanillaShell.includes('@engine:'));
});



//  -----  A3: un html sin bloques queda igual  -----
test('resolveEngineShell no falla si el html no tiene bloques', () => {

    /** - `html sin bloques de motor` */
    const plainHtml = '<html><body>hola</body></html>';

    //  -----  el html sin bloques se devuelve tal cual  -----
    assert.equal(resolveEngineShell(plainHtml, 'jquery'), plainHtml);
});



//  -----  A3: el bloque del otro motor se borra entero  -----
test('resolveEngineShell borra el bloque del otro motor si es el único', () => {

    /** - `shell con solo el bloque de vanilla` */
    const onlyVanillaShell = [
        '<html>',
        'SHELL-INICIO',
        '<!-- @engine:vanilla:start -->',
        'VANILLA-SHELL',
        '<!-- @engine:vanilla:end -->',
        'SHELL-FIN',
        '</html>',
    ].join('\n');

    /** - `shell resuelto para jquery` */
    const resolvedShell = resolveEngineShell(onlyVanillaShell, 'jquery');

    //  -----  el contenido del otro motor desaparece  -----
    assert.ok(!resolvedShell.includes('VANILLA-SHELL'));

    //  -----  tampoco quedan marcadores  -----
    assert.ok(!resolvedShell.includes('@engine:'));

    //  -----  el resto del html se conserva  -----
    assert.ok(resolvedShell.includes('SHELL-INICIO'));
    assert.ok(resolvedShell.includes('SHELL-FIN'));
    assert.ok(resolvedShell.includes('<html>'));
    assert.ok(resolvedShell.includes('</html>'));
});



//  -----  A3: un motor inválido lanza antes de tocar el html  -----
test('resolveEngineShell lanza con un motor inválido', () => {

    //  -----  el motor inválido lanza el mensaje exacto  -----
    assertThrowsMessage(() => resolveEngineShell(SHELL_WITH_BLOCKS, 'x'), engineErrorMessage('x'));
});
