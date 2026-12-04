import { loadMenus } from "../scripts/menus.mjs";

export default async function handler(request, response) {
    response.setHeader("Content-Type", "application/json; charset=utf-8");
    response.setHeader("Cache-Control", "no-store");
    response.setHeader("X-Content-Type-Options", "nosniff");

    if (request.method !== "GET") {
        response.statusCode = 405;
        response.end(JSON.stringify({ error: "Method not allowed." }));
        return;
    }

    const area = request.query?.area || "all";
    const restaurants = await loadMenus(area);
    response.statusCode = 200;
    response.end(JSON.stringify({ restaurants }));
}
