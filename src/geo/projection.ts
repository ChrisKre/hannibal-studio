/**
 * The projection for code that runs in the page: the studio's pages serve /geo/ from src/map, so the browser loads
 * src/map/projection.ts itself; under Node this file stands in for that address. Nothing else lives here.
 */
export * from "../map/projection.ts";
