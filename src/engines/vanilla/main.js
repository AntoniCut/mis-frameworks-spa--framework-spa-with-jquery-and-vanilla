/*
    *  -------------------------------------------------------  *
    *  -----  main.js  --  /src/engines/vanilla/main.js  -----  *
    *  -------------------------------------------------------  *
*/


//  -----  tipos del paquete vanilla-spa-core  -----
/// <reference path="../../../packages/vanilla-spa-core/types/vanilla-spa-core-package.d.ts" />

//  -----  efecto de carga inicial (framework spa-loading-effect)  -----
import { effectLoadingPage } from '@antonydevtech/spa-loading-effect';

//  -----  arranque del motor vanilla en el framework  -----
import { start } from '@antonydevtech/vanilla-spa-core';

//  -----  configuración SPA del sitio  -----
import { spa } from './spa.js';

//  -----  base pública para imports externos  -----
import { base } from '../../routes/paths.js';


//  -----  efecto de loading solo en navegador  -----
effectLoadingPage();


//  -----  reexport de base para compatibilidad  -----
export { base };


//  -----  delegar el arranque del motor vanilla al core  -----
start({
    initSpa: spa,
});
