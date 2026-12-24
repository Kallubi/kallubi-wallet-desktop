# Kallubi Wallet (Desktop)

**Version 1.0.5** · Non-custodiale Bitcoin SV (BSV) Light-Wallet für Windows, Linux, macOS und Android.

[English](README.md)

---

## Überblick

Kallubi Wallet ist ein kostenloses, quelloffenes, non-custodiales Light-Wallet für Bitcoin SV. Deine privaten Schlüssel und die 12-Wörter-Wiederherstellungsphrase verbleiben ausschließlich auf deinem Gerät und werden lokal verschlüsselt. Das Wallet verbindet sich mit dem eigenen Bitcoin-SV-Vollknoten und dem Adress-Index von Kallubi, um Guthaben-, UTXO- und Transaktionsverlauf-Daten abzurufen, mit automatischem stillinem Fallback, falls der primäre Index nicht antwortet oder unvollständige Daten zurückgibt. Diese Abfragen laufen über HTTPS; Version 1.0.5 prüft Block-Header oder Merkle-Beweise nicht selbst. Eine echte SPV-Prüfung ist in Entwicklung.

- **Website & Downloads:** [https://kallubi-bsv-explorer.de/?tool=wallet](https://kallubi-bsv-explorer.de/?tool=wallet)
- **Explorer:** [https://kallubi-bsv-explorer.de](https://kallubi-bsv-explorer.de)
- **Lizenz:** Apache License 2.0

---

## Hauptmerkmale

- **Non-custodial.** Schlüssel und Wiederherstellungsphrase verlassen dein Gerät nie. Alle Daten werden lokal verschlüsselt.
- **Eigener Adress-Index zuerst.** Im Mainnet werden Guthaben, UTXOs/Coins und Verlauf zuerst vom Kallubi-Vollknoten und Adress-Index geladen. Wenn der Index langsam ist, nicht antwortet oder unvollständige Daten zurückgibt, wechselt das Wallet automatisch auf einen Fallback – ohne dass der Nutzer etwas tun muss.
- **Multi-Plattform.** Native Builds für Windows x64 (Installer & Portable), Linux x64 (AppImage & .deb), macOS (Apple Silicon arm64 & Intel x64) und Android (arm64 APK).
- **Transaktionslinks.** Ein Klick auf eine Transaktion öffnet diese sowohl auf dem Desktop als auch auf Android (Mainnet) im Kallubi Explorer.
- **Zweisprachige UI.** Vollständige deutsche und englische Oberfläche.

---

## Unterstützung für Offline-Signierung

Kallubi Wallet beinhaltet die Vorbereitung für einen Offline-Signierungs-Workflow per QR-Code. Der zugehörige **Kallubi Offline Signer** (PC & Android) ist ein separates Modul, das sich aktuell im dedizierten Offline-Test befindet und zu einem späteren Zeitpunkt separat veröffentlicht wird:

1. **Vorbereiten** einer unsignierten Mainnet-Zahlung in Kallubi Wallet.
2. **Übertragen** der unsignierten Anfrage auf ein air-gapped Offline-Gerät per QR-Code.
3. **Signieren** der Transaktion auf dem Offline-Gerät mit dem Kallubi Offline Signer.
4. **Überprüfen** der signierten Transaktion anhand der ursprünglichen Anfrage.
5. **Broadcasten** der signierten Transaktion aus Kallubi Wallet.

**Strenge Offline-Prüfungen:** Offline-Anfragen, die Dust enthalten (Zahlungs- oder Wechseloutput unter 55 sats) oder bei denen ein Wechseloutput fehlt, werden vor der Signierung abgelehnt. Klare Fehlermeldungen werden sowohl auf Deutsch als auch auf Englisch bereitgestellt.

---

## Plattformen & Downloads

Alle offiziellen Release-Artefakte für Version 1.0.5:

| Plattform | Datei |
|---|---|
| Windows x64 (Installer) | `windows/Kallubi-BSV-Wallet-1.0.5-win-x64-setup.exe` |
| Windows x64 (Portable) | `windows/Kallubi-BSV-Wallet-1.0.5-win-x64-portable.exe` |
| Linux x64 (AppImage) | `linux/Kallubi-BSV-Wallet-1.0.5-linux-x64.AppImage` |
| Linux amd64 (.deb) | `linux/Kallubi-BSV-Wallet-1.0.5-linux-amd64.deb` |
| macOS Apple Silicon (M1+) | `macos/Kallubi-BSV-Wallet-1.0.5-mac-arm64.zip` |
| macOS Intel | `macos/Kallubi-BSV-Wallet-1.0.5-mac-x64.zip` |
| Android arm64 | `android/Kallubi-BSV-Wallet-1.0.5-android-arm64.apk` |
| macOS Erststart-Anleitung | `macos/MACOS-OEFFNEN.txt` |
| Checksummen | `SHA256SUMS.txt` |

Download von: [https://kallubi-bsv-explorer.de/?tool=wallet](https://kallubi-bsv-explorer.de/?tool=wallet)

---

## SHA-256-Checksummen überprüfen

Überprüfe deinen Download immer anhand der `SHA256SUMS.txt`, die zusammen mit dem offiziellen Release veröffentlicht wird.

**Linux:**

```bash
sha256sum -c SHA256SUMS.txt
```

**macOS:**

```bash
shasum -a 256 <file>
```

**Windows (PowerShell):**

```powershell
Get-FileHash <file> -Algorithm SHA256
```

---

## Aktualisieren

### Desktop

Installierte Wallets zeigen die neue Version unter **About → Kallubi** an. Lade die neue Datei herunter und überprüfe die SHA-256-Checksumme vor der Installation.

### Android

Installiere die neue APK über das vorhandene Kallubi Wallet. Die APK ist mit demselben Schlüssel signiert, daher bleiben dein Wallet und deine Einstellungen erhalten.

---

## macOS Erststart

Der macOS-Build ist ad-hoc signiert, aber **nicht von Apple notariert**. Um ihn zum ersten Mal zu öffnen:

1. Rechtsklick (oder Control-Klick) auf die App.
2. Wähle **Öffnen** aus dem Kontextmenü.
3. Bestätige den Dialog.

Ausführliche Anleitungen auf Deutsch und Englisch findest du in der beiliegenden Datei `MACOS-OEFFNEN.txt`.

---

## Sicherheit & Responsible Disclosure

Wenn du eine Sicherheitslücke entdeckst, melde sie bitte verantwortungsvoll.

- **E-Mail:** [Kallubi@proton.me](mailto:Kallubi@proton.me)
- **Sicherheitsrichtlinie:** [SECURITY.md](SECURITY.md)
- **Security Contact Datei:** [https://kallubi-bsv-explorer.de/.well-known/security.txt](https://kallubi-bsv-explorer.de/.well-known/security.txt)

Bevorzugte Sprachen: Deutsch, Englisch.

---

## Lizenz

Kallubi Wallet wird unter der **Apache License 2.0** veröffentlicht.

Diese Software wird **„as is"** bereitgestellt, ohne Garantie irgendeiner Art, weder ausdrücklich noch stillschweigend. Den vollständigen Lizenztext findest du in der Datei [LICENSE](LICENSE).

Diese Software ist **keine** Finanz-, Rechts- oder Anlageberatung. Nutzung auf eigenes Risiko.
