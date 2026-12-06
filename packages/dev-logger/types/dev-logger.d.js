/*
    *  -----------------------------------------------------------------------------  *
    *  -----  dev-logger.d.js  --  /packages/dev-logger/types/dev-logger.d.js  -----  *
    *  -----------------------------------------------------------------------------  *
*/



/**
 * ------------------------------------
 * -----  `DevLoggerOutputLevel`  -----
 * ------------------------------------
 * @typedef {'debug'|'info'|'success'|'warn'|'error'} DevLoggerOutputLevel - Niveles que emiten salida.
 */



/**
 * ------------------------------
 * -----  `DevLoggerLevel`  -----
 * ------------------------------
 * @typedef {DevLoggerOutputLevel|'silent'} DevLoggerLevel - Niveles aceptados por `level`.
 */



/**
 * ------------------------------------
 * -----  `DevLoggerLevelConfig`  -----
 * ------------------------------------
 * @typedef {Object} DevLoggerLevelConfig - Severidad y color de un nivel.
 * @property {number} severity - Orden de severidad para el filtro.
 * @property {string|null} color - Color CSS del nivel en navegador.
 */



/**
 * --------------------------------
 * -----  `DevLoggerConsole`  -----
 * --------------------------------
 * @typedef {Object} DevLoggerConsole - Consola mínima que el logger necesita.
 * @property {(...data: unknown[]) => void} log - Salida base obligatoria.
 * @property {(...data: unknown[]) => void} [debug] - Salida de depuración opcional.
 * @property {(...data: unknown[]) => void} [warn] - Salida de aviso opcional.
 * @property {(...data: unknown[]) => void} [error] - Salida de error opcional.
 */



/**
 * --------------------------------------
 * -----  `DevLoggerRenderContext`  -----
 * --------------------------------------
 * @typedef {Object} DevLoggerRenderContext - Contexto compartido por los renderizadores.
 * @property {string} scope - Alcance visible en cada salida.
 * @property {string} version - Versión del paquete que loguea.
 * @property {boolean} color - Si la salida usa `%c`.
 * @property {DevLoggerConsole} console - Consola de salida.
 */



/**
 * --------------------------------
 * -----  `DevLoggerOptions`  -----
 * --------------------------------
 * @typedef {Object} DevLoggerOptions - Opciones de `createLogger`.
 * @property {string} scope - Alcance obligatorio y no vacío.
 * @property {string} [version] - Versión mostrada en el banner.
 * @property {DevLoggerLevel} [level='debug'] - Severidad mínima que se imprime.
 * @property {boolean|'auto'} [color='auto'] - Modo de color de la salida.
 * @property {DevLoggerConsole} [console] - Consola de salida; por defecto `globalThis.console`.
 */



/**
 * -------------------------
 * -----  `DevLogger`  -----
 * -------------------------
 * @typedef {Object} DevLogger - Logger congelado que devuelve `createLogger`.
 * @property {(message?: string) => void} banner - Imprime el banner de arranque.
 * @property {(title?: string) => void} section - Imprime un separador de sección.
 * @property {(...args: unknown[]) => void} debug - Imprime detalle de depuración.
 * @property {(...args: unknown[]) => void} info - Imprime información general.
 * @property {(...args: unknown[]) => void} success - Imprime una confirmación.
 * @property {(...args: unknown[]) => void} warn - Imprime un aviso.
 * @property {(...args: unknown[]) => void} error - Imprime un error.
 */
