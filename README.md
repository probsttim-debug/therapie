# Therapie

Planungs-App für eine feste Freundesgruppe: Kalender, Fahrten, Essen, Getränke, Cocktails, Einkauf und Kosten.

- Reine Webseite ohne Build-Schritt, läuft über GitHub Pages
- Anmeldung und Daten über Firebase (Spark-Tarif, Firestore in Frankfurt)
- Beitreten geht nur mit Einladungslink. Der Code steht nur in den Firestore-Regeln, nicht hier im Projekt.
- `firestore.rules.template`: Zugriffsregeln, beim Eintragen in der Firebase-Konsole `EINLADUNGSCODE` ersetzen
