/*
    *  -------------------------------------------------------------  *
    *  -----  index.js  --  /packages/dev-logger/src/index.js  -----  *
    *  -------------------------------------------------------------  *
*/



//  -----  tipos del logger de desarrollo  -----
/// <reference path="../types/dev-logger.d.js" />

//  -----  niveles disponibles  -----
import { LEVELS, resolveLevel } from './levels.js';

//  -----  renderizadores de consola  -----
import { renderBanner, renderLog, renderSection, shouldUseColor } from './renderers.js';



/** @type {DevLoggerLevel} - `nivel por defecto del logger` */
const DEFAULT_LEVEL = 'debug';

/** @type {boolean|'auto'} - `modo de color por defecto` */
const DEFAULT_COLOR = 'auto';



/**
 * -------------------------------------
 * -----  `createLogger(options)`  -----
 * -------------------------------------
 * - Crea un logger de desarrollo con alcance, nivel y color propios.
 * @param {Partial<DevLoggerOptions>} [options={}] - Opciones del logger.
 * @return {DevLogger} - `Logger congelado con siete métodos de salida`.
 */
export const createLogger = (options = {}) => {

    /** - `opciones normalizadas del logger` */
    const {
        scope,
        version = '',
        level = DEFAULT_LEVEL,
        color = DEFAULT_COLOR,
        console: consoleLike = globalThis.console,
    } = options;

    //  -----  exigir un alcance no vacío  -----
    if (typeof scope !== 'string' || scope.trim() === '')
        //  -----  fallar si falta el alcance  -----
        throw new TypeError('[dev-logger] `scope` es obligatorio');

    //  -----  exigir una versión de texto  -----
    if (typeof version !== 'string')
        //  -----  fallar si la versión no es texto  -----
        throw new TypeError('[dev-logger] `version` debe ser un string');

    //  -----  exigir una consola con log  -----
    if (!consoleLike || typeof consoleLike.log !== 'function')
        //  -----  fallar si la consola no sirve  -----
        throw new TypeError('[dev-logger] `console` debe exponer `log()`');

    //  -----  aceptar solo auto o booleanos para el color  -----
    if (color !== 'auto' && typeof color !== 'boolean')
        //  -----  fallar si el modo de color no es válido  -----
        throw new TypeError('[dev-logger] `color` debe ser "auto", true o false');

    /** - `severidad mínima configurada` */
    const { severity: threshold } = resolveLevel(level);

    /** @type {DevLoggerRenderContext} - `contexto compartido por los renderizadores` */
    const context = {
        scope: scope.trim(),
        version,
        color: shouldUseColor(color),
        console: consoleLike,
    };



    /**
     * ---------------------------------------
     * -----  `emit(outputLevel, args)`  -----
     * ---------------------------------------
     * - Imprime una salida si alcanza el umbral.
     * @param {DevLoggerOutputLevel} outputLevel - Nivel de la salida.
     * @param {unknown[]} args - Argumentos crudos del consumidor.
     * @return {void}
     */
    const emit = (outputLevel, args) => {

        //  -----  si el nivel no alcanza el umbral, no imprimir  -----
        if (LEVELS[outputLevel].severity < threshold)
            //  -----  salir sin tocar la consola  -----
            return;

        //  -----  imprimir con el renderizador  -----
        renderLog(context, outputLevel, args);
    };



    /** @type {DevLogger} - `logger congelado que se devuelve` */
    const logger = {

        /** - `imprime el banner de arranque` */
        banner: (message = '') => {

            //  -----  no imprimir si el logger está silenciado  -----
            if (threshold === Infinity)
                //  -----  salir sin tocar la consola  -----
                return;

            //  -----  imprimir el banner con el contexto  -----
            renderBanner(context, message);
        },

        /** - `imprime un separador de sección` */
        section: (title = '') => {

            //  -----  no imprimir si el logger está silenciado  -----
            if (threshold === Infinity)
                //  -----  salir sin tocar la consola  -----
                return;

            //  -----  imprimir la sección con el contexto  -----
            renderSection(context, title);
        },

        /** - `imprime detalle de depuración` */
        debug: (...args) => emit('debug', args),

        /** - `imprime información general` */
        info: (...args) => emit('info', args),

        /** - `imprime una confirmación` */
        success: (...args) => emit('success', args),

        /** - `imprime un aviso` */
        warn: (...args) => emit('warn', args),

        /** - `imprime un error` */
        error: (...args) => emit('error', args),
    };

    //  -----  devolver el logger congelado  -----
    return Object.freeze(logger);
};
