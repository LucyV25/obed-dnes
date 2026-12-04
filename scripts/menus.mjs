const restaurants = [
    {
        id: "globus",
        name: "Restaurace Globus",
        location: "Praha · Čakovice",
        url: "https://www.globus.cz/praha-cakovice/sluzby/restaurace"
    },
    {
        id: "jidelnacka",
        name: "Jídelna Čakovice",
        location: "Praha · Čakovice",
        url: "https://www.jidelnacakovice.cz/denni-menu/"
    },
    {
        id: "chelsea",
        name: "Pivnice Chelsea",
        location: "Praha · Letňany",
        url: "https://www.pivnicechelsea.cz/denni-menu/"
    },
    {
        id: "srdcovka",
        name: "Srdcovka Skleník",
        location: "Praha · Letňany",
        url: "https://srdcovka-sklenik.cz/denni-nabidka"
    }
];

function textFromHtml(value) {
    return value
        .replace(/<!--[\s\S]*?-->/g, " ")
        .replace(/<[^>]*>/g, " ")
        .replace(/&nbsp;|&#160;/gi, " ")
        .replace(/&laquo;/gi, "«")
        .replace(/&raquo;/gi, "»")
        .replace(/&amp;/gi, "&")
        .replace(/&lt;/gi, "<")
        .replace(/&gt;/gi, ">")
        .replace(/&quot;/gi, '"')
        .replace(/&#39;|&apos;/gi, "'")
        .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
        .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCodePoint(parseInt(code, 16)))
        .replace(/\s+/g, " ")
        .trim();
}

function extractGlobusMenu(html) {
    const headingPattern = /<h2\b[^>]*>\s*Dnešní nabídka\s*\(([^)]+)\)\s*<\/h2>/i;
    const heading = headingPattern.exec(html);
    if (!heading) {
        throw new Error("Globus page does not contain its daily menu heading.");
    }

    const start = heading.index + heading[0].length;
    const end = html.indexOf("Menu na celý týden", start);
    const section = html.slice(start, end === -1 ? undefined : end);
    const rowPattern = /<div class="flex gap-2 lg:gap-4 w-full">([\s\S]*?)<\/div>/gi;
    const items = [];
    let rowMatch;

    while ((rowMatch = rowPattern.exec(section)) !== null) {
        const row = rowMatch[1];
        const portionMatch = /<span\b[^>]*>([\s\S]*?)<\/span>/i.exec(row);
        const priceMatch = /<strong\b[^>]*>([\s\S]*?)<\/strong>/i.exec(row);
        if (!portionMatch || !priceMatch) {
            continue;
        }

        const portion = textFromHtml(portionMatch[1]);
        const name = textFromHtml(row.slice(portionMatch.index + portionMatch[0].length, priceMatch.index));
        const price = textFromHtml(priceMatch[1]);
        if (portion && name && price) {
            items.push({ portion, name, price });
        }
    }

    if (items.length === 0) {
        throw new Error("Globus page did not contain any readable menu items.");
    }

    return { date: textFromHtml(heading[1]), items };
}

function extractSrdcovkaMenu(html) {
    const headingPattern = /<h2\b[^>]*class=['"][^'"]*\bcategory-name\b[^'"]*['"][^>]*>([\s\S]*?)<\/h2>/gi;
    const headings = [...html.matchAll(headingPattern)];
    const todayParts = new Intl.DateTimeFormat("cs-CZ", {
        day: "numeric",
        month: "numeric",
        timeZone: "Europe/Prague"
    }).formatToParts(new Date());
    const todayKey = Number(todayParts.find(part => part.type === "month").value) * 100
        + Number(todayParts.find(part => part.type === "day").value);

    for (let index = 0; index < headings.length; index += 1) {
        const heading = headings[index];
        const date = textFromHtml(heading[1]);
        const rangeMatch = /(\d{1,2})\.(\d{1,2})\s*[-–]\s*(\d{1,2})\.(\d{1,2})/.exec(date);
        if (!rangeMatch) {
            continue;
        }

        const startKey = Number(rangeMatch[2]) * 100 + Number(rangeMatch[1]);
        const endKey = Number(rangeMatch[4]) * 100 + Number(rangeMatch[3]);
        const coversToday = startKey <= endKey
            ? todayKey >= startKey && todayKey <= endKey
            : todayKey >= startKey || todayKey <= endKey;
        if (!coversToday) {
            continue;
        }

        const sectionStart = heading.index + heading[0].length;
        const sectionEnd = index + 1 < headings.length ? headings[index + 1].index : html.length;
        const section = html.slice(sectionStart, sectionEnd);
        const itemPattern = /<div\b[^>]*class=['"][^'"]*\blist-item\b[^'"]*['"][^>]*>([\s\S]*?)(?=<div\b[^>]*class=['"][^'"]*\blist-item\b|$)/gi;
        const items = [];
        let itemMatch;

        while ((itemMatch = itemPattern.exec(section)) !== null) {
            const itemHtml = itemMatch[1];
            const portionMatch = /<div\b[^>]*class=['"][^'"]*\bfood-volume\b[^'"]*['"][^>]*>([\s\S]*?)<\/div>/i.exec(itemHtml);
            const nameMatch = /<a\b[^>]*class=['"][^'"]*\bmodify_item\b[^'"]*['"][^>]*>([\s\S]*?)<\/a>/i.exec(itemHtml);
            const priceMatch = /<span\b[^>]*class=['"][^'"]*\bmenu-price\b[^'"]*['"][^>]*>([\s\S]*?)<\/span>/i.exec(itemHtml);
            const name = nameMatch ? textFromHtml(nameMatch[1]) : "";
            if (name) {
                items.push({
                    portion: portionMatch ? textFromHtml(portionMatch[1]) : "",
                    name,
                    price: priceMatch ? textFromHtml(priceMatch[1]) : ""
                });
            }
        }

        if (items.length === 0) {
            throw new Error("Srdcovka Skleník page did not contain readable menu items.");
        }

        return { date, items };
    }

    return null;
}

function todayDateLabel() {
    const parts = new Intl.DateTimeFormat("cs-CZ", {
        day: "2-digit",
        month: "2-digit",
        timeZone: "Europe/Prague"
    }).formatToParts(new Date());
    const day = parts.find(part => part.type === "day").value;
    const month = parts.find(part => part.type === "month").value;
    return `${day}.${month}.`;
}

function todayFullDateLabel() {
    const parts = new Intl.DateTimeFormat("cs-CZ", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        timeZone: "Europe/Prague"
    }).formatToParts(new Date());
    const day = parts.find(part => part.type === "day").value;
    const month = parts.find(part => part.type === "month").value;
    const year = parts.find(part => part.type === "year").value;
    return `${day}.${month}.${year}`;
}

function normalizeChelseaMenu(data) {
    if (!Array.isArray(data?.dny)) {
        throw new Error("Chelsea menu data is missing its list of days.");
    }

    const today = data.dny.find(day => day.datum === todayDateLabel());
    if (!today) {
        return {
            status: "unavailable",
            date: data.tydenInfo || "Dnešní nabídka",
            items: [],
            message: "Dnešní menu na webu zatím není zveřejněné."
        };
    }

    const notice = typeof today.specialniText === "string" ? today.specialniText.trim() : "";
    const items = Array.isArray(today.jidla)
        ? today.jidla
            .filter(dish => typeof dish?.nazev === "string" && dish.nazev.trim())
            .map(dish => {
                const name = dish.nazev.trim();
                const weightMatch = /^(\d+\s*(?:g|ml|ks))\s*/i.exec(name);
                const soupMatch = /^Polévka:\s*/i.exec(name);
                return {
                    portion: weightMatch ? weightMatch[1] : soupMatch ? "Polévka" : "",
                    name: weightMatch ? name.slice(weightMatch[0].length) : soupMatch ? name.slice(soupMatch[0].length) : name,
                    price: dish.cena ? `${dish.cena.trim()} Kč` : ""
                };
            })
        : [];

    if (/zavřeno|zavreno/i.test(notice)) {
        return {
            status: "closed",
            date: data.tydenInfo || `Menu na ${today.datum}`,
            items,
            message: notice || "Dnes je zavřeno.",
            notice
        };
    }

    if (items.length === 0) {
        return {
            status: "unavailable",
            date: data.tydenInfo || `Menu na ${today.datum}`,
            items,
            message: notice || "Dnešní menu na webu zatím není zveřejněné."
        };
    }

    return {
        status: "available",
        date: data.tydenInfo || `Menu na ${today.datum}`,
        items,
        notice
    };
}

async function getResponseBody(url) {
    const response = await fetch(url, {
        headers: { "User-Agent": "ObedDnes/1.0 (daily restaurant menu viewer)" },
        signal: AbortSignal.timeout(12000)
    });
    if (!response.ok) {
        throw new Error(`Restaurant website responded with HTTP ${response.status}.`);
    }
    return response;
}

async function loadGlobus() {
    const response = await getResponseBody(restaurants[0].url);
    const menu = extractGlobusMenu(await response.text());
    return { ...restaurants[0], ...menu, status: "available", fetchedAt: new Date().toISOString() };
}

async function loadJidelnacka() {
    const url = "https://www.menicka.cz/api/iframe/?id=8542&continuous=true";
    const response = await getResponseBody(url);
    const html = await response.text();
    const fullDate = todayFullDateLabel();
    const compactFullDate = fullDate.replace(/^0/, "");
    const blocks = html.match(/<div class=['"]content['"]>([\s\S]*?)(?=<div class=['"](?:content|menickacz)['"]>|$)/gi) || [];
    const todayBlock = blocks.find(block => block.includes(fullDate) || block.includes(compactFullDate))
        || blocks.find(block => /<span\b[^>]*class=['"][^'"]*\bdnes\b[^'"]*['"]/i.test(block));

    if (!todayBlock) {
        return {
            ...restaurants[1],
            status: "unavailable",
            date: "Dnešní nabídka",
            items: [],
            message: "Dnešní menu na webu zatím není zveřejněné."
        };
    }

    const headingMatch = /<h2\b[^>]*>([\s\S]*?)<\/h2>/i.exec(todayBlock);
    const date = headingMatch ? textFromHtml(headingMatch[1]) : `Menu na ${fullDate}`;
    const rows = todayBlock.match(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi) || [];

    if (/zavřeno|zavreno/i.test(todayBlock)) {
        return {
            ...restaurants[1],
            status: "closed",
            date,
            items: [],
            message: "Restaurace má dnes zavřeno."
        };
    }

    const items = [];
    for (const row of rows) {
        const numberMatch = /<td\b[^>]*class=['"][^'"]*\bno\b[^'"]*['"][^>]*>([\s\S]*?)<\/td>/i.exec(row);
        const foodMatch = /<td\b[^>]*class=['"][^'"]*\b(?:soup|food)\b[^'"]*['"][^>]*>([\s\S]*?)<\/td>/i.exec(row);
        const priceMatch = /<td\b[^>]*class=['"][^'"]*\bprize\b[^'"]*['"][^>]*>([\s\S]*?)<\/td>/i.exec(row);
        if (!foodMatch) {
            continue;
        }

        const foodHtml = foodMatch[1].replace(/<em\b[^>]*>[\s\S]*?<\/em>/gi, "");
        const name = textFromHtml(foodHtml);
        const price = priceMatch ? textFromHtml(priceMatch[1]) : "";
        if (name) {
            items.push({
                portion: numberMatch ? textFromHtml(numberMatch[1]) : "Polévka",
                name,
                price
            });
        }
    }

    if (items.length === 0) {
        return {
            ...restaurants[1],
            status: "unavailable",
            date,
            items: [],
            message: "Dnešní menu na webu zatím není zveřejněné."
        };
    }

    return {
        ...restaurants[1],
        status: "available",
        date,
        items,
        fetchedAt: new Date().toISOString()
    };
}

async function loadChelsea() {
    const url = "https://www.pivnicechelsea.cz/generator-menu/menu-tydne.json";
    const response = await getResponseBody(`${url}?v=${Date.now()}`);
    const menu = normalizeChelseaMenu(await response.json());
    return { ...restaurants[2], ...menu, fetchedAt: new Date().toISOString() };
}

async function loadSrdcovka() {
    const response = await getResponseBody(restaurants[3].url);
    const menu = extractSrdcovkaMenu(await response.text());
    if (!menu) {
        return {
            ...restaurants[3],
            status: "unavailable",
            date: "Dnešní nabídka",
            items: [],
            message: "Dnešní menu na webu zatím není zveřejněné."
        };
    }

    return {
        ...restaurants[3],
        ...menu,
        status: "available",
        fetchedAt: new Date().toISOString()
    };
}

async function loadSafely(restaurant, loader) {
    try {
        return await loader();
    } catch (error) {
        console.error(`Could not retrieve ${restaurant.name} menu:`, error);
        return {
            ...restaurant,
            status: "error",
            date: "Dnešní nabídka",
            items: [],
            message: "Menu se nepodařilo načíst. Otevři web restaurace a zkus to později znovu."
        };
    }
}

export async function loadMenus() {
    return Promise.all([
        loadSafely(restaurants[0], loadGlobus),
        loadSafely(restaurants[1], loadJidelnacka),
        loadSafely(restaurants[2], loadChelsea),
        loadSafely(restaurants[3], loadSrdcovka)
    ]);
}
