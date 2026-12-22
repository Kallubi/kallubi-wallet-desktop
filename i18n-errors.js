'use strict'
/* r3: Fehlermeldungen aus dem Hauptprozess (gemischt Deutsch/Englisch) in die gewählte UI-Sprache übersetzen.
   Nur Anzeige – der Hauptprozess und seine Meldungen bleiben unverändert. Unbekannte Meldungen werden
   unverändert angezeigt. Platzhalter $1, $2 … = Teile aus der Originalmeldung; sie werden selbst
   übersetzt, wenn sie einer bekannten Meldung entsprechen (kein Sprachmix im Grund, z. B. „Saldo:“). */
var ERR_MAP = [
  [/^Locked$/, 'Wallet ist gesperrt – bitte neu entsperren', 'Wallet is locked – please unlock again'],
  // r5: neue Codes aus dem Hauptprozess
  // r7: verschlüsselte Nutzerdaten (Adressbuch, zuletzt verwendet, Kauf-Verlauf)
  [/^USERDATA_IO$/, 'Adressbuch/Verlauf konnten nicht gelesen oder gespeichert werden (Datei/Rechte). Es wurde nichts überschrieben.', 'Address book/history could not be read or saved (file/permissions). Nothing was overwritten.'],
  [/^USERDATA_VERIFY$/, 'Die Rück-Prüfung beim Speichern ist fehlgeschlagen. Die alte Datei ist unberührt.', 'The check after saving failed. The old file is untouched.'],
  [/^USERDATA_TOO_BIG$/, 'Zu viele Daten für Adressbuch/Verlauf.', 'Too much data for address book/history.'],
  [/^USERDATA_(CORRUPT|INVALID|ID|KEY)$/, 'Adressbuch/Verlauf sind beschädigt oder ungültig. Es wurde nichts überschrieben.', 'Address book/history are damaged or invalid. Nothing was overwritten.'],
  [/^SEED_EMPTY$/, 'Bitte zuerst deine Wiederherstellungs-Wörter eingeben', 'Please enter your recovery words first'],
  [/^SEED_COUNT$/, 'Falsche Anzahl Wörter – erlaubt sind 12, 15, 18, 21 oder 24', 'Wrong number of words – allowed are 12, 15, 18, 21 or 24'],
  [/^SEED_UNKNOWN$/, 'Mindestens ein Wort steht nicht in der BIP39-Wortliste – bitte Schreibweise prüfen', 'At least one word is not in the BIP39 word list – please check the spelling'],
  [/^SEED_CHECKSUM$/, 'Die Wörter passen nicht zusammen (Prüfsumme falsch) – Reihenfolge und Schreibweise prüfen', 'The words do not fit together (checksum wrong) – check order and spelling'],
  [/^SEED_ELECTRUM$/, 'Das ist ein Electrum-SegWit- oder 2FA-Seed – den gibt es bei BSV nicht (siehe Hinweis oben)', 'This is an Electrum SegWit or 2FA seed – BSV does not have those (see the note above)'],
  // r23: ElectrumSV-Standard-Seeds
  [/^SEED_ELECTRUM_NOT_HERE$/, 'Ein ElectrumSV-Seed kann nur über „Wiederherstellen“ geöffnet werden, nicht hier', 'An ElectrumSV seed can only be opened via “Restore”, not here'],
  [/^SEED_NOT_ELECTRUM$/, 'Das ist kein ElectrumSV-Seed – bitte eine andere Wallet-Art wählen', 'This is not an ElectrumSV seed – please choose another wallet type'],
  [/^SCAN_CANCELLED$/, 'Suche abgebrochen', 'Search cancelled'],
  // r22 (Wiederherstellung 29.11.): gleiche Texte wie Android src/i18n/errors.ts
  [/^RATE_LIMITED$/, 'Der Datendienst meldet zu viele Anfragen (Limit). Es ist nichts verloren – bitte in einer Minute noch einmal suchen.', 'The data service reports too many requests (limit). Nothing is lost – please search again in a minute.'],
  [/^PASSPHRASE_EDGE_SPACE$/, 'Die Passphrase darf nicht mit einem Leerzeichen beginnen oder enden.', 'The passphrase must not start or end with a space.'],
  [/^WALLET_EXISTS: (.*)$/, 'Diese Wallet ist schon vorhanden: „$1“', 'This wallet already exists: “$1”'],
  [/^NAME_MISSING$/, 'Bitte einen Namen für die Wallet eingeben', 'Please enter a name for the wallet'],
  [/^PASSWORD_MISSING$/, 'Bitte ein Passwort eingeben', 'Please enter a password'],
  [/^IMPORT_FORMAT$/, 'Datei ist keine gültige Kallubi-Sicherung', 'File is not a valid Kallubi backup'],
  [/^IMPORT_NETWORK: (\w+)$/, 'Diese Sicherung gehört ins andere Netz ($1) – oben das Netz umschalten', 'This backup belongs to the other network ($1) – switch the network at the top'],
  [/^WIF_NETWORK: (\w+)$/, 'Dieser Schlüssel gehört zum anderen Netz ($1) – oben das Netz umschalten oder den passenden Schlüssel verwenden', 'This key belongs to the other network ($1) – switch the network at the top or use the matching key'],
  [/^IMPORT_NOT_JSON$/, 'Bitte eine .json-Datei wählen', 'Please choose a .json file'],
  [/^IMPORT_TOO_BIG$/, 'Datei ist zu groß für eine Wallet-Sicherung', 'File is too large for a wallet backup'],
  [/^TL_AMOUNT$/, 'Bitte einen gültigen Betrag eingeben: mind. 0,00001 BSV (1.000 sats).', 'Please enter a valid amount: at least 0.00001 BSV (1,000 sats).'], // R3: Texte wie Android
  [/^TL_DURATION$/, 'Bitte Datum und Uhrzeit wählen, die mindestens eine Minute und höchstens 20 Jahre in der Zukunft liegen.', 'Please pick a date and time between one minute and 20 years in the future.'],
  [/^TL_GOAL$/, 'Das Sparziel muss mindestens so hoch sein wie der Betrag.', 'The savings goal must be at least as high as the amount.'],
  [/^TL_CLOSED$/, 'Dieser Tresor ist schon freigegeben.', 'This vault has already been released.'],
  [/^TL_TOO_MUCH$/, 'So viel ist gerade nicht frei verfügbar.', 'That much is not freely available right now.'],
  [/^TL_BALANCE_UNKNOWN: (.*)$/, 'Saldo gerade unbekannt – bitte „Aktualisieren“ und erneut versuchen. Grund: $1', 'Balance unknown right now – please refresh and try again. Reason: $1'],
  [/^TL_BALANCE_UNKNOWN$/, 'Saldo gerade unbekannt – bitte „Aktualisieren“ und erneut versuchen', 'Balance unknown right now – please refresh and try again'],
  [/^TL_NOT_EXPIRED$/, 'Der Tresor ist noch gesperrt.', 'The vault is still locked.'],
  [/^SEND_CANCELLED$/, 'Senden abgebrochen – es wurde nichts gesendet', 'Send cancelled – nothing was sent'],
  [/^BROADCAST_UNCLEAR (\w+)$/, 'Status unklar: Die Verbindung brach ab. Die Zahlung ist evtl. schon unterwegs (txid $1). Bitte NICHT nochmal senden – erst den Verlauf/Explorer in 1–2 Minuten prüfen.', 'Status unclear: the connection dropped. The payment may already be on its way (txid $1). Do NOT send again – check the history/explorer in 1–2 minutes first.'],
  [/^QR_TOO_BIG$|^QR_BAD_DATA$/, 'Bild konnte nicht gelesen werden', 'Image could not be read'],
  [/^COPY_EMPTY$/, 'Nichts zum Kopieren', 'Nothing to copy'],
  [/^Locked (\d+)s$/, 'Gesperrt (zu viele Fehlversuche) – bitte $T1 warten', 'Locked (too many wrong tries) – please wait $T1'],
  [/^Too many tries — wait (\d+)s$/, 'Zu viele Fehlversuche – bitte $T1 warten. Die Wartezeit wächst mit jedem weiteren Fehlversuch.', 'Too many wrong tries – please wait $T1. The wait grows with every further wrong try.'],
  [/^Too many tries/, 'Zu viele Versuche – bitte warten', 'Too many tries – please wait'],
  [/^Antwort zu groß$/, 'Die Antwort des Servers war zu groß und wurde abgewiesen.', 'The server reply was too large and was rejected.'],
  [/^Gebaute Transaktion unlesbar/, 'Die gebaute Transaktion ist unlesbar – Senden abgebrochen. Es wurde nichts gesendet.', 'The built transaction is unreadable – sending aborted. Nothing was sent.'],
  [/^Signaturprüfung fehlgeschlagen \((.*)\)/, 'Die Signaturprüfung ist fehlgeschlagen ($1) – Senden abgebrochen. Es wurde nichts gesendet.', 'Signature check failed ($1) – sending aborted. Nothing was sent.'],
  [/^Gebaute Transaktion stimmt nicht mit der Bestätigung überein \((.*)\)/, 'Die signierte Transaktion stimmt nicht mit der Bestätigung überein ($1) – Senden abgebrochen. Es wurde nichts gesendet.', 'The signed transaction does not match the confirmation ($1) – sending aborted. Nothing was sent.'],
  // r8: Wechselgeld-Adressen (Kette …/1/i)
  [/^Schlüssel passt nicht zur Wallet-Adresse/, 'Der Schlüssel passt nicht zur Wallet-Adresse – Senden abgebrochen. Es wurde nichts gesendet.', 'The key does not match the wallet address – sending aborted. Nothing was sent.'],
  [/^Ein Empf\u00e4nger ist die eigene Wechselgeld-Adresse/, 'Ein Empfänger ist deine eigene Wechselgeld-Adresse – Senden abgebrochen. Es wurde nichts gesendet.', 'A recipient is your own change address – sending aborted. Nothing was sent.'],
  [/^Wechselgeld-Adressen aufgebraucht|^Keine unbenutzte Wechselgeld-Adresse/, 'Alle vorgesehenen Wechselgeld-Adressen dieser Wallet sind benutzt. Es wurde nichts gesendet – bitte das Guthaben mit „Alles senden“ in eine neue Wallet verschieben.', 'All planned change addresses of this wallet are used. Nothing was sent – please move the balance to a new wallet with “Send all”.'],
  [/^Wechselgeld-Z\u00e4hler nicht lesbar/, 'Der Wechselgeld-Zähler dieser Wallet ist nicht lesbar (Datei/Rechte) – Senden abgebrochen. Es wurde nichts gesendet.', 'This wallet’s change counter cannot be read (file/permissions) – sending aborted. Nothing was sent.'],
  [/^Verlauf der Wechselgeld-Adresse unbekannt|^Wechselgeld-Kette nicht gepr\u00fcft/, 'Die neue Wechselgeld-Adresse konnte nicht geprüft werden (Datendienst) – Senden abgebrochen. Es wurde nichts gesendet.', 'The new change address could not be checked (data service) – sending aborted. Nothing was sent.'],
  [/^Wechselgeld: Neuableitung fehlt|^Wechselgeld-Adresse (ung\u00fcltig|stimmt nicht)|^Wechselgeld-Ausgang fehlt|^Wechselgeld geht nicht an|^Unerwarteter Zusatz-Ausgang/, 'Das Wechselgeld der Transaktion ist nicht an deiner eigenen Wechselgeld-Adresse – Senden abgebrochen. Es wurde nichts gesendet.', 'The transaction’s change does not go to your own change address – sending aborted. Nothing was sent.'],
  [/^Broadcast unklar/, 'Status unklar: Die Verbindung brach ab. Bitte erst den Verlauf prüfen, bevor du erneut sendest.', 'Status unclear: the connection dropped. Please check the history before sending again.'],
  [/^SAVE_VERIFY_FAILED$/, 'Die Datei wurde nicht korrekt gespeichert (Rück-Prüfung fehlgeschlagen) und wurde wieder gelöscht. Bitte anderen Ort wählen und erneut exportieren.', 'The file was not saved correctly (read-back check failed) and was deleted. Please choose another location and export again.'],
  [/^RECORD_MISMATCH$/, 'Die gespeicherte Wallet-Datei passt nicht zu ihrem Schlüssel – sie wurde verändert oder ist beschädigt. Es wird nichts angezeigt oder gesendet. Bitte aus der Sicherung (Seed) wiederherstellen.', 'The stored wallet file does not match its key – it was changed or is damaged. Nothing is shown or sent. Please restore from your backup (seed).'],
  [/^INDEX_CORRUPT$/, 'Die Wallet-Liste ist beschädigt. Die Wallet-Dateien sind unberührt, es wird nichts überschrieben. Bitte nicht neu anlegen, sondern Support/Sicherung nutzen.', 'The wallet list is damaged. The wallet files are untouched and nothing is overwritten. Please do not create a new wallet; use your backup.'],
  [/^LOCKOUT_UNWRITABLE$/, 'Der Fehlversuch-Zähler lässt sich nicht speichern – aus Sicherheitsgründen wird kein Passwort geprüft. Bitte Speicherplatz/Rechte im Wallet-Ordner prüfen.', 'The wrong-try counter cannot be saved – for safety no password is checked. Please check disk space/permissions of the wallet folder.'],
  [/^Wrong password$/, 'Falsches Passwort', 'Wrong password'],
  [/^Wallet not found$/, 'Wallet nicht gefunden', 'Wallet not found'],
  [/^Wallet file not found$/, 'Wallet-Datei nicht gefunden', 'Wallet file not found'],
  [/^No address$/, 'Keine Adresse', 'No address'],
  [/^NETWORK_REQUIRED$/, 'Netz fehlt – bitte oben Mainnet oder Testnet wählen', 'Network missing – choose Mainnet or Testnet at the top'],
  [/^Invalid mnemonic$/, 'Ungültige Wörter (Seed) – bitte Schreibweise und Reihenfolge prüfen', 'Invalid recovery words – check spelling and order'],
  [/^mnemonic required$|^Seed fehlt$/, 'Seed fehlt', 'Seed missing'],
  [/^Password min\. (\d+)$/, 'Passwort: mindestens $1 Zeichen', 'Password: at least $1 characters'],
  // r6: neue Codes aus dem Hauptprozess (Festung)
  [/^IPC_INVALID$/, 'Ungültige Eingabe – bitte die Felder prüfen', 'Invalid input – please check the fields'],
  [/^CSV_INVALID$/, 'CSV-Export nicht möglich: Verlaufsdaten unvollständig – bitte aktualisieren und erneut versuchen.', 'CSV export not possible: history data incomplete – please refresh and try again.'],
  [/^COPY_SECRET_BLOCKED$/, 'Seed und Schlüssel werden aus Sicherheitsgründen nie kopiert', 'Seed and keys are never copied, for your safety'],
  [/^WRITE_VERIFY_FAILED$/, 'Die Wallet-Datei konnte nicht sicher gespeichert werden – es wurde nichts verändert. Bitte Speicherplatz/Rechte prüfen und erneut versuchen.', 'The wallet file could not be saved safely – nothing was changed. Please check disk space/permissions and try again.'],
  [/^IMPORT_MISMATCH$/, 'Die Datei passt nicht zu ihren eigenen Adressen (beschädigt oder verändert) – nichts wurde importiert', 'The file does not match its own addresses (damaged or altered) – nothing was imported'],
  [/^Unbekannter Pfad$/, 'Unbekannter Pfad (Vorlage)', 'Unknown path (template)'],
  [/^Eigene BSV-Adresse fehlt$/, 'Eigene BSV-Adresse fehlt', 'Your own BSV address is missing'],
  [/^Saldo konnte nicht vollständig geladen werden – bitte später erneut versuchen\.$/, 'Saldo konnte nicht vollständig geladen werden – bitte später erneut versuchen', 'Balance could not be fully loaded – please try again later'],
  [/^Missing name or password$/, 'Name oder Passwort fehlt', 'Missing name or password'],
  [/^Missing data$/, 'Daten fehlen', 'Missing data'],
  [/^Not a WIF or 64-char hex key$/, 'Kein gültiger WIF- oder 64-Zeichen-Hex-Schlüssel', 'Not a WIF or 64-character hex key'],
  [/^Empty key$/, 'Schlüssel ist leer', 'Key is empty'],
  [/^No seed in this wallet$/, 'Diese Wallet hat keinen Seed (nur Schlüssel)', 'This wallet has no seed (key only)'],
  [/^Unknown export format$/, 'Unbekanntes Dateiformat', 'Unknown file format'],
  [/^No file$/, 'Keine Datei gewählt', 'No file chosen'],
  [/^No lock$/, 'Sperre nicht gefunden', 'Lock not found'],
  [/^Invalid duration$/, 'Ungültige Dauer', 'Invalid duration'],
  [/^Invalid amount$/, 'Ungültiger Betrag', 'Invalid amount'],
  [/^Blocked URL$/, 'Link blockiert (nicht erlaubte Seite)', 'Link blocked (site not allowed)'],
  [/^Send: no recipients$/, 'Kein Empfänger angegeben', 'No recipient given'],
  [/^Keine ausgebbaren Münzen \(UTXOs\)/, 'Keine ausgebbaren Münzen (UTXOs) gefunden', 'No spendable coins (UTXOs) found'],
  [/^Keine UTXOs$/, 'Keine ausgebbaren Münzen (UTXOs)', 'No spendable coins (UTXOs)'],
  [/^Nicht genug ausgebbares Guthaben/, 'Nicht genug ausgebbares Guthaben – 1-sat-Münzen (Ordinals) werden nie ausgegeben', 'Not enough spendable funds – 1-sat coins (ordinals) are never spent'],
  [/^Guthaben reicht nicht/, 'Guthaben reicht nicht (inkl. Gebühr)', 'Not enough balance (incl. fee)'],
  [/^Zu wenig verfügbar \(gesperrt: (\d+) sats\)/, 'Zu wenig verfügbar (gesperrt: $1 sats)', 'Not enough available ($1 sats time-locked)'],
  [/^Saldo konnte nicht vollständig geladen werden[^()]*\((.*)\)\s*$/, 'Saldo konnte nicht vollständig geladen werden – bitte später erneut versuchen. ($1)', 'Balance could not be fully loaded – please try again later. ($1)'],
  [/^Saldo unbekannt/, 'Saldo unbekannt (Antwort unvollständig)', 'Balance unknown (incomplete response)'],
  [/^Verlauf unbekannt/, 'Verlauf unbekannt (Antwort unvollständig)', 'History unknown (incomplete response)'],
  [/^ADDR_MISSING$/, 'Bitte eine Empfänger-Adresse eingeben.', 'Please enter a recipient address.'],
  [/^ADDR_P2SH$/, 'Adressen mit „3…“ (P2SH) gibt es bei BSV nicht – bitte eine normale BSV-Adresse (beginnt mit 1) verwenden.', 'Addresses starting with “3…” (P2SH) are not used on BSV – please use a normal BSV address (starts with 1).'],
  [/^ADDR_FOREIGN: (.*)$/, 'Das ist keine BSV-Adresse (sieht nach $1 aus) – bitte eine BSV-Adresse eingeben.', 'This is not a BSV address (looks like $1) – please enter a BSV address.'],
  [/^Ungültige Empfänger-Adresse: (.*)$/, 'Ungültige Empfänger-Adresse: $1', 'Invalid recipient address: $1'],
  [/^Ungültiger Betrag für (.*)$/, 'Ungültiger Betrag für $1', 'Invalid amount for $1'],
  [/^Ungültige Adresse$/, 'Ungültige Adresse', 'Invalid address'],
  [/^Gesamtbetrag ungültig$/, 'Der Gesamtbetrag ist ungültig', 'The total amount is invalid'],
  [/^Zu viele Empfänger/, 'Zu viele Empfänger (max. 50)', 'Too many recipients (max. 50)'],
  [/^Gebührensatz zu niedrig \(min\. (\d+) sat\/kB\)/, 'Gebührensatz zu niedrig (min. $1 sat/kB)', 'Fee rate too low (min. $1 sat/kB)'],
  [/^Gebührensatz zu hoch \(max\. (\d+) sat\/kB\)/, 'Gebührensatz zu hoch (max. $1 sat/kB)', 'Fee rate too high (max. $1 sat/kB)'],
  [/^Ungültiger Gebührensatz$|^Ungültige Gebühr$/, 'Ungültige Gebühr', 'Invalid fee'],
  [/^Gebühr (\d+) sats über Obergrenze (\d+) sats/, 'Gebühr $1 sats über Obergrenze $2 sats – Senden abgebrochen', 'Fee $1 sats above limit $2 sats – send cancelled'],
  [/^Keine passende vorbereitete Transaktion/, 'Keine passende vorbereitete Transaktion – bitte erneut „Senden“', 'No matching prepared transaction – please press “Send” again'],
  [/^Wallet gewechselt/, 'Wallet gewechselt – bitte erneut „Senden“', 'Wallet changed – please press “Send” again'],
  [/^Bestätigung abgelaufen/, 'Bestätigung abgelaufen (2 Min.) – bitte erneut „Senden“', 'Confirmation expired (2 min) – please press “Send” again'],
  [/^Broadcast fehlgeschlagen: (.*)$/, 'Senden fehlgeschlagen: $1', 'Broadcast failed: $1'],
  [/^Broadcast: .*fremde txid.*: (\w+)$/, 'Server meldet eine andere txid – bitte im Explorer prüfen: $1', 'Server reported a different txid – please check in the explorer: $1'],
  [/^Node-Broadcast HTTP (\d+)/, 'Node-Senden: HTTP $1', 'Node broadcast: HTTP $1'],
  [/^Node-Broadcast: Antwort unklar/, 'Node-Senden: Antwort unklar', 'Node broadcast: unclear response'],
  [/^Node-Broadcast: fremde txid/, 'Node-Senden: fremde txid – bitte im Verlauf prüfen', 'Node broadcast: unexpected txid – please check the history'],
  [/^Kallubi-Server-URL nicht erlaubt$/, 'Server-Adresse nicht erlaubt', 'Server address not allowed'],
  [/^Kallubi-Datenquelle ist nur Mainnet$/, 'Eigene Datenquelle nur im Mainnet', 'Own data source is mainnet only'],
  [/^Zeitüberschreitung bei der Netzwerkanfrage/, 'Zeitüberschreitung bei der Netzwerkanfrage', 'Network request timed out'],
  [/^Netzwerkfehler: (.*)$/, 'Netzwerkfehler: $1', 'Network error: $1'],
  // Nachtrag 8: technische Verbindungs-Gründe (Node/Chromium) sprachrein statt „fetch failed“ im deutschen Text. Zertifikatsfehler bleiben bewusst roh sichtbar.
  [/^(fetch failed|Failed to fetch|.*\b(ENOTFOUND|EAI_AGAIN|ECONNREFUSED|ECONNRESET|ETIMEDOUT|ENETUNREACH|EHOSTUNREACH)\b.*|net::ERR_(INTERNET_DISCONNECTED|NAME_NOT_RESOLVED|CONNECTION_REFUSED|CONNECTION_RESET|CONNECTION_CLOSED|CONNECTION_TIMED_OUT|TIMED_OUT|NETWORK_CHANGED|ADDRESS_UNREACHABLE|NETWORK_ACCESS_DENIED)\b.*)$/, 'keine Verbindung – bitte Internet prüfen und erneut versuchen', 'no connection – please check your internet and try again'],
  [/^HTTP 429/, 'Datendienst-Limit – bitte kurz warten (HTTP 429)', 'Data service rate limit – please wait a moment (HTTP 429)'],
  [/^HTTP (\d+)$/, 'Serverfehler HTTP $1', 'Server error HTTP $1'],
  [/^429( Too Many Requests)?$/, '429 Zu viele Anfragen', '429 Too Many Requests'],
  // Nachtrag 7: Sweep-Präfixe, die als Grund in andere Meldungen eingehängt werden
  [/^Saldo: (.*)$/, 'Saldo: $1', 'Balance: $1'],
  [/^Kallubi-Ableitung: (.*)$/, 'Kallubi-Ableitung: $1', 'Kallubi derivation: $1'],
  [/^Wechselgeld-Ableitung: (.*)$/, 'Wechselgeld-Ableitung: $1', 'Change derivation: $1'],
  [/^Adress-Suche (\S+): (.*)$/, 'Adress-Suche $1: $2', 'Address scan $1: $2'],
  [/^UTXOs (\S+)…: (.*)$/, 'UTXOs $1…: $2', 'UTXOs $1…: $2'],
  [/^Unerwartete( UTXO-| Verlaufs-)? ?Antwort vom Server/, 'Unerwartete Antwort vom Server', 'Unexpected response from server'],
  [/^Ungültiger UTXO-Eintrag vom Server/, 'Ungültiger UTXO-Eintrag vom Server', 'Invalid UTXO entry from server'],
  [/^Quell-Transaktion nicht gefunden: (.*)$/, 'Quell-Transaktion nicht gefunden: $1', 'Source transaction not found: $1'],
  [/^Quell-TX/, 'Quell-Transaktion passt nicht – Senden abgebrochen', 'Source transaction mismatch – send cancelled'],
  // r20: Roh-TX vom Server unlesbar/präpariert (Hash- und Aufbauprüfung vor dem Lesen)
  [/^Roh-TX ungültig/, 'Transaktionsdaten vom Server sind ungültig – nichts gesendet', 'Transaction data from the server is invalid – nothing sent'],
  [/^txid ungültig$/, 'Ungültige Transaktions-ID', 'Invalid transaction ID'],
  [/^Kurs unbekannt$/, 'Kurs unbekannt', 'Price unknown'],
  [/^Umleitung abgelehnt$/, 'Der Server hat auf eine andere Adresse umgeleitet – abgewiesen.', 'The server redirected to another address – rejected.'],
  [/^Kurs unsicher$/, 'Kurs unsicher (Quellen widersprechen sich) – bitte in sats oder BSV rechnen', 'Price uncertain (sources disagree) – please use sats or BSV'],
  [/^Ungültige Suchtiefe/, 'Ungültige Suchtiefe', 'Invalid search depth'],
  [/^Ungültiger (Basis-)?Pfad/, 'Ungültiger Ableitungspfad', 'Invalid derivation path'],
  [/^Diese Vorlage hat kein HD-Konto/, 'Diese Vorlage hat kein HD-Konto (nur Einzeladresse)', 'This preset has no HD account (single address only)'],
  [/^IPC: unbekannter Absender$/, 'Interner Fehler (IPC)', 'Internal error (IPC)'],
  [/^Bad source$/, 'Ungültige Datenquelle', 'Invalid data source'],
  [/^Send: missing wallet$/, 'Keine Wallet geöffnet', 'No wallet open'],
  [/^getBalance required$/, 'Interner Fehler (Saldo-Abfrage fehlt)', 'Internal error (balance lookup missing)'],
  [/^Ungültige txid/, 'Ungültige txid', 'Invalid txid'],
  [/^Zu viele UTXOs/, 'Zu viele Münzen (UTXOs, über 50 Seiten) – Saldo unvollständig', 'Too many coins (UTXOs, over 50 pages) – balance incomplete'],
  [/^Datenquelle unterstützt (\S+) nicht$/, 'Datenquelle unterstützt $1 nicht', 'Data source does not support $1'],
  [/^Betrag zu klein \(unter (\d+) sats\): (\S+)$/, 'Betrag zu klein (unter $1 sats): $2', 'Amount too small (below $1 sats): $2'],
  [/^Keine Wechselgeld-Adresse$/, 'Keine Wechselgeld-Adresse', 'No change address'],
  [/^Path liefert keinen Private Key: (.*)$/, 'Pfad liefert keinen privaten Schlüssel: $1', 'Path yields no private key: $1'],
  [/^Größenschätzung: ungültige Anzahl$/, 'Größenschätzung: ungültige Anzahl', 'Size estimate: invalid count'],
  [/^Ungültige TX-Größe$/, 'Ungültige Transaktionsgröße', 'Invalid transaction size'],
  [/^Gebühr (\d+) sats über Obergrenze (\d+) sats/, 'Gebühr $1 sats über Obergrenze $2 sats – Senden abgebrochen', 'Fee $1 sats above limit $2 sats – send cancelled'],
  [/^Ableitung fehlt/, 'Ableitung fehlt – bitte „Automatisch erkennen“ oder BIP44/Kallubi wählen', 'Derivation missing – choose “Auto-detect” or BIP44/Kallubi'],
  [/^Interner Fehler/, 'Interner Fehler – Senden abgebrochen', 'Internal error – send cancelled'],
  // r4: Swap (wallet-swap.cjs + Proxy-Codes)
  // r9: neuer Swap-Proxy (nur Kaufen) + Prüfungen im Hauptprozess
  [/^Swap: sell_disabled/, 'Verkaufen ist nicht verfügbar', 'Selling is not available'],
  [/^Swap: pair_inactive/, 'Dieses Paar ist beim Anbieter gerade nicht aktiv', 'This pair is not active at the provider right now'],
  [/^Swap: erst eine Schätzung laden/, 'Bitte zuerst eine Schätzung laden', 'Please load an estimate first'],
  [/^Swap: Schätzung veraltet/, 'Die Schätzung ist veraltet – bitte aktualisieren', 'The estimate is outdated – please update it'],
  [/^Swap: Betrag unter dem Mindestbetrag/, 'Betrag unter dem Mindestbetrag', 'Amount below the minimum'],
  [/^Swap: refund_required/, 'Rückerstattungsadresse fehlt', 'Refund address is missing'],
  [/^Swap: refund_is_own/, 'Das ist eine Adresse deiner Kallubi-Wallet (BSV). Eine Rückerstattung in der anderen Coin dorthin wäre verloren – bitte eine Adresse aus deiner Wallet dieser Coin eintragen.', 'This is an address of your Kallubi wallet (BSV). A refund in the other coin sent there would be lost – please enter an address from your wallet for that coin.'],
  [/^Swap: (forbidden_origin|json_only|too_large|bad_json|bad_provider|not_found|method_not_allowed|HTTP 4(?!29)\d\d)/, 'Die Anfrage wurde abgelehnt – bitte Eingaben prüfen', 'The request was rejected – please check your input'],
  [/^Swap: Rückerstattungsadresse stimmt nicht/, 'Tausch-Dienst: Rückerstattungsadresse stimmt nicht – abgebrochen', 'Swap service: refund address does not match – cancelled'],
  [/^Swap: Einzahlungsadresse passt nicht zur Coin/, 'Tausch-Dienst: unerwartete Antwort – abgebrochen', 'Swap service: unexpected answer – cancelled'],
  [/^Einzahlungsadresse ist die eigene Adresse/, 'Keine gültige Einzahlung – abgebrochen', 'No valid deposit – cancelled'],
  [/^Antwort zu groß$/, 'Antwort des Servers zu groß – abgebrochen', 'Server answer too large – cancelled'],
  [/^Swap: swap_not_configured/, 'Tauschen ist auf dem Server noch nicht eingerichtet', 'Swap is not set up on the server yet'],
  [/^Swap: swap_disabled/, 'Tauschen ist gerade abgeschaltet', 'Swap is switched off right now'],
  [/^Swap: (rate_limited|swap_busy|HTTP 429)/, 'Zu viele Anfragen – bitte später erneut versuchen', 'Too many requests – please try again later'],
  [/^Swap: swap_auth/, 'Tausch-Dienst lehnt den Server-Schlüssel ab (Betreiber informieren)', 'Swap service rejected the server key (tell the operator)'],
  [/^Swap: payout_mismatch|^Swap: Auszahlungsadresse stimmt nicht/, 'Auszahlungsadresse stimmt nicht – Tausch abgebrochen', 'Payout address does not match – swap cancelled'],
  [/^Swap: payout_equals_refund/, 'Zieladresse ist deine eigene BSV-Adresse', 'Destination is your own BSV address'],
  // r5 (#32): jeder Code als verständlicher Satz
  [/^Swap: bad_address/, 'Die Zieladresse ist ungültig – bitte genau prüfen', 'The destination address is invalid – please check it'],
  [/^Swap: bad_refund_address/, 'Die Rückerstattungsadresse ist ungültig – bitte genau prüfen', 'The refund address is invalid – please check it'],
  [/^Swap: bad_amount/, 'Der Betrag ist zu klein, zu groß oder ungültig', 'The amount is too small, too large or invalid'],
  [/^Swap: bad_pair/, 'Dieses Tauschpaar wird nicht angeboten', 'This swap pair is not offered'],
  [/^Swap: bad_id/, 'Diesen Tausch gibt es nicht (ungültige Nummer)', 'This swap does not exist (invalid ID)'],
  [/^Swap: upstream_rejected – (.+)$/, 'ChangeNOW hat den Tausch abgelehnt: $1', 'ChangeNOW declined the swap: $1'],
  [/^Swap: upstream_rejected/, 'ChangeNOW hat den Tausch abgelehnt (ohne Begründung) – bitte Betrag/Adresse prüfen oder später erneut versuchen', 'ChangeNOW declined the swap (no reason given) – check amount/address or try again later'],
  [/^Swap: (upstream|limit_store_error|limit_store_missing|HTTP 5\d\d)/, 'Tausch-Dienst gerade nicht erreichbar – bitte später erneut versuchen', 'Swap service unavailable – please try again later'],
  [/^Swap-Server nicht erreichbar$/, 'Swap-Server nicht erreichbar', 'Swap server not reachable'],
  [/^Swap nur im Mainnet$/, 'Tauschen nur im Mainnet', 'Swap on Mainnet only'],
  [/^Ungültiges Tauschpaar$/, 'Ungültiges Tauschpaar', 'Invalid swap pair'],
  [/^Ungültige Swap-ID$/, 'Ungültige Swap-ID', 'Invalid swap ID'],
  [/^Zieladresse passt nicht zur gewählten Coin$/, 'Zieladresse passt nicht zur gewählten Coin', 'Destination address does not match the selected coin'],
  [/^Rückerstattungsadresse fehlt$/, 'Bitte deine eigene Rückerstattungsadresse eintragen (Pflichtfeld).', 'Please enter your own refund address (required).'],
  [/^Rückerstattungsadresse passt nicht zur gewählten Coin$/, 'Rückerstattungsadresse passt nicht zur gewählten Coin', 'Refund address does not match the selected coin'],
  [/^Das ist deine eigene BSV-Adresse/, 'Das ist deine eigene BSV-Adresse – bitte die Adresse der anderen Coin eintragen', 'This is your own BSV address – enter the address of the other coin'],
  [/^Zu viele Nachkommastellen \(max\. (\d+)\)$/, 'Zu viele Nachkommastellen (max. $1)', 'Too many decimals (max. $1)'],
  [/^Ungültiger Betrag$/, 'Ungültiger Betrag', 'Invalid amount'],
  [/^DEMO-Swap: keine echte Zahlung möglich$/, 'DEMO-Tausch: keine echte Zahlung möglich', 'DEMO swap: no real payment possible'],
  [/^Swap wartet nicht mehr auf eine Einzahlung \(Status: (\w+)\)$/, 'Tausch wartet nicht mehr auf eine Einzahlung (Status: $1)', 'Swap is no longer waiting for a deposit (status: $1)'],
  [/^Swap gehört nicht zu dieser Wallet$/, 'Tausch gehört nicht zu dieser Wallet', 'Swap does not belong to this wallet'],
  [/^Einzahlungs(adresse|betrag) hat sich geändert/, 'Einzahlungsdaten haben sich geändert – abgebrochen', 'Deposit data changed – cancelled'],
  [/^Swap: (ungültige Antwort|keine Einzahlungsadresse|Einzahlungsadresse ist keine BSV-Adresse)$/, 'Tausch-Dienst: unerwartete Antwort – abgebrochen', 'Swap service: unexpected answer – cancelled'],
  [/^Kein BSV-Swap$|^Einzahlungsadresse ungültig$/, 'Keine gültige BSV-Einzahlung – abgebrochen', 'No valid BSV deposit – cancelled']
]
/** Wartezeit lesbar: 45 s · 3 Min. · 1 Std. (de = true/false oder Sprachcode, i18n-105) */
function errLangExtra (de) { return typeof de === 'string' && typeof KL !== 'undefined' && KL && KL.isExtra(de) ? de : null }
function errDuration (sec, de) {
  if (sec < 120) return sec + ' s'
  var xl = errLangExtra(de)
  if (xl) {
    if (sec < 7200) return Math.ceil(sec / 60) + KL.pick(xl, 'errDur.min', ' Min.', ' min')
    return Math.ceil(sec / 3600) + KL.pick(xl, 'errDur.hour', ' Std.', ' h')
  }
  if (sec < 7200) return Math.ceil(sec / 60) + (de ? ' Min.' : ' min')
  return Math.ceil(sec / 3600) + (de ? ' Std.' : ' h')
}
function errTemplate (i, de) {
  var xl = errLangExtra(de)
  if (xl) { var k = KL.errKeys[i]; var v = k ? KL.get(xl, k) : undefined; if (typeof v === 'string') return v }
  return de === true ? ERR_MAP[i][1] : ERR_MAP[i][2]
}
function errMsgInner (msg, de, depth) {
  if (depth > 8) return msg
  for (var i = 0; i < ERR_MAP.length; i++) {
    var m = ERR_MAP[i][0].exec(msg)
    if (m) {
      return errTemplate(i, de).replace(/\$T(\d)/g, function (_, n) { return errDuration(Number(m[Number(n)]) || 0, de) }).replace(/\$(\d)/g, function (_, n) {
        var part = m[Number(n)] || ''
        if (!part || part === msg) return part
        return errMsgInner(part, de, depth + 1)
      })
    }
  }
  return msg
}
function errMsg (e) {
  var msg = String((e && e.message) || e || '')
  msg = msg.replace(/^Error invoking remote method '[^']+': (Error: )?/, '')
  var L = (typeof lang !== 'undefined') ? lang : 'en'
  var de = L === 'de' ? true : (errLangExtra(L) ? L : false)
  return errMsgInner(msg, de, 0)
}
