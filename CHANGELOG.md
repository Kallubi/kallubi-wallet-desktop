# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [1.0.5]

### Added

- **Offline-signing preparation (companion module separate):** Prepare and validate unsigned QR payment requests with strict dust/change checks. The companion **Kallubi Offline Signer** (PC & Android) is maintained as a separate module and scheduled for a separate future release after dedicated air-gapped testing.
- **Stricter offline checks:** Offline requests containing dust (payment or change output below 55 sats) or missing change are refused before signing. Clear error messages in German and English.
- **Own address index prioritized on mainnet:** Balance, UTXOs/coins, and transaction history load from the Kallubi full node and address indexer first, with automatic silent fallback if the index does not respond, is too slow, or returns incomplete data.
- **Transaction links open Kallubi Explorer** on both Desktop and Android (mainnet).
- **macOS first-start guide:** `MACOS-OEFFNEN.txt` included in the release with instructions (DE/EN) for opening the ad-hoc signed, non-notarized app.
- **SHA256SUMS.txt** published alongside the official release for download verification.

### Release artifacts

| Platform | File |
|---|---|
| Windows x64 (installer) | `Kallubi-BSV-Wallet-1.0.5-win-x64-setup.exe` |
| Windows x64 (portable) | `Kallubi-BSV-Wallet-1.0.5-win-x64-portable.exe` |
| Linux x64 (AppImage) | `Kallubi-BSV-Wallet-1.0.5-linux-x64.AppImage` |
| Linux amd64 (.deb) | `Kallubi-BSV-Wallet-1.0.5-linux-amd64.deb` |
| macOS Apple Silicon (arm64) | `Kallubi-BSV-Wallet-1.0.5-mac-arm64.zip` |
| macOS Intel (x64) | `Kallubi-BSV-Wallet-1.0.5-mac-x64.zip` |
| Android arm64 | `Kallubi-BSV-Wallet-1.0.5-android-arm64.apk` |

### Checksum verification

Always verify downloads against the `SHA256SUMS.txt` published alongside the official release.

- **Linux:** `sha256sum -c SHA256SUMS.txt`
- **macOS:** `shasum -a 256 <file>`
- **Windows PowerShell:** `Get-FileHash <file> -Algorithm SHA256`
