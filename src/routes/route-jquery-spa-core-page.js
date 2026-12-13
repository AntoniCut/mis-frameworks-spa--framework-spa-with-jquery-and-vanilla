/*
    *  ------------------------------------------------------------------------------------------  *
    *  -----  route-jquery-spa-core-page.js  --  /src/routes/route-jquery-spa-core-page.js  -----  *
    *  ------------------------------------------------------------------------------------------  *
*/


import { paths } from './paths.js';


/** - Desestructuracion de paths */
const {
    favicon,
    layoutHeader,
    btnNavbar,
    layoutNavbar,
    pages,
    pagesComponents,
    layoutFooter,
    styles,
    markdownShikiHtml,
    jquerySpaCorePlugins,
} = paths;


/**
 * -----------------------------------------
 * -----  `routeJquerySpaCorePage {}`  -----
 * -----------------------------------------
 * - `Ruta de la página del motor jquery-spa-core`
 * @type {Route}
 */
export const routeJquerySpaCorePage = {
    id: 'jquerySpaCorePage',
    favicon: `${favicon}/jquery-icon.svg`,
    pageTitle: 'jquery-spa-core — jquery.spa-with-method-load-from-jquery',
    path: 'engine/jquery-spa-core',
    components: {
        "#layoutHeader": layoutHeader,
        "#btnNavbar": btnNavbar,
        "#btnNavbarThemesJQueryUI": undefined,
        "#layoutNavbar": layoutNavbar,
        "#layoutNavbarThemesUI": undefined,
        "#layoutMain": `${pages}/engine/jquery-spa-core/jquery-spa-core-page.html`,
        "#layoutFooter": layoutFooter,
    },
    pagesComponents: [
        { url: `${pagesComponents}/engine/jquery-spa-core/jquery-spa-core-description.html`, target: '[data-component-page="jquerySpaCoreDescription"]' },
    ],
    MarkdownShikiHtml: [
        {
            //  -----  el slug v5 de fileName y urlOutput se conserva como legado: renombrarlo cambia una URL pública  -----
            fileName: 'jquery.spa-with-method-load-from-jquery-v5.html',
            fileExtension: 'js',
            urlInput: `${jquerySpaCorePlugins}/spa-with-method-load-from-jquery/v6/jquery.spa-with-method-load-from-jquery.js`,
            urlOutput: `${markdownShikiHtml}/plugins/v5`,
            target: '[data-shiki="plugin"]',
        },
    ],
    headerTitle: 'jquery-spa-core — jquery.spa-with-method-load-from-jquery',
    styles: [
        { href: `${styles}/pages/engine/jquery-spa-core-page.css` },
    ],
    scripts: [],
    libs: [],
};
