/*
    *  ---------------------------------------------------------------  *
    *  -----  levels.js  --  /packages/dev-logger/src/levels.js  -----  *
    *  ---------------------------------------------------------------  *
*/




//  -----  tipos del logger de desarrollo  -----
/// <reference path="../types/dev-logger.d.js" />



/**
 * -------------------------
 * -----  `LEVELS {}`  -----
 * -------------------------
 * - Niveles disponibles con su severidad y su color.
 * @type {Record<DevLoggerLevel, DevLoggerLevelConfig>}
 */
export const LEVELS = Object.freeze({
    /** - `detalle interno de depuración` */
    debug: Object.freeze({ severity: 10, color: '#9b59b6' }),

    /** - `información general` */
    info: Object.freeze({ severity: 20, color: '#3498db' }),

    /** - `confirmación de una operación` */
    success: Object.freeze({ severity: 20, color: '#2ecc71' }),

    /** - `aviso que no interrumpe` */
    warn: Object.freeze({ severity: 30, color: '#f1c40f' }),

    /** - `fallo que debe verse` */
    error: Object.freeze({ severity: 40, color: '#e74c3c' }),

    /** - `todo apagado` */
    silent: Object.freeze({ severity: Infinity, color: null }),
});



/**
 * ----------------------------------
 * -----  `CONSOLE_METHODS {}`  -----
 * ----------------------------------
 * - Método de consola asociado a cada nivel de salida.
 * @type {Record<DevLoggerOutputLevel, 'log'|'debug'|'warn'|'error'>}
 */
export const CONSOLE_METHODS = Object.freeze({
    /** - `detalle por console.debug` */
    debug: 'debug',

    /** - `información por console.log` */
    info: 'log',

    /** - `confirmación por console.log` */
    success: 'log',

    /** - `aviso por console.warn` */
    warn: 'warn',

    /** - `fallo por console.error` */
    error: 'error',
});



/**
 * -----------------------------------
 * -----  `resolveLevel(level)`  -----
 * -----------------------------------
 * - Valida un nivel y devuelve su configuración.
 * @param {DevLoggerLevel} level - Nivel solicitado.
 * @return {DevLoggerLevelConfig} - Severidad y color del nivel.
 */
export const resolveLevel = (level) => {

    //  -----  comprobar que el nivel existe  -----
    if (!Object.hasOwn(LEVELS, level))
        //  -----  fallar con un mensaje claro  -----
        throw new TypeError(`[dev-logger] nivel desconocido: ${level}`);

    //  -----  devolver la configuración del nivel  -----
    return LEVELS[level];
};
