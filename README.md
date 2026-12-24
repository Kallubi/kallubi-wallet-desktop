# Kallubi Wallet (Desktop)

**Version 1.0.5** · Non-custodial Bitcoin SV (BSV) light wallet for Windows, Linux, macOS, and Android.

[Deutsch](README.de.md)

---

## Overview

Kallubi Wallet is a free, open-source, non-custodial light wallet for Bitcoin SV. Your private keys and 12-word recovery phrase stay exclusively on your device, encrypted locally. The wallet connects to Kallubi's own Bitcoin SV full node and address indexer for balance, UTXO, and transaction history data, with automatic silent fallback if the primary index does not respond or returns incomplete data. These queries run over HTTPS; version 1.0.5 does not verify block headers or Merkle proofs itself. True SPV verification is in development.

- **Website & Downloads:** [https://kallubi-bsv-explorer.de/?tool=wallet](https://kallubi-bsv-explorer.de/?tool=wallet)
- **Explorer:** [https://kallubi-bsv-explorer.de](https://kallubi-bsv-explorer.de)
- **License:** Apache License 2.0

---

## Key Features

- **Non-custodial.** Keys and recovery phrase never leave your device. All data is encrypted locally.
- **Own address index first.** On mainnet, balance, UTXOs/coins, and history load from the Kallubi full node and address indexer first. If the index is slow, unresponsive, or returns incomplete data, the wallet switches automatically to a fallback — no user action required.
- **Multi-platform.** Native builds for Windows x64 (installer & portable), Linux x64 (AppImage & .deb), macOS (Apple Silicon arm64 & Intel x64), and Android (arm64 APK).
- **Transaction links.** Clicking a transaction opens it in Kallubi Explorer on both desktop and Android (mainnet).
- **Bilingual UI.** Full German and English interface.

---

## Offline Signing Support

Kallubi Wallet includes preparation for an air-gapped offline signing workflow via QR codes. The companion **Kallubi Offline Signer** (PC & Android) is a separate module currently undergoing dedicated offline testing and will be released separately at a later date:

1. **Prepare** an unsigned mainnet payment in Kallubi Wallet.
2. **Transfer** the unsigned request to an air-gapped offline device via QR code.
3. **Sign** the transaction on the offline device using Kallubi Offline Signer.
4. **Verify** the signed transaction against the original request.
5. **Broadcast** the signed transaction from Kallubi Wallet.

**Stricter offline checks:** Offline requests containing dust (payment or change output below 55 sats) or missing a change output are refused before signing. Clear error messages are provided in both German and English.

---

## Platforms & Downloads

All official release artifacts for version 1.0.5:

| Platform | File |
|---|---|
| Windows x64 (installer) | `windows/Kallubi-BSV-Wallet-1.0.5-win-x64-setup.exe` |
| Windows x64 (portable) | `windows/Kallubi-BSV-Wallet-1.0.5-win-x64-portable.exe` |
| Linux x64 (AppImage) | `linux/Kallubi-BSV-Wallet-1.0.5-linux-x64.AppImage` |
| Linux amd64 (.deb) | `linux/Kallubi-BSV-Wallet-1.0.5-linux-amd64.deb` |
| macOS Apple Silicon (M1+) | `macos/Kallubi-BSV-Wallet-1.0.5-mac-arm64.zip` |
| macOS Intel | `macos/Kallubi-BSV-Wallet-1.0.5-mac-x64.zip` |
| Android arm64 | `android/Kallubi-BSV-Wallet-1.0.5-android-arm64.apk` |
| macOS first-start guide | `macos/MACOS-OEFFNEN.txt` |
| Checksums | `SHA256SUMS.txt` |

Download from: [https://kallubi-bsv-explorer.de/?tool=wallet](https://kallubi-bsv-explorer.de/?tool=wallet)

Linux: keep the Chromium sandbox on and never start with `--no-sandbox`. For development from source: `sudo chown root:root node_modules/electron/dist/chrome-sandbox && sudo chmod 4755 node_modules/electron/dist/chrome-sandbox`, then `npm start`. See `LINUX-SANDBOX.txt` for the packaged builds.

---

## Verifying SHA-256 Checksums

Always verify your download against the `SHA256SUMS.txt` published alongside the official release.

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

## Updating

### Desktop

Installed wallets display the new version under **About → Kallubi**. Download the new file and verify the SHA-256 checksum before installing.

### Android

Install the new APK over the existing Kallubi Wallet. The APK is signed with the same key, so your wallet and settings are preserved.

---

## macOS First Start

The macOS build is ad-hoc signed but **not notarized by Apple**. To open it for the first time:

1. Right-click (or Control-click) the app.
2. Select **Open** from the context menu.
3. Confirm the dialog.

For detailed instructions in German and English, see the included `MACOS-OEFFNEN.txt` file.

---

## Security & Responsible Disclosure

If you discover a security vulnerability, please report it responsibly.

- **Email:** [Kallubi@proton.me](mailto:Kallubi@proton.me)
- **Security policy:** [SECURITY.md](SECURITY.md)
- **Security contact file:** [https://kallubi-bsv-explorer.de/.well-known/security.txt](https://kallubi-bsv-explorer.de/.well-known/security.txt)

Preferred languages: German, English.

---

## License

Kallubi Wallet is released under the **Apache License 2.0**.

This software is provided **"as is"**, without warranty of any kind, either express or implied. See the [LICENSE](LICENSE) file for the full license text.

This software is **not** financial, legal, or investment advice. Use at your own risk.
