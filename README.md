# Oběd dnes

Samostatná místní aplikace pro dnešní obědová menu v Čakovicích a okolí.

## Spuštění

Je potřeba Node.js 20 nebo novější. V této složce spusť:

```sh
npm start
```

Na počítači otevři `http://127.0.0.1:4174`. Server vypíše také adresu pro přístup přes domácí Wi-Fi. Telefon musí být na stejné Wi-Fi; adresu z terminálu otevři v mobilním prohlížeči. Server nech spuštěný. Pokud se Windows Firewall zeptá, povol Node.js pouze pro soukromé sítě.

## Nasazení na Vercel

Projekt používá statickou stránku v `public/` a serverless endpoint v `api/menus.js`. Na Vercelu importuj GitHub repozitář a jako framework vyber **Other**. Build command nech prázdný a output directory nastav na `public`. Stránka `/stodulky` je přepsána na úvodní HTML pomocí `vercel.json`.

## Zdroje menu

- Restaurace Globus, Praha-Čakovice
- Pivnice Chelsea, Praha-Letňany
- Srdcovka Skleník, Praha-Letňany
- Kolkovna Stodůlky
- Bistro 3B, Stodůlky (polední menu se čte z PDF)
- Perfect Canteen, Komerční banka Stodůlky (pouze pro zaměstnance klienta)
- Jídelna Čakovice (přes denní menu zveřejněné na Meníčka.cz)
