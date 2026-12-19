/*
    *  ---------------------------------------------------------------------------------  *
    *  -----  fixture-globals.d.ts  --  /packages/vanilla-spa-core/test/fixtures/  -----  *
    *  ---------------------------------------------------------------------------------  *
*/



/**
 * -------------------------------------------------
 * -----  `estado compartido de los fixtures`  -----
 * -------------------------------------------------
 * - Globals que los módulos de ruta leen al importarse y que el test publica antes de montar el motor.
 * - Viven en `globalThis` porque `import()` no recibe parámetros: es el único canal entre el
 *   arranque del motor y el módulo de ruta que se evalúa.
 */

/** - `base del servidor de fixtures, publicada por el test antes de cada navegación` */
declare var __FIXTURE_BASE__: string | undefined;

/** - `base de un servidor de loopback ya cerrado, para simular un error de red` */
declare var __DEAD_FIXTURE_BASE__: string | undefined;

/** - `urls de los módulos de ruta importados, en orden de import` */
declare var __loadedRouteModules: string[] | undefined;

/** - `cantidad de evaluaciones del módulo de ruta roto` */
declare var __brokenRouteImports: number | undefined;

/** - `true si el script en línea de la vista A llegara a ejecutarse` */
declare var __fixtureInlineScriptRan: boolean | undefined;
