/*
    *  --------------------------------------------------------------------------------------------------  *
    *  -----  route-broken.js  --  /packages/vanilla-spa-core/test/fixtures/routes/route-broken.js  -----  *
    *  --------------------------------------------------------------------------------------------------  *
*/


//  -----  contar las evaluaciones del módulo roto  -----
globalThis.__brokenRouteImports = (globalThis.__brokenRouteImports ?? 0) + 1;



//  -----  lanzar durante la evaluación: el import() del motor siempre falla  -----
throw new Error('fixture route-broken: el módulo lanza al importarse');
