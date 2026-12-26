/*
    *  ---------------------------------------------------------------------  *
    *  -----  global.d.ts  --  /packages/dev-logger/types/global.d.ts  -----  *
    *  ---------------------------------------------------------------------  *
*/


//  -----  tipos del puente global.js de @antonydevtech/dev-logger  -----

export {};


//  -----  el puente publica la fábrica congelada en globalThis.DevLogger  -----
declare global {

    /** - `logger de desarrollo publicado por @antonydevtech/dev-logger/global.js` */
    var DevLogger: {

        /** - `crea un logger con alcance y nivel propios` */
        createLogger: typeof import('@antonydevtech/dev-logger').createLogger;
    };
}
