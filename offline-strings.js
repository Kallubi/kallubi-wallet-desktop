/* Texte „Offline senden“ (Beta; Testnet, Mainnet nur nach Freigabe-Schalter): [Deutsch, Englisch]. Gleiche Texte wie in der Android-Wallet (src/features/offline/strings.ts) –
   tests/offline-signer.test.js prüft die Gleichheit. Keine Links, keine Dienstnamen. */
window.OFFLINE_STRINGS = Object.freeze({
 "title": [
  "Offline senden",
  "Offline sending"
 ],
 "badge": [
  "BETA · NUR TESTNET",
  "BETA · TESTNET ONLY"
 ],
 "badgeMain": [
  "BETA · MAINNET · ECHTES GELD",
  "BETA · MAINNET · REAL MONEY"
 ],
 "intro": [
  "Dein Schlüssel bleibt auf einem alten Handy ohne Internet (Kallubi Signer). Diese Wallet kennt nur öffentliche Adressen: Sie zeigt den Saldo, baut eine Zahlung als QR-Code, du bestätigst sie auf dem Signer, und die Wallet sendet die signierte Zahlung.",
  "Your key stays on an old phone without internet (Kallubi Signer). This wallet only knows public addresses: it shows the balance, builds a payment as a QR code, you approve it on the signer, and the wallet broadcasts the signed payment."
 ],
 "disclaimerTitle": [
  "Wichtig – bitte lesen",
  "Important – please read"
 ],
 "disclaimerBody": [
  "Offline senden ist eine BETA für Testnetze und hatte noch keine Sicherheitsprüfung durch Dritte.\n\n• Nur Test-Coins. Mainnet ist hier abgeschaltet.\n• Auch später nur kleine Beträge, bis eine Sicherheitsprüfung durch Dritte vorliegt.\n• Du allein bist für den Signer, seine Wiederherstellungswörter und seine PIN verantwortlich.\n• Die Software wird „wie sie ist“ ohne jede Gewährleistung bereitgestellt. Soweit gesetzlich zulässig, haften die Autoren nicht für Verluste, auch nicht für verlorene Coins, die durch die Nutzung entstehen.\n• Open Source unter der Apache License 2.0.",
  "Offline sending is a BETA for test networks and has not had a security review by a third party yet.\n\n• Test coins only. Mainnet is switched off here.\n• Even later, use small amounts only until a security review by a third party exists.\n• You alone are responsible for the signer, its recovery words and its PIN.\n• The software is provided \"as is\", without warranty of any kind. To the extent permitted by law, the authors accept no liability for losses, including lost funds, caused by its use.\n• Open source under the Apache License 2.0."
 ],
 "disclaimerBodyMain": [
  "Offline senden ist eine BETA und hatte noch keine Sicherheitsprüfung durch Dritte.\n\n• Mainnet = ECHTES Geld. Nur kleine Beträge, die du zu verlieren bereit bist.\n• Du allein bist für deine 12 Wiederherstellungswörter und das Passwort des PC-Signers verantwortlich. Gehen sie verloren, kann niemand den Schlüssel wiederherstellen.\n• Die Software wird „wie sie ist“ ohne jede Gewährleistung bereitgestellt. Soweit gesetzlich zulässig, wird keine Haftung für Verluste übernommen.\n• Prüfe Betrag, Empfänger und Prüfwörter immer auf dem Signer.",
  "Offline sending is a BETA and has not had a security review by a third party yet.\n\n• Mainnet = REAL money. Use only small amounts you can afford to lose.\n• You alone are responsible for your 12 recovery words and the password of the PC signer. If you lose them, nobody can restore the key.\n• The software is provided \"as is\", without warranty of any kind. To the extent permitted by law, no liability is accepted for losses.\n• Always check amount, recipient and the words on the signer."
 ],
 "disclaimerShort": [
  "Beta für Testnetze. Noch keine Sicherheitsprüfung durch Dritte. Nur Test-Coins. Bereitstellung „wie sie ist“ ohne Gewährleistung; keine Haftung für Verluste.",
  "Beta for test networks. No security review by a third party yet. Use test coins only. Provided \"as is\", without warranty; no liability for losses."
 ],
 "disclaimerShortMain": [
  "Beta, Mainnet = echtes Geld. Noch keine Sicherheitsprüfung durch Dritte. Nur kleine Beträge. Bereitstellung „wie sie ist“ ohne Gewährleistung; keine Haftung für Verluste.",
  "Beta, mainnet = real money. No security review by a third party yet. Small amounts only. Provided \"as is\", without warranty; no liability for losses."
 ],
 "disclaimerAccept": [
  "Ich habe das gelesen und verstanden",
  "I have read and understood this"
 ],
 "mainnetOff": [
  "Offline senden ist in dieser Beta nur im Testnet möglich. Wähle auf dem Startbildschirm TESTNET.",
  "Offline sending is available on testnet only in this beta. Choose TESTNET on the start screen."
 ],
 "back": [
  "Zurück",
  "Back"
 ],
 "close": [
  "Schließen",
  "Close"
 ],
 "signers": [
  "SIGNER",
  "SIGNERS"
 ],
 "noSigners": [
  "Noch kein Signer gekoppelt.",
  "No signer paired yet."
 ],
 "addSigner": [
  "Signer hinzufügen",
  "Add signer"
 ],
 "pairTitle": [
  "Signer koppeln",
  "Pair a signer"
 ],
 "pairBody": [
  "Öffne auf dem Signer „Mit der Wallet koppeln“ und halte die Kamera auf den animierten QR-Code. Er enthält nur öffentliche Adressen.",
  "On the signer open “Pair with your wallet” and point the camera at its animated QR code. It contains only public addresses."
 ],
 "scanPart": [
  "Teil {a} von {b}",
  "Part {a} of {b}"
 ],
 "scanWaiting": [
  "Warte auf den ersten Teil …",
  "Waiting for the first part…"
 ],
 "scanHint": [
  "Code groß ins Feld halten. Alle Teile werden automatisch gesammelt.",
  "Fill the frame with the code. All parts are collected automatically."
 ],
 "cameraNeeded": [
  "Kamera-Berechtigung nötig",
  "Camera permission required"
 ],
 "setFp": [
  "PRÜFWÖRTER DES SIGNERS – müssen mit dem Signer-Bildschirm übereinstimmen",
  "SIGNER FINGERPRINT – must match the signer screen"
 ],
 "setFpHint": [
  "Stimmen sie nicht überein: abbrechen.",
  "If they differ: cancel."
 ],
 "firstAddr": [
  "Erste Empfangsadresse",
  "First receive address"
 ],
 "nameLabel": [
  "Name",
  "Name"
 ],
 "namePh": [
  "z. B. Altes Handy",
  "e.g. Old phone"
 ],
 "confirmPair": [
  "Stimmt – Signer koppeln",
  "They match – pair signer"
 ],
 "cancel": [
  "Abbrechen",
  "Cancel"
 ],
 "paired": [
  "Signer gekoppelt.",
  "Signer paired."
 ],
 "balance": [
  "SALDO",
  "BALANCE"
 ],
 "refresh": [
  "Aktualisieren",
  "Refresh"
 ],
 "loading": [
  "Lade …",
  "Loading…"
 ],
 "balanceUnknown": [
  "Saldo unbekannt",
  "Balance unknown"
 ],
 "receiveTitle": [
  "Empfangen (Testnet)",
  "Receive (testnet)"
 ],
 "receiveTitleMain": [
  "Empfangen (Mainnet)",
  "Receive (mainnet)"
 ],
 "receiveRotate": [
  "Neue Adresse für jede Zahlung – alte Adressen bleiben gültig.",
  "New address for each payment – old addresses stay valid."
 ],
 "receiveExhausted": [
  "Alle Empfangsadressen dieses Signers sind benutzt. Diese Adresse funktioniert weiter. Für neue Adressen den Signer neu koppeln.",
  "All receive addresses of this signer are used. This address still works. Pair the signer again to get new addresses."
 ],
 "receiveHint": [
  "Diese Adresse gehört dem Signer. Hierhin Test-Coins senden.",
  "This address belongs to the signer. Send test coins here."
 ],
 "receiveHintMain": [
  "Diese Adresse gehört dem Signer. Sende zuerst nur einen kleinen Testbetrag.",
  "This address belongs to the signer. First send only a small test amount."
 ],
 "sendOffline": [
  "Offline senden",
  "Send offline"
 ],
 "unpair": [
  "Signer entfernen",
  "Remove signer"
 ],
 "unpairConfirm": [
  "Wirklich entfernen? Der Signer behält seinen Schlüssel; nur diese Kopplung wird gelöscht.",
  "Really remove? The signer keeps its key; only this pairing is deleted."
 ],
 "yesRemove": [
  "Ja, entfernen",
  "Yes, remove"
 ],
 "to": [
  "EMPFÄNGER (TESTNET-ADRESSE)",
  "RECIPIENT (TESTNET ADDRESS)"
 ],
 "toMain": [
  "EMPFÄNGER (MAINNET-ADRESSE)",
  "RECIPIENT (MAINNET ADDRESS)"
 ],
 "amount": [
  "BETRAG (BSV)",
  "AMOUNT (BSV)"
 ],
 "scan": [
  "Scannen",
  "Scan"
 ],
 "prepare": [
  "Zahlungsanfrage erstellen",
  "Create payment request"
 ],
 "badAddress": [
  "Das ist keine gültige Testnet-Adresse.",
  "That is not a valid testnet address."
 ],
 "badAddressMain": [
  "Das ist keine gültige Mainnet-Adresse.",
  "That is not a valid mainnet address."
 ],
 "badAmount": [
  "Ungültiger Betrag.",
  "Invalid amount."
 ],
 "betaLimit": [
  "Beta-Grenze: höchstens {max} BSV pro Zahlung.",
  "Beta limit: at most {max} BSV per payment."
 ],
 "showTitle": [
  "Auf dem Signer scannen",
  "Scan with the signer"
 ],
 "showBody": [
  "Am Signer tippe „Unsignierte Anfrage scannen“ und halte ihn vor diesen animierten QR-Code. Prüfe dort Betrag, Empfänger und die Prüfwörter. Erst wenn alles stimmt, bestätige am Signer mit „Zum Signieren halten“.",
  "On the signer tap “Scan unsigned request” and hold it in front of this animated QR code. Check amount, recipient and the words there. Only when everything matches, confirm on the signer with “Hold to sign”."
 ],
 "payFp": [
  "ZAHLUNGS-PRÜFWÖRTER – müssen mit dem Signer übereinstimmen",
  "PAYMENT FINGERPRINT – must match the signer"
 ],
 "qrPart": [
  "Teil {a} von {b}",
  "Part {a} of {b}"
 ],
 "youSend": [
  "DU SENDEST",
  "YOU SEND"
 ],
 "fee": [
  "Gebühr",
  "Fee"
 ],
 "change": [
  "Wechselgeld zurück an den Signer",
  "Change back to the signer"
 ],
 "scanAnswer": [
  "Signierte Antwort scannen",
  "Scan signed answer"
 ],
 "answerTitle": [
  "Signierte Antwort scannen",
  "Scan the signed answer"
 ],
 "answerBody": [
  "Der Signer zeigt nach der Bestätigung „Signierte Transaktion“ als animierten QR-Code. Halte die Kamera darauf. Die Wallet prüft Signatur, Beträge und Empfänger, bevor sie sendet.",
  "After you approve, the signer shows “Signed transaction” as an animated QR code. Point the camera at it. The wallet checks signature, amounts and recipient before it broadcasts."
 ],
 "checking": [
  "Prüfe Signatur …",
  "Checking signature…"
 ],
 "doneTitle": [
  "Gesendet",
  "Broadcast"
 ],
 "doneBody": [
  "Die signierte Zahlung wurde an das Netzwerk gesendet.",
  "The signed payment was sent to the network."
 ],
 "txid": [
  "Transaktions-ID",
  "Transaction ID"
 ],
 "open": [
  "OFFENE ZAHLUNGEN",
  "OPEN PAYMENTS"
 ],
 "openHint": [
  "Warten auf die signierte Antwort",
  "Waiting for the signed answer"
 ],
 "expires": [
  "läuft ab in {h} h",
  "expires in {h} h"
 ],
 "expired": [
  "abgelaufen",
  "expired"
 ],
 "sentWaiting": [
  "gesendet – Netzwerk-Antwort unklar, nochmal scannen",
  "sent – network answer unclear, scan again"
 ],
 "discard": [
  "Verwerfen",
  "Discard"
 ],
 "discardSent": [
  "Trotzdem verwerfen (die Zahlung kann noch bestätigt werden)",
  "Discard anyway (the payment may still confirm)"
 ],
 "resetData": [
  "Offline-Daten zurücksetzen",
  "Reset offline data"
 ],
 "resetHint": [
  "Gespeicherte Offline-Daten sind unlesbar. Zurücksetzen löscht nur Kopplungen und offene Anfragen – keine Coins, keinen Schlüssel.",
  "Stored offline data is unreadable. Resetting only deletes pairings and open requests – no coins, no key."
 ],
 "fpNote": [
  "Die Prüfwörter sind ein Abgleich gegen Versehen, kein Echtheitsbeweis. Entscheidend ist die Prüfung von Betrag und Empfänger auf dem Signer.",
  "The words are a check against accidents, not proof of authenticity. What matters is checking amount and recipient on the signer."
 ],
 "e_BAD_QR": [
  "Dieser QR-Code gehört nicht zum Kallubi Signer.",
  "This QR code does not belong to the Kallubi Signer."
 ],
 "e_PRIVATE_MATERIAL": [
  "Dieser QR-Code enthält geheime Schlüsseldaten. Kopplung abgelehnt – zeige ihn niemandem und koppel nur mit dem Kopplungs-Code des Signers.",
  "This QR code contains secret key data. Pairing refused – do not show it to anyone and pair only with the signer's pairing code."
 ],
 "e_BAD_KEY": [
  "Der Kopplungs-Code enthält keinen gültigen öffentlichen Schlüssel. Nochmal scannen.",
  "The pairing code does not contain a valid public key. Scan again."
 ],
 "e_BAD_CHECKSUM": [
  "QR-Teil beschädigt (falsch gelesen?). Nochmal scannen.",
  "QR part damaged (misread?). Scan again."
 ],
 "e_WRONG_SESSION": [
  "Dieser QR-Teil gehört zu einer anderen Nachricht. Es wird neu begonnen.",
  "This QR part belongs to a different message. Starting over."
 ],
 "e_WRONG_TYPE": [
  "Das ist nicht der erwartete QR-Code.",
  "That is not the expected QR code."
 ],
 "e_MAINNET_DISABLED": [
  "Mainnet ist in dieser Beta abgeschaltet.",
  "Mainnet is switched off in this beta."
 ],
 "e_MAINNET_ADDRESS": [
  "Das ist eine Mainnet-Adresse. Hier nur Testnet.",
  "That is a mainnet address. Testnet only here."
 ],
 "e_WRONG_NETWORK_ADDRESS": [
  "Das ist eine Testnet-Adresse. Dieser Signer arbeitet im Mainnet.",
  "That is a testnet address. This signer works on mainnet."
 ],
 "e_MAINNET_REFUSED": [
  "Mainnet ist in dieser Version abgeschaltet.",
  "Mainnet is switched off in this version."
 ],
 "e_REGTEST_UNSUPPORTED": [
  "Dieser Signer ist für ein Entwickler-Testnetz (Regtest) und wird nicht unterstützt.",
  "This signer is for a developer test network (regtest) and is not supported."
 ],
 "e_NET_MISMATCH": [
  "Netz passt nicht: Der Signer und diese Wallet müssen im selben Netz (Testnet oder Mainnet) arbeiten. Nichts wurde gesendet.",
  "Network mismatch: the signer and this wallet must use the same network (testnet or mainnet). Nothing was sent."
 ],
 "e_BAD_ADDRESS": [
  "Das ist keine gültige Testnet-Adresse.",
  "That is not a valid testnet address."
 ],
 "e_INSUFFICIENT": [
  "Guthaben reicht nicht für Betrag plus Gebühr.",
  "Not enough funds for amount plus fee."
 ],
 "e_TOO_LARGE": [
  "Zu viele Eingänge für einen QR-Code. Sende einen kleineren Betrag.",
  "Too many inputs for one QR code. Send a smaller amount."
 ],
 "e_NO_CHANGE_ADDRESS": [
  "Alle Wechselgeld-Adressen sind benutzt. Koppele den Signer neu.",
  "All change addresses are used. Pair the signer again."
 ],
 "e_CHANGE_TOO_SMALL": [
  "Ohne Wechselgeld darf die Gebühr höchstens 54 sats über der normalen Gebühr liegen. Wähle die normale Gebühr oder einen etwas kleineren Betrag, dann gibt es Wechselgeld. Nichts wurde gesendet.",
  "Without change, the fee may be at most 54 sats above the normal fee. Choose the normal fee or a slightly smaller amount so there is change. Nothing was sent."
 ],
 "e_DUST_OUTPUT": [
  "Ein Betrag liegt unter 55 sats (Staub). Der Signer lehnt das ab. Nichts wurde gesendet.",
  "An amount is below 55 sats (dust). The signer refuses this. Nothing was sent."
 ],
 "e_DUST_CHANGE": [
  "Das Wechselgeld läge unter 55 sats (Staub). Der Signer lehnt das ab. Nichts wurde gesendet.",
  "The change would be below 55 sats (dust). The signer refuses this. Nothing was sent."
 ],
 "e_MISSING_CHANGE": [
  "Wechselgeld fehlt: 55 sats oder mehr würden ohne Rückgabe an die Gebühr gehen. Der Signer lehnt das ab. Nichts wurde gesendet.",
  "Change is missing: 55 sats or more would go to the fee instead of coming back to you. The signer refuses this. Nothing was sent."
 ],
 "e_UNKNOWN_REQUEST": [
  "Zu dieser Antwort gibt es keine offene Zahlung (abgelaufen oder verworfen).",
  "No open payment belongs to this answer (expired or discarded)."
 ],
 "e_ALREADY_DONE": [
  "Diese Antwort wurde schon verwendet.",
  "This answer was already used."
 ],
 "e_EXPIRED": [
  "Die Zahlungsanfrage ist abgelaufen. Erstelle sie neu.",
  "The payment request expired. Create it again."
 ],
 "e_BAD_SIGNATURE": [
  "Die Signatur ist ungültig. Es wurde NICHTS gesendet.",
  "The signature is invalid. NOTHING was sent."
 ],
 "e_BAD_RESPONSE": [
  "Die Antwort passt nicht zur Anfrage. Es wurde NICHTS gesendet.",
  "The answer does not match the request. NOTHING was sent."
 ],
 "e_INTENT_MISMATCH": [
  "Die Anfrage weicht von der Eingabe ab. Es wurde NICHTS gesendet.",
  "The request differs from what you entered. NOTHING was sent."
 ],
 "e_BROADCAST_MISMATCH": [
  "Das Netzwerk meldet eine andere Transaktions-ID. Bitte im Verlauf prüfen.",
  "The network reports a different transaction ID. Please check the history."
 ],
 "e_STORE_CORRUPT": [
  "Gespeicherte Offline-Daten sind unlesbar.",
  "Stored offline data is unreadable."
 ],
 "e_STORE_FAILED": [
  "Speichern fehlgeschlagen. Es wurde nichts angezeigt oder gesendet.",
  "Saving failed. Nothing was shown or sent."
 ],
 "e_TOO_MANY": [
  "Es können höchstens 5 Signer gekoppelt werden.",
  "At most 5 signers can be paired."
 ],
 "e_BROADCASTING": [
  "Diese Zahlung wurde schon gesendet; sie kann nur erzwungen verworfen werden.",
  "This payment was already sent; it can only be discarded by force."
 ],
 "feeT": [
  "Netzwerkgebühr",
  "Network fee"
 ],
 "feeAuto": [
  "Automatisch (empfohlen)",
  "Automatic (recommended)"
 ],
 "feeCustom": [
  "Eigene Gebühr",
  "Custom fee"
 ],
 "feeRate": [
  "Gebührensatz (sat/kB)",
  "Fee rate (sat/kB)"
 ],
 "feeAutoHint": [
  "110 sat/kB (Mindestsatz der Miner + 10 %), mindestens 50 sats. Die genaue Gebühr siehst du im nächsten Schritt.",
  "110 sat/kB (miners' minimum + 10 %), at least 50 sats. You see the exact fee in the next step."
 ],
 "feeCustomHint": [
  "Ganze Zahl von 100 bis 1000 sat/kB. Unter 100 nimmt das Netz die Zahlung nicht an; mehr als das Zehnfache der normalen Gebühr lehnen Wallet und Signer zum Schutz ab. Die genaue Gebühr siehst du im nächsten Schritt.",
  "Whole number from 100 to 1000 sat/kB. Below 100 the network does not accept the payment; wallet and signer refuse more than ten times the normal fee for your protection. You see the exact fee in the next step."
 ],
 "feeBad": [
  "Eigene Gebühr: bitte eine ganze Zahl von 100 bis 1000 sat/kB eingeben.",
  "Custom fee: please enter a whole number from 100 to 1000 sat/kB."
 ],
 "e_FEE_CAP": [
  "Die Gebühr liegt über der Obergrenze der Wallet. Es wurde NICHTS gesendet.",
  "The fee is above the wallet limit. NOTHING was sent."
 ],
 "e_FEE_LOW": [
  "Die Gebühr ist zu niedrig für das Netzwerk. Es wurde NICHTS gesendet.",
  "The fee is too low for the network. NOTHING was sent."
 ],
 "e_BROADCAST_UNCLEAR": [
  "Unklar, ob die Zahlung angekommen ist. Sie bleibt unter „Offene Zahlungen“: später dieselbe Antwort erneut scannen (dieselbe Transaktion wird nie doppelt gesendet).",
  "Unclear whether the payment arrived. It stays under “Open payments”: scan the same answer again later (the same transaction is never sent twice)."
 ],
 "e_NET": [
  "Keine Verbindung zum Datendienst oder unklare Antwort. Nichts wurde gesendet oder geändert.",
  "No connection to the data service or an unclear answer. Nothing was sent or changed."
 ],
 "e_BAD_FORMAT": [
  "Dieser QR-Code ist ungültig oder beschädigt. Nichts wurde geändert.",
  "This QR code is invalid or damaged. Nothing was changed."
 ],
 "e_BAD_VERSION": [
  "Dieser QR-Code stammt von einer anderen (älteren oder neueren) Protokollversion. Aktualisiere Wallet und Signer auf denselben Stand.",
  "This QR code uses a different (older or newer) protocol version. Update wallet and signer to the same version."
 ],
 "e_BAD_NETWORK": [
  "Unbekanntes Netz im QR-Code. Nichts wurde geändert.",
  "Unknown network in the QR code. Nothing was changed."
 ],
 "e_BAD_TX": [
  "Die Transaktion im QR-Code ist ungültig. Nichts wurde gesendet.",
  "The transaction in the QR code is invalid. Nothing was sent."
 ],
 "e_NON_CANONICAL": [
  "Dieser QR-Code ist nicht in der erlaubten Form. Nichts wurde geändert.",
  "This QR code is not in the allowed form. Nothing was changed."
 ],
 "e_TRUNCATED": [
  "Dieser QR-Code ist unvollständig. Nichts wurde geändert.",
  "This QR code is incomplete. Nothing was changed."
 ],
 "e_BAD_HEX": [
  "Gespeicherte Daten sind beschädigt. Nichts wurde gesendet.",
  "Stored data is damaged. Nothing was sent."
 ],
 "e_BAD_BUILD": [
  "Die Zahlung konnte so nicht gebaut werden (Betrag, Gebühr oder Coins prüfen). Nichts wurde gesendet.",
  "The payment cannot be built like this (check amount, fee or coins). Nothing was sent."
 ],
 "e_CHAIN_UNCLEAR": [
  "Unklare Antwort des Datendienstes. Nichts wurde gesendet oder geändert.",
  "Unclear answer from the data service. Nothing was sent or changed."
 ],
 "e_NO_SIGNER": [
  "Der Signer dieser Zahlung ist nicht mehr gekoppelt.",
  "The signer of this payment is no longer paired."
 ],
 "e_INCOMPLETE": [
  "Es fehlen noch Teile des QR-Codes.",
  "Parts of the QR code are still missing."
 ],
 "e_NO_RANDOM": [
  "Dieses Gerät hat keinen sicheren Zufallsgenerator. Aus Sicherheitsgründen wurde nichts gebaut.",
  "This device has no secure random generator. For safety nothing was built."
 ],
 "e_INTERNAL": [
  "Interner Fehler. Nichts wurde gesendet.",
  "Internal error. Nothing was sent."
 ],
 "e_UTXO_MISMATCH": [
  "Der Datendienst hat falsche Coin-Daten geliefert (Betrag oder Adresse passt nicht zur echten Transaktion). Aus Sicherheitsgründen wurde nichts vorbereitet und nichts gesendet. Versuche es später noch einmal.",
  "The data service returned wrong coin data (amount or address does not match the real transaction). For safety nothing was prepared and nothing was sent. Try again later."
 ],
 "e_DUST_AMOUNT": [
  "Der Betrag ist zu klein: mindestens 55 sats (0.00000055 BSV).",
  "The amount is too small: at least 55 sats (0.00000055 BSV)."
 ],
 "e_FEE_TOO_HIGH": [
  "Die Gebühr wäre mehr als 10-mal so hoch wie normal. Aus Sicherheitsgründen wurde nichts vorbereitet.",
  "The fee would be more than 10 times the normal fee. For safety nothing was prepared."
 ],
 "e_OTHER": [
  "Fehler: {m}",
  "Error: {m}"
 ],
 "introMain": [
  "Dein Schlüssel bleibt auf einem PC ohne Internet (PC-Signer „Kallubi Sign“, Schlüssel mit Passwort verschlüsselt). Diese Wallet kennt nur öffentliche Adressen: Sie zeigt den Saldo, baut eine Zahlung als QR-Code oder Datei, du prüfst und signierst sie am PC-Signer, und die Wallet sendet die signierte Zahlung.",
  "Your key stays on a PC without internet (PC signer “Kallubi Sign”, key encrypted with a password). This wallet only knows public addresses: it shows the balance, builds a payment as a QR code or file, you check and sign it on the PC signer, and the wallet broadcasts the signed payment."
 ],
 "pairBodyMain": [
  "Starte am PC-Signer „kallubi-sign offline pair“ und halte die Kamera auf die QR-Codes auf seinem Bildschirm (Desktop: oder die gespeicherten PNG-Bilder wählen). Sie enthalten nur öffentliche Adressen.",
  "On the PC signer run “kallubi-sign offline pair” and point the camera at the QR codes on its screen (Desktop: or choose the saved PNG images). They contain only public addresses."
 ],
 "namePhMain": [
  "z. B. PC-Signer",
  "e.g. PC signer"
 ],
 "showBodyMain": [
  "Tippe „Anfrage als Datei speichern“ (z. B. auf einen USB-Stick) und öffne sie am PC-Signer mit „kallubi-sign offline sign <Datei>“. Prüfe dort Betrag, Empfänger und die Prüfwörter. Erst wenn alles stimmt, tippe dort „ja“ und dein Passwort.",
  "Tap “Save request as file” (e.g. to a USB stick) and open it on the PC signer with “kallubi-sign offline sign <file>”. Check amount, recipient and the words there. Only when everything matches, type “yes” and your password there."
 ],
 "answerBodyMain": [
  "Der PC-Signer zeigt nach dem Signieren die Antwort als QR-Codes (und speichert sie als PNG-Bilder). Halte die Kamera darauf. Die Wallet prüft Signatur, Beträge und Empfänger noch einmal selbst, bevor sie sendet.",
  "After signing, the PC signer shows the answer as QR codes (and saves them as PNG images). Point the camera at them. The wallet checks signature, amounts and recipient again itself before it broadcasts."
 ],
 "saveRequest": [
  "Anfrage als Datei speichern",
  "Save request as file"
 ],
 "saveRequestDone": [
  "Gespeichert: {name} – enthält nur öffentliche Daten (keinen Schlüssel).",
  "Saved: {name} – contains only public data (no key)."
 ],
 "saveRequestFail": [
  "Speichern nicht möglich. Bitte einen anderen Ordner wählen.",
  "Could not save. Please choose another folder."
 ]
})
