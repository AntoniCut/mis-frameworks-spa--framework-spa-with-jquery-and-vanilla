/*
    *  -----------------------------------------------------------------------  *
    *  -----  index.prod.js  --  /packages/dev-logger/src/index.prod.js  -----  *
    *  -----------------------------------------------------------------------  *
*/



//  -----  tipos del logger de desarrollo  -----
/// <reference path="../types/dev-logger.d.js" />



/**
 * ----------------------
 * -----  `noop()`  -----
 * ----------------------
 * - No hace nada.
 * @return {void}
 */
const noop = () => {};



/**
 * -------------------------------------
 * -----  `createLogger(options)`  -----
 * -------------------------------------
 * - Crea un logger de producción que solo deja pasar avisos y errores.
 * @param {Partial<DevLoggerOptions>} [options={}] - Opciones del logger.
 * @return {DevLogger} - `Logger congelado sin salida de desarrollo`.
 */
export const createLogger = (options = {}) => {

    /** - `opciones normalizadas del logger` */
    const {
        scope = '',
        console: consoleLike = globalThis.console,
    } = options ?? {};

    /** - `alcance normalizado a texto` */
    const normalizedScope = typeof scope === 'string' ? scope.trim() : '';

    /** - `prefijo plano del alcance` */
    const prefix = normalizedScope === '' ? '' : `[${normalizedScope}]`;



    /**
     * -------------------------------------
     * -----  `withScopePrefix(args)`  -----
     * -------------------------------------
     * - Agrega el prefijo plano del alcance a los argumentos.
     * @param {unknown[]} args - Argumentos crudos del consumidor.
     * @return {unknown[]} - `Argumentos con el alcance delante`.
     */
    const withScopePrefix = (args) => {

        //  -----  devolver los argumentos sin prefijo si no hay alcance  -----
        if (prefix === '')
            //  -----  conservar los argumentos originales  -----
            return args;

        //  -----  anteponer el prefijo plano  -----
        return [prefix, ...args];
    };



    /** @type {DevLogger} - `logger de producción congelado` */
    const logger = {

        /** - `no imprime el banner en producción` */
        banner: noop,

        /** - `no imprime separadores en producción` */
        section: noop,

        /** - `no imprime detalle de depuración en producción` */
        debug: noop,

        /** - `no imprime información general en producción` */
        info: noop,

        /** - `no imprime confirmaciones en producción` */
        success: noop,

        /** - `imprime avisos por console.warn` */
        warn: (...args) => {

            //  -----  no imprimir si la consola no expone warn  -----
            if (typeof consoleLike?.warn !== 'function')
                //  -----  salir sin tocar la consola  -----
                return;

            //  -----  imprimir el aviso con el prefijo del alcance  -----
            consoleLike.warn(...withScopePrefix(args));
        },

        /** - `imprime errores por console.error` */
        error: (...args) => {

            //  -----  no imprimir si la consola no expone error  -----
            if (typeof consoleLike?.error !== 'function')
                //  -----  salir sin tocar la consola  -----
                return;

            //  -----  imprimir el error con el prefijo del alcance  -----
            consoleLike.error(...withScopePrefix(args));
        },
    };

    //  -----  devolver el logger congelado  -----
    return Object.freeze(logger);
};
