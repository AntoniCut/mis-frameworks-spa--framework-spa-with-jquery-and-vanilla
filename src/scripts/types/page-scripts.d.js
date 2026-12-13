/*
    *  -------------------------------------------------------------------------  *
    *  -----  page-scripts.d.js  --  /src/scripts/types/page-scripts.d.js  -----  *
    *  -------------------------------------------------------------------------  *
*/


/**
 * -----------------------------------
 * -----  `PageFeature`  -----
 * -----------------------------------
 * - `Característica demo que renderizan los scripts de página`
 * @typedef {Object} PageFeature
 * @property {string} icon
 * @property {string} title
 * @property {string} text
 */

/**
 * -----------------------------------------
 * -----  `RouteLoadedDetail`  -----
 * -----------------------------------------
 * - `Detalle del evento routeLoaded que emite el plugin`
 * @typedef {Object} RouteLoadedDetail
 * @property {{ id?: string }} [route]
 */

/**
 * -----------------------------------
 * -----  `AstroFeature`  -----
 * -----------------------------------
 * - `Característica del demo de Astro; misma forma que PageFeature`
 * @typedef {PageFeature} AstroFeature
 */
