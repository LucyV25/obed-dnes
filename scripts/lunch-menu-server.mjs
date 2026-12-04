import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { networkInterfaces } from "node:os";
import { loadMenus } from "./menus.mjs";

const page = await readFile(new URL("../public/index.html", import.meta.url));

function sendJson(response, status, body) {
    response.writeHead(status, {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff"
    });
    response.end(JSON.stringify(body));
}

const server = createServer(async (request, response) => {
    const pathname = new URL(request.url, "http://localhost").pathname;

    if (request.method === "GET" && (pathname === "/" || pathname === "/stodulky" || pathname === "/stodulky/")) {
        response.writeHead(200, {
            "Content-Type": "text/html; charset=utf-8",
            "Cache-Control": "no-store",
            "X-Content-Type-Options": "nosniff",
            "Referrer-Policy": "no-referrer"
        });
        response.end(page);
        return;
    }

    if (request.method === "GET" && pathname === "/api/menus") {
        const area = new URL(request.url, "http://localhost").searchParams.get("area") || "all";
        const restaurants = await loadMenus(area);
        sendJson(response, 200, { restaurants });
        return;
    }

    response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    response.end("Not found");
});

server.listen(4174, "0.0.0.0", () => {
    console.log("Oběd dnes běží na http://127.0.0.1:4174");
    const addresses = Object.values(networkInterfaces())
        .flatMap(interfaces => interfaces || [])
        .filter(address => address.family === "IPv4" && !address.internal)
        .map(address => address.address);
    for (const address of addresses) {
        console.log(`V lokální síti otevři: http://${address}:4174`);
    }
});
