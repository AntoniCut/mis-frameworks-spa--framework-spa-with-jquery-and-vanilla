/*
    *  --------------------------------------------------------------------------------------------  *
    *  -----  dev-logger-prod.test.js  --  /packages/dev-logger/test/dev-logger-prod.test.js  -----  *
    *  --------------------------------------------------------------------------------------------  *
*/



//  -----  aserciones de node  -----
import assert from 'node:assert/strict';

//  -----  lectura del fuente para comprobar que no importa el logger de desarrollo  -----
import { readFileSync } from 'node:fs';

//  -----  runner de tests de node  -----
import test from 'node:test';

//  -----  tipos del logger de desarrollo  -----
/// <reference path="../types/dev-logger.d.js" />

//  -----  logger de producción  -----
import { createLogger } from '../src/index.prod.js';



/**
 * --------------------------------
 * -----  `FakeCall`  -----
 * --------------------------------
 * @typedef {Object} FakeCall - Llamada capturada de la consola falsa.
 * @property {string} method - Método invocado.
 * @property {unknown[]} args - Argumentos recibidos.
 */



/**
 * ----------------------------------
 * -----  `FakeConsoleResult`  -----
 * ----------------------------------
 * @typedef {Object} FakeConsoleResult - Resultado de la consola falsa.
 * @property {FakeCall[]} calls - Llamadas capturadas en orden.
 * @property {DevLoggerConsole} console - Consola inyectable en el logger.
 */



/**
 * -----------------------------------
 * -----  `createFakeConsole()`  -----
 * -----------------------------------
 * - Crea una consola falsa que registra cada llamada.
 * @return {FakeConsoleResult} - `Llamadas capturadas y consola inyectable`.
 */
const createFakeConsole = () => {

    /** @type {FakeCall[]} - `llamadas capturadas` */
    const calls = [];



    /**
     * -------------------------------------
     * -----  `record(method, args)`  -----
     * -------------------------------------
     * - Registra una llamada de consola.
     * @param {string} method - Método invocado.
     * @param {unknown[]} args - Argumentos recibidos.
     * @return {void}
     */
    const record = (method, args) => {

        //  -----  guardar el método y los argumentos  -----
        calls.push({ method, args });
    };



    /** @type {DevLoggerConsole} - `consola falsa del logger` */
    const fakeConsole = {

        /** - `registra una llamada a log` */
        log: (...args) => record('log', args),

        /** - `registra una llamada a debug` */
        debug: (...args) => record('debug', args),

        /** - `registra una llamada a warn` */
        warn: (...args) => record('warn', args),

        /** - `registra una llamada a error` */
        error: (...args) => record('error', args),
    };

    //  -----  devolver llamadas y consola  -----
    return { calls, console: fakeConsole };
};



test('el logger de producción está congelado y no imprime métodos de desarrollo', () => {

    /** - `consola falsa del test` */
    const { calls, console: fakeConsole } = createFakeConsole();

    /** - `logger de producción` */
    const logger = createLogger({ scope: 'demo', console: fakeConsole });

    //  -----  comprobar que el logger está congelado  -----
    assert.equal(Object.isFrozen(logger), true);

    //  -----  emitir los métodos que no deben imprimir  -----
    logger.banner();
    logger.section('Routing');
    logger.debug('d');
    logger.info('i');
    logger.success('s');

    //  -----  comprobar que la consola no recibió ninguna llamada  -----
    assert.equal(calls.length, 0);
});



test('warn y error usan console.warn y console.error con prefijo', () => {

    /** - `consola falsa del test` */
    const { calls, console: fakeConsole } = createFakeConsole();

    /** - `logger de producción` */
    const logger = createLogger({ scope: 'demo', console: fakeConsole });

    /** - `objeto de prueba` */
    const payload = { path: '/demo' };

    /** - `error de prueba` */
    const failure = new Error('fallo');

    //  -----  emitir un aviso y un error  -----
    logger.warn('aviso', payload);
    logger.error('error', failure);

    //  -----  comprobar los métodos usados  -----
    assert.deepEqual(calls.map((call) => call.method), ['warn', 'error']);

    //  -----  comprobar el prefijo y los argumentos del aviso  -----
    assert.deepEqual(calls[0].args, ['[demo]', 'aviso', payload]);

    //  -----  comprobar el prefijo y los argumentos del error  -----
    assert.equal(calls[1].args[0], '[demo]');
    assert.equal(calls[1].args[1], 'error');
    assert.equal(calls[1].args[2], failure);
});



test('sin scope no agrega prefijo', () => {

    /** - `consola falsa del test` */
    const { calls, console: fakeConsole } = createFakeConsole();

    /** - `logger sin scope` */
    const logger = createLogger({ console: fakeConsole });

    //  -----  emitir un aviso y un error sin alcance  -----
    logger.warn('aviso');
    logger.error('error');

    //  -----  comprobar que los argumentos llegan crudos  -----
    assert.deepEqual(calls[0].args, ['aviso']);
    assert.deepEqual(calls[1].args, ['error']);
});



test('level silent no silencia warn ni error', () => {

    /** - `consola falsa del test` */
    const { calls, console: fakeConsole } = createFakeConsole();

    /** - `logger con nivel silencioso` */
    const logger = createLogger({ scope: 'demo', level: 'silent', console: fakeConsole });

    //  -----  emitir un aviso y un error  -----
    logger.warn('aviso');
    logger.error('error');

    //  -----  comprobar que los dos pasan  -----
    assert.deepEqual(calls.map((call) => call.method), ['warn', 'error']);
});



test('una consola sin warn ni error no imprime ni cae en log', () => {

    /** @type {FakeCall[]} - `llamadas de la consola mínima` */
    const calls = [];

    /** @type {DevLoggerConsole} - `consola mínima que solo expone log` */
    const minimalConsole = {

        /** - `registra cualquier salida en log` */
        log: (...args) => calls.push({ method: 'log', args }),
    };

    /** - `logger con consola mínima` */
    const logger = createLogger({ scope: 'demo', console: minimalConsole });

    //  -----  emitir las salidas que no tienen método propio  -----
    logger.warn('aviso');
    logger.error('error');

    //  -----  comprobar que no se usó log como respaldo  -----
    assert.equal(calls.length, 0);
});



test('scope no texto no rompe ni agrega prefijo', () => {

    /** - `consola falsa del test` */
    const { calls, console: fakeConsole } = createFakeConsole();

    /** - `logger con scope inválido en runtime` */
    const logger = createLogger({ scope: /** @type {any} */ (5), console: fakeConsole });

    //  -----  emitir un aviso con un scope que no es texto  -----
    logger.warn('aviso');

    //  -----  comprobar que los argumentos llegan sin prefijo  -----
    assert.deepEqual(calls[0].args, ['aviso']);
});



test('index.prod.js no importa el logger de desarrollo', () => {

    /** - `fuente del entrypoint de producción` */
    const source = readFileSync(new URL('../src/index.prod.js', import.meta.url), 'utf8');

    //  -----  comprobar que no hay imports  -----
    assert.doesNotMatch(source, /^\s*import\s/m);

    //  -----  comprobar que no usa estilos de navegador  -----
    assert.doesNotMatch(source, /%c/);

    //  -----  comprobar que no usa los niveles del logger  -----
    assert.doesNotMatch(source, /LEVELS/);

    //  -----  comprobar que no usa los renderizadores del logger  -----
    assert.doesNotMatch(source, /renderBanner|renderSection|renderLog/);
});
