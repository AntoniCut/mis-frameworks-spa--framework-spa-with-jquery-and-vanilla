/*
    *  ----------------------------------------------------------------------------------  *
    *  -----  dev-logger.test.js  --  /packages/dev-logger/test/dev-logger.test.js  -----  *
    *  ----------------------------------------------------------------------------------  *
*/



//  -----  aserciones de node  -----
import assert from 'node:assert/strict';

//  -----  runner de tests de node  -----
import test from 'node:test';

//  -----  tipos del logger de desarrollo  -----
/// <reference path="../types/dev-logger.d.js" />

//  -----  logger de desarrollo  -----
import { createLogger } from '../src/index.js';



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



/**
 * --------------------------------
 * -----  `methods(calls)`  -----
 * --------------------------------
 * - Extrae el método de consola de cada llamada.
 * @param {FakeCall[]} calls - Llamadas capturadas.
 * @return {string[]} - `Métodos en orden`.
 */
const methods = (calls) => calls.map((call) => call.method);



test('createLogger valida scope, version, color, level y console', () => {

    //  -----  rechazar un scope vacío  -----
    assert.throws(() => createLogger({ scope: '   ' }), TypeError);

    //  -----  rechazar una versión que no es texto  -----
    assert.throws(() => createLogger({ scope: 'demo', version: /** @type {any} */ (5) }), TypeError);

    //  -----  rechazar un modo de color desconocido  -----
    assert.throws(() => createLogger({ scope: 'demo', color: /** @type {any} */ ('blue') }), TypeError);

    //  -----  rechazar un nivel desconocido  -----
    assert.throws(() => createLogger({ scope: 'demo', level: /** @type {any} */ ('verbose') }), TypeError);

    //  -----  rechazar una consola sin log  -----
    assert.throws(() => createLogger({ scope: 'demo', console: /** @type {any} */ ({}) }), TypeError);
});



test('createLogger devuelve un logger congelado sin tocar la consola global', () => {

    /** - `consola global antes de crear el logger` */
    const originalConsole = globalThis.console;

    /** - `consola falsa del test` */
    const { console: fakeConsole } = createFakeConsole();

    /** - `logger de prueba` */
    const logger = createLogger({ scope: 'demo', console: fakeConsole });

    //  -----  comprobar que el logger está congelado  -----
    assert.equal(Object.isFrozen(logger), true);

    //  -----  comprobar que no se reemplaza la consola global  -----
    assert.equal(globalThis.console, originalConsole);
});



test('cada nivel usa su método de consola en modo plano', () => {

    /** - `consola falsa del test` */
    const { calls, console: fakeConsole } = createFakeConsole();

    /** - `logger en modo plano` */
    const logger = createLogger({ scope: 'demo', color: false, console: fakeConsole });

    //  -----  emitir una salida de cada nivel  -----
    logger.debug('d');
    logger.info('i');
    logger.success('s');
    logger.warn('w');
    logger.error('e');

    //  -----  comprobar el método de cada nivel  -----
    assert.deepEqual(methods(calls), ['debug', 'log', 'log', 'warn', 'error']);

    //  -----  comprobar el prefijo del alcance  -----
    assert.deepEqual(calls[0].args, ['[demo]', 'd']);
});



test('color auto usa texto plano cuando no hay navegador', () => {

    /** - `consola falsa del test` */
    const { calls, console: fakeConsole } = createFakeConsole();

    /** - `logger con detección automática` */
    const logger = createLogger({ scope: 'demo', console: fakeConsole });

    //  -----  emitir una salida informativa  -----
    logger.info('hola');

    //  -----  comprobar que no se emite %c en Node  -----
    assert.deepEqual(calls[0].args, ['[demo]', 'hola']);
});



test('color true emite los estilos %c de cada nivel', () => {

    /** - `consola falsa del test` */
    const { calls, console: fakeConsole } = createFakeConsole();

    /** - `logger en modo color` */
    const logger = createLogger({ scope: 'demo', color: true, console: fakeConsole });

    //  -----  emitir una salida de cada nivel  -----
    logger.info('i');
    logger.success('s');
    logger.warn('w');
    logger.error('e');
    logger.debug('d');

    //  -----  comprobar el prefijo y el mensaje  -----
    assert.equal(calls[0].args[0], '%c[demo]%c i');

    //  -----  comprobar el estilo del alcance  -----
    assert.equal(calls[0].args[1], 'color:#7f8c8d; font-weight:bold;');

    //  -----  comprobar el color de cada nivel  -----
    assert.deepEqual(
        calls.map((call) => call.args[2]),
        ['color:#3498db;', 'color:#2ecc71;', 'color:#f1c40f;', 'color:#e74c3c;', 'color:#9b59b6;'],
    );
});



test('un objeto como primer argumento se pasa crudo con %c', () => {

    /** - `consola falsa del test` */
    const { calls, console: fakeConsole } = createFakeConsole();

    /** - `logger en modo color` */
    const logger = createLogger({ scope: 'demo', color: true, console: fakeConsole });

    /** - `objeto de prueba` */
    const payload = { path: '/demo' };

    //  -----  emitir el objeto sin mensaje de texto  -----
    logger.info(payload);

    //  -----  comprobar que no se agrega texto al prefijo  -----
    assert.equal(calls[0].args[0], '%c[demo]%c');

    //  -----  comprobar que el objeto llega por referencia  -----
    assert.equal(calls[0].args[3], payload);
});



test('level filtra por severidad sin alterar el método', () => {

    /** - `consola falsa del test` */
    const { calls, console: fakeConsole } = createFakeConsole();

    /** - `logger con umbral de aviso` */
    const logger = createLogger({ scope: 'demo', level: 'warn', color: false, console: fakeConsole });

    //  -----  emitir una salida de cada nivel  -----
    logger.debug('d');
    logger.info('i');
    logger.success('s');
    logger.warn('w');
    logger.error('e');

    //  -----  comprobar que solo pasan aviso y error  -----
    assert.deepEqual(methods(calls), ['warn', 'error']);

    //  -----  comprobar el contenido del aviso  -----
    assert.deepEqual(calls[0].args, ['[demo]', 'w']);
});



test('level silent apaga también banner y section', () => {

    /** - `consola falsa del test` */
    const { calls, console: fakeConsole } = createFakeConsole();

    /** - `logger silenciado` */
    const logger = createLogger({ scope: 'demo', level: 'silent', console: fakeConsole });

    //  -----  emitir todas las salidas posibles  -----
    logger.banner();
    logger.section('Routing');
    logger.debug('d');
    logger.info('i');
    logger.success('s');
    logger.warn('w');
    logger.error('e');

    //  -----  comprobar que la consola queda intacta  -----
    assert.equal(calls.length, 0);
});



test('banner incluye scope, versión y mensaje', () => {

    /** - `consola falsa del test` */
    const { calls, console: fakeConsole } = createFakeConsole();

    /** - `logger con versión` */
    const logger = createLogger({ scope: 'demo', version: '0.1.0', color: false, console: fakeConsole });

    //  -----  emitir el banner con un mensaje  -----
    logger.banner('arranque');

    /** - `texto plano del banner` */
    const text = String(calls[0].args[0]);

    //  -----  comprobar las partes del banner  -----
    assert.equal(text.includes('-----  demo  -  versión 0.1.0  -  arranque  -----'), true);
});



test('banner con color usa la franja %c', () => {

    /** - `consola falsa del test` */
    const { calls, console: fakeConsole } = createFakeConsole();

    /** - `logger en modo color` */
    const logger = createLogger({ scope: 'demo', version: '0.1.0', color: true, console: fakeConsole });

    //  -----  emitir el banner sin mensaje  -----
    logger.banner();

    //  -----  comprobar la franja destacada  -----
    assert.equal(String(calls[0].args[0]).startsWith('%c-----  demo  -  versión 0.1.0  -----'), true);

    //  -----  comprobar el estilo de la franja  -----
    assert.equal(calls[0].args[1], 'background:#3498db; color:gold; padding:20px; font-size:20px; font-weight:bold;');
});



test('banner y section se imprimen aunque level sea error', () => {

    /** - `consola falsa del test` */
    const { calls, console: fakeConsole } = createFakeConsole();

    /** - `logger con umbral de error` */
    const logger = createLogger({ scope: 'demo', level: 'error', color: false, console: fakeConsole });

    //  -----  emitir banner, sección e información  -----
    logger.banner();
    logger.section('Routing');
    logger.info('oculto');

    //  -----  comprobar que solo pasan banner y sección  -----
    assert.deepEqual(methods(calls), ['log', 'log']);

    /** - `texto plano de la sección` */
    const sectionText = String(calls[1].args[0]);

    //  -----  comprobar el alcance y el título de la sección  -----
    assert.equal(sectionText.includes('[demo]  -----  Routing  -----'), true);
});



test('una consola sin debug, warn ni error cae en log', () => {

    /** @type {FakeCall[]} - `llamadas de la consola mínima` */
    const calls = [];

    /** @type {DevLoggerConsole} - `consola mínima que solo expone log` */
    const minimalConsole = {

        /** - `registra cualquier salida en log` */
        log: (...args) => calls.push({ method: 'log', args }),
    };

    /** - `logger con consola mínima` */
    const logger = createLogger({ scope: 'demo', color: false, console: minimalConsole });

    //  -----  emitir las salidas sin método propio  -----
    logger.debug('d');
    logger.warn('w');
    logger.error('e');

    //  -----  comprobar que todas caen en log  -----
    assert.deepEqual(methods(calls), ['log', 'log', 'log']);
});



test('los objetos llegan crudos, sin serializar', () => {

    /** - `consola falsa del test` */
    const { calls, console: fakeConsole } = createFakeConsole();

    /** - `logger en modo plano` */
    const logger = createLogger({ scope: 'demo', color: false, console: fakeConsole });

    /** - `objeto de prueba` */
    const payload = { path: '/demo' };

    //  -----  emitir el objeto después del mensaje  -----
    logger.info('ruta', payload);

    //  -----  comprobar que el objeto conserva la referencia  -----
    assert.equal(calls[0].args[2], payload);
});
