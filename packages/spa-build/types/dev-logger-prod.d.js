/*
    *  --------------------------------------------------------------------------------------  *
    *  -----  dev-logger-prod.d.js  --  /packages/spa-build/types/dev-logger-prod.d.js  -----  *
    *  --------------------------------------------------------------------------------------  *
*/



/**
 * ------------------------------------
 * -----  `DevLoggerProdOptions`  -----
 * ------------------------------------
 * @typedef {Object} DevLoggerProdOptions - Opciones del swap del logger en dist/.
 * @property {string} loggerDir - Carpeta del logger en dist/.
 * @property {string} [prodFile='index.prod.js'] - Archivo no-op de origen.
 * @property {string} [entryFile='index.js'] - Entrypoint estable que se reemplaza.
 * @property {string[]} [devFiles] - Archivos del logger de desarrollo que se eliminan.
 */



//  -----  convierte los @typedef en tipos importables con import('...').Nombre  -----
export {};
