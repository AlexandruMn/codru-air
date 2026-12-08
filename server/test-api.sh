#!/usr/bin/env bash
# Teste rapide ale API-ului Codru Air (serverul trebuie să ruleze pe portul 4000)
API=${API:-http://localhost:4000/api}
JSON='Content-Type: application/json'
step() { echo; echo "== $1"; }

step "Căutare cu date invalide (400)"
curl -s "$API/flights?from=RMO&to=RMO&date=x"; echo

step "Rezervare fără autentificare (401)"
curl -s -X POST "$API/bookings" -H "$JSON" -d '{}'; echo

step "Autentificare cu parolă greșită (401)"
curl -s -X POST "$API/auth/login" -H "$JSON" -d '{"email":"ion.popescu@example.com","password":"x"}'; echo

step "Autentificare corectă (client)"
TOKEN=$(curl -s -X POST "$API/auth/login" -H "$JSON" \
  -d '{"email":"ion.popescu@example.com","password":"client123"}' | sed -E 's/.*"token":"([^"]+)".*/\1/')
echo "token primit: ${TOKEN:0:24}..."

step "Client care cere statisticile de administrare (403)"
curl -s "$API/admin/stats" -H "Authorization: Bearer $TOKEN"; echo

step "Check-in cu un PNR inexistent (404)"
curl -s "$API/bookings/lookup?pnr=ABCDEF&lastName=Popescu"; echo
