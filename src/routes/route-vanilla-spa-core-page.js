/*
    *  --------------------------------------------------------------------------------------------  *
    *  -----  route-vanilla-spa-core-page.js  --  /src/routes/route-vanilla-spa-core-page.js  -----  *
    *  --------------------------------------------------------------------------------------------  *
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
    vanillaSpaCoreSrc,
} = paths;


/**
 * ------------------------------------------
 * -----  `routeVanillaSpaCorePage {}`  -----
 * ------------------------------------------
 * - `Ruta de la página del motor vanilla-spa-core`
 * @type {Route}
 */
export const routeVanillaSpaCorePage = {
    id: 'vanillaSpaCorePage',
    favicon: `${favicon}/javascript-icon.svg`,
    pageTitle: 'vanilla-spa-core — spa-loader-content-html',
    path: 'engine/vanilla-spa-core',
    components: {
        "#layoutHeader": layoutHeader,
        "#btnNavbar": btnNavbar,
        "#btnNavbarThemesJQueryUI": undefined,
        "#layoutNavbar": layoutNavbar,
        "#layoutNavbarThemesUI": undefined,
        "#layoutMain": `${pages}/engine/vanilla-spa-core/vanilla-spa-core-page.html`,
        "#layoutFooter": layoutFooter,
    },
    pagesComponents: [
        { url: `${pagesComponents}/engine/vanilla-spa-core/vanilla-spa-core-description.html`, target: '[data-component-page="vanillaSpaCoreDescription"]' },
    ],
    MarkdownShikiHtml: [
        {
            fileName: 'spa-loader-content-html.html',
            fileExtension: 'js',
            urlInput: `${vanillaSpaCoreSrc}/plugins/spa-loader-content-html/v6/spa-loader-content-html.js`,
            urlOutput: `${markdownShikiHtml}/plugins/vanilla`,
            target: '[data-shiki="plugin"]',
        },
    ],
    headerTitle: 'vanilla-spa-core — spa-loader-content-html',
    styles: [
        { href: `${styles}/pages/engine/vanilla-spa-core-page.css` },
    ],
    scripts: [],
    libs: [],
};
