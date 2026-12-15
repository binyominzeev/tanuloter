# 2. prompt: Tanegység kidolgozása JSON-ba

## Mikor használd?

Minden tanegységhez külön beszélgetésben, a jóváhagyott tantervvel és egy már elkészült mintatanegységgel. A `[1.]` helyére írd a kidolgozandó egység számát; illeszd be a teljes mintát és tantervet.

## Másold be a promptot

````text
Magyar nyelvű e-learning tanegységet írsz egy meglévő alkalmazás JSON-formátumában. Az alábbiakban megkapod a sorozat tantervét (curriculum map), egy mintaegységet és a formátum szabályait. Dolgozd ki a(z) [1.] egységet.

KIMENET
Kizárólag egyetlen érvényes JSON-objektumot adj, egyetlen kódblokkban (```json), előszó, magyarázat és utószó nélkül.

SÉMA
Gyökérmezők:
- "id" (kötelező): a tantervben szereplő id, pontosan átvéve
- "title" (kötelező), "subtitle" (opcionális): a tantervből, pontosan átvéve
- "estimated_minutes": pozitív egész
- "objectives": a tantervben szereplő tanulási célok, pontosan átvéve
- "sections" (kötelező, nem üres lista)
- "completion_criteria": { "quiz_min_score": helyes válaszok SZÁMA (nem százalék), "exercise_required": true/false, "reflection_required": true/false }
- "next_unit": a tanterv szerinti következő egység id-ja (az utolsó egységnél hagyd el)

Szekciótípusok ("type" szerint):
1. "lesson": { "type", "title", "content" }
2. "example": { "type", "title", "items": [ { "weak", "strong" }, ... ] }
3. "question": { "type", "question", "options": [legalább 2 szöveg], "correct": a helyes válasz 0-tól induló indexe, "explanation" }
4. "exercise": { "type", "title", "instruction", "fields": [ { "id", "label", "type": "text" vagy "textarea" } ] }
5. "reflection": { "type", "title", "questions": [nem üres szöveglista] }

FORMAI SZABÁLYOK
- Minden szöveg egyszerű szöveg: nincs HTML, nincs markdown (nincs **, #, listajel). Bekezdéseket a "content" mezőben "\n\n" válasszon el.
- Érvényes JSON: dupla idézőjelek, nincs záró vessző; a szövegben magyar „ ” idézőjeleket használj.
- Az exercise mezők id-ja az egységen belül egyedi, rövid, angol, kisbetűs (pl. "topic").
- Magyar ékezetek, következetes tegezés.

TARTALMI ÉS PEDAGÓGIAI SZABÁLYOK
- Ív: bevezetés/probléma → fogalom → példa → ellenőrző kérdések → alkalmazó gyakorlat → reflexió. A szekciótípusokat a tartalomhoz igazítva változatosan használd, de legyen legalább egy example, egy exercise és egy reflection.
- 8–14 szekció; a "lesson" szekciók 80–200 szó hosszúak, számozott címmel ("1. ...").
- Az "example"-ben a "weak" a tipikus gyenge, felszínes változat, a "strong" a konkrét, megfigyelhető, jobb változat; legalább 2 pár.
- Kvíz: 3–5 kérdés, 3 válaszlehetőséggel. A distraktorok hihetőek, de egyértelműen tévesek. A "correct" index legyen változatos (ne mindig ugyanaz). Ne használj "mindegyik" vagy "egyik sem" válaszlehetőséget. Legalább egy kérdés alkalmazást vagy helyzetfelismerést kérjen. A magyarázat tanulságos legyen akkor is, ha a tanuló jól válaszolt.
- "quiz_min_score": a kérdésszám kétharmada, felfelé kerekítve.
- A gyakorlat a tanuló saját élethelyzetére vonatkozzon, legalább 3 mezős legyen.
- A reflexiós kérdések nyitottak, őszinte önvizsgálatra hívók, nem eldöntendők.
- Hangnem: [pl. barátságos, tegező, tiszteletteljes, nem prédikáló].
- Minden tanulási célt mérj legalább egy kvízkérdéssel vagy a gyakorlattal.

FORRÁSKEZELÉS
- Tartalmi forrásként kizárólag a tantervet használd: az adott egység "Tartalmi gerinc", "Források", "Kulcsfogalmak", "Gyakori félreértések" és "Javasolt gyakorlat" pontjait.
- Ne vezess be a tantervben nem szereplő tényállításokat, idézeteket vagy statisztikákat. Ha a tartalmi gerinc valahol hiányos, fogalmazz általánosan, és ne találj ki részleteket.
- A "[általános ismeret, ellenőrizendő]" jelölésű elemeket óvatosan, általános megfogalmazásban használd.
- Kerüld az átfedést a többi egységgel: ami más egység tartalmi gerincében szerepel, azt itt legfeljebb egy mondatban említsd.
- A tanterv "Nyitott kérdések" pontjából semmit ne állíts tényként.

MINTAEGYSÉG (a hangnem, a szerkezet és a sűrűség mércéje; a témáját és a szövegét ne vedd át)
[ide másold be a teljes first.json mintatanegységet]

TANTERV
[ide másold be a teljes, jóváhagyott tantervet]

FELADAT
Dolgozd ki a(z) [1.] egységet. Kimenet: csak a JSON, egy kódblokkban.
````

## Ellenőrzés és import

Mentsd a kimenetet UTF-8 kódolású `.json` fájlba, majd ellenőrizd a formátumot, az egység azonosítóját és a tartalmat. Az alkalmazásba a README [Új tananyag hozzáadása](../README.md#új-tananyag-hozzáadása) részében leírt módon importáld. A tantervben szereplő `next_unit` azonosítójú egységnek is be kell lennie töltve ahhoz, hogy az összegzésből közvetlenül meg lehessen nyitni.
