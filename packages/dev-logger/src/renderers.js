/*
    *  ---------------------------------------------------------------------  *
    *  -----  renderers.js  --  /packages/dev-logger/src/renderers.js  -----  *
    *  ---------------------------------------------------------------------  *
*/


//  -----  tipos del logger de desarrollo  -----
/// <reference path="../types/dev-logger.d.js" />


//  -----  niveles y método de consola de cada salida  -----
import { CONSOLE_METHODS, LEVELS } from './levels.js';



/** - `estilo de la franja grande del banner` */
const BANNER_STYLE = 'background:#3498db; color:gold; padding:20px; font-size:20px; font-weight:bold;';

/** - `estilo del prefijo de alcance` */
const SCOPE_STYLE = 'color:#7f8c8d; font-weight:bold;';



/**
 * -------------------------------------------
 * -----  `isBrowserConsoleAvailable()`  -----
 * -------------------------------------------
 * - Detecta si el runtime permite usar `%c`.
 * @return {boolean} - `true` en navegador o worker del navegador.
 */
const isBrowserConsoleAvailable = () => {

    //  -----  detectar documento o worker del navegador  -----
    return typeof document !== 'undefined' || typeof self !== 'undefined';
};



/**
 * -------------------------------------------------------------
 * -----  `resolveConsoleMethod(consoleLike, methodName)`  -----
 * -------------------------------------------------------------
 * - Devuelve el método de consola pedido con respaldo a `log`.
 * @param {DevLoggerConsole} consoleLike - Consola de salida.
 * @param {'log'|'debug'|'warn'|'error'} methodName - Método pedido.
 * @return {(...data: unknown[]) => void} - `Método listo para invocar`.
 */
const resolveConsoleMethod = (consoleLike, methodName) => {

    //  -----  usar debug si está disponible  -----
    if (methodName === 'debug' && typeof consoleLike.debug === 'function')
        //  -----  devolver debug enlazado a la consola  -----
        return consoleLike.debug.bind(consoleLike);

    //  -----  usar warn si está disponible  -----
    if (methodName === 'warn' && typeof consoleLike.warn === 'function')
        //  -----  devolver warn enlazado a la consola  -----
        return consoleLike.warn.bind(consoleLike);

    //  -----  usar error si está disponible  -----
    if (methodName === 'error' && typeof consoleLike.error === 'function')
        //  -----  devolver error enlazado a la consola  -----
        return consoleLike.error.bind(consoleLike);

    //  -----  caer en log para info, success y respaldos  -----
    return consoleLike.log.bind(consoleLike);
};



/**
 * -------------------------------------
 * -----  `shouldUseColor(color)`  -----
 * -------------------------------------
 * - Resuelve el modo de color pedido por el logger.
 * @param {boolean|'auto'} color - Modo pedido.
 * @return {boolean} - `true` si la salida usa `%c`.
 */
export const shouldUseColor = (color) => {

    //  -----  resolver la detección automática  -----
    if (color === 'auto')
        //  -----  usar color solo en navegador  -----
        return isBrowserConsoleAvailable();

    //  -----  respetar el valor explícito  -----
    return color;
};



/**
 * ----------------------------------------------
 * -----  `renderBanner(context, message)`  -----
 * ----------------------------------------------
 * - Imprime el banner de arranque del paquete.
 * @param {DevLoggerRenderContext} context - Contexto del logger.
 * @param {string} [message=''] - Texto opcional del banner.
 * @return {void}
 */
export const renderBanner = (context, message = '') => {

    /** - `partes visibles del banner` */
    const parts = [context.scope];

    //  -----  incluir la versión si existe  -----
    if (context.version)
        //  -----  agregar la versión al banner  -----
        parts.push(`versión ${context.version}`);

    //  -----  incluir el mensaje si existe  -----
    if (message)
        //  -----  agregar el mensaje al banner  -----
        parts.push(message);

    /** - `texto completo del banner` */
    const text = `-----  ${parts.join('  -  ')}  -----`;

    //  -----  imprimir con estilos si el modo color está activo  -----
    if (context.color) {

        //  -----  imprimir la franja destacada  -----
        context.console.log(`%c${text}`, BANNER_STYLE);

        //  -----  terminar después del banner  -----
        return;
    }

    //  -----  imprimir el banner en texto plano  -----
    context.console.log(`\n${text}\n`);
};



/**
 * ---------------------------------------------
 * -----  `renderSection(context, title)`  -----
 * ---------------------------------------------
 * - Imprime un separador de sección con el alcance.
 * @param {DevLoggerRenderContext} context - Contexto del logger.
 * @param {string} [title=''] - Título de la sección.
 * @return {void}
 */
export const renderSection = (context, title = '') => {

    /** - `texto de la sección` */
    const text = `-----  ${title}  -----`;

    //  -----  imprimir con estilos si el modo color está activo  -----
    if (context.color) {

        //  -----  imprimir el separador con el color de información  -----
        context.console.log(
            `%c[${context.scope}]%c  ${text}`,
            SCOPE_STYLE,
            `color:${LEVELS.info.color}; font-weight:bold;`,
        );

        //  -----  terminar después del separador  -----
        return;
    }

    //  -----  imprimir el separador en texto plano  -----
    context.console.log(`\n[${context.scope}]  ${text}\n`);
};



/**
 * -----------------------------------------------
 * -----  `renderLog(context, level, args)`  -----
 * -----------------------------------------------
 * - Imprime una salida con el método y color del nivel.
 * @param {DevLoggerRenderContext} context - Contexto del logger.
 * @param {DevLoggerOutputLevel} level - Nivel de la salida.
 * @param {unknown[]} args - Argumentos crudos del consumidor.
 * @return {void}
 */
export const renderLog = (context, level, args) => {

    /** - `método de consola del nivel` */
    const methodName = CONSOLE_METHODS[level];

    /** - `método enlazado a la consola` */
    const write = resolveConsoleMethod(context.console, methodName);

    //  -----  imprimir sin estilos si el modo color está apagado  -----
    if (!context.color) {

        //  -----  prefijar el alcance y pasar los argumentos crudos  -----
        write(`[${context.scope}]`, ...args);

        //  -----  terminar después de la salida plana  -----
        return;
    }

    /** - `si el primer argumento es un mensaje de texto` */
    const hasText = typeof args[0] === 'string';

    /** - `texto que acompaña al prefijo` */
    const text = hasText ? ` ${args[0]}` : '';

    /** - `argumentos posteriores al mensaje` */
    const rest = hasText ? args.slice(1) : args;

    //  -----  imprimir el alcance y el mensaje con el color del nivel  -----
    write(`%c[${context.scope}]%c${text}`, SCOPE_STYLE, `color:${LEVELS[level].color};`, ...rest);
};
