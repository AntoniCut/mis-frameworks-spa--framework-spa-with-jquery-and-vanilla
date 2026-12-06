/*
    *  ---------------------------------------------------------------  *
    *  -----  global.js  --  /packages/dev-logger/src/global.js  -----  *
    *  ---------------------------------------------------------------  *
*/


//  -----  tipos del logger de desarrollo  -----
/// <reference path="../types/dev-logger.d.js" />

//  -----  fábrica de loggers del paquete  -----
import { createLogger } from '@antonydevtech/dev-logger';


/** @type {typeof globalThis & { DevLogger?: Readonly<{ createLogger: typeof createLogger }> }} - `alcance global del navegador` */
const globalScope = globalThis;


//  -----  publicar la fábrica congelada para los scripts clásicos  -----
globalScope.DevLogger = Object.freeze({ createLogger });
