Bedien je Plugwise Emma Wired thermostaat vanuit Homey.

De Emma is een bedrade slimme thermostaat die via Zigbee met je Homey praat en je verwarming of koeling aanstuurt via OpenTherm of aan/uit-schakeling. Met deze app lees je de kamertemperatuur en luchtvochtigheid uit, stel je de gewenste temperatuur in en wissel je van modus. Dit kun je ook gebruiken in je Homey Flows en dashboards.

ONDERSTEUNDE APPARATEN
- Plugwise Emma Wired (Pro en Essential), model 170-01

FUNCTIES
- Gewenste temperatuur: 0 tot 30 graden Celsius, in stappen van 0,5
- Huidige temperatuur, gemeten door de ingebouwde sensor
- Relatieve luchtvochtigheid
- Thermostaatmodus: Uit, Verwarmen of Koelen. Verwarmen en koelen hebben aparte setpoints, dus de gewenste temperatuur verandert als je van modus wisselt.
- Batterijniveau, alleen voor apparaten die echt een batterij hebben. Een bedrade Emma die via OpenTherm gevoed wordt, heeft geen batterij. Het batterijniveau wordt dan verborgen in plaats van 0% te tonen. Heeft je Emma geen batterijen maar toont hij toch een niveau, zet dan "Batterijniveau verbergen" aan bij de apparaatinstellingen.
- Weer op het scherm: toon een buitentemperatuur en weericoon met een Flow-kaart
- Temperatuurcalibratie: corrigeer de temperatuursensor met een afwijking van -2,5 tot +2,5 graden Celsius (bij de apparaatinstellingen)

SNELLE HANDLEIDING
- Wijzig de gewenste temperatuur en de modus (Uit, Verwarmen, Koelen) op de apparaattegel. Verwarmen en koelen hebben elk een eigen setpoint.
- Weer op het scherm: kies in een Flow bij Dan je Emma en gebruik "Toon [temperatuur] °C en [icoon] op het scherm". Vul de temperatuur in en kies een weericoon.
- De Emma wist de buitentemperatuur na 60 minuten. De app stuurt de laatste waarde elke 30 minuten opnieuw, tot 3 uur lang. Laat een Flow de kaart dus minstens elk half uur tot elk uur uitvoeren (bijvoorbeeld elke 30 minuten, met de temperatuur uit je weer-app).
- Klopt de temperatuur niet? Gebruik de calibratie in de apparaatinstellingen. Toont een bedrade Emma een batterijniveau? Zet dan "Batterijniveau verbergen" aan.

JE EMMA TOEVOEGEN
1. Ga in de Homey-app naar Apparaten, dan Apparaat toevoegen, en kies Plugwise.
2. Selecteer Emma Wired.
3. Zorg dat Homey zoekt naar nieuwe apparaten.
4. Houd op de Emma de bovenste knop 5 seconden ingedrukt en laat los.
5. De Emma koppelt met je Homey. Dit kan even duren, houd de Emma daarom dicht bij je Homey.

VEREISTEN
- Een Homey met Zigbee (Homey Pro of een Homey Self-Hosted Server met een Zigbee-verbinding)
- Homey-firmware 12.4.0 of nieuwer

MET DANK AAN
Gemaakt door Paul Persoon-van Klooster, gebaseerd op het oorspronkelijke werk van Dennis Smink. Buitenweer op het scherm is een bijdrage van Henry (henisa).

Plugwise en Emma zijn namen van hun respectievelijke eigenaren. Vragen of problemen? Meld ze dan op de GitHub-pagina van deze app.
