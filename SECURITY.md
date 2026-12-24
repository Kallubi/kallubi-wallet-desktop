# Security Policy — Kallubi Wallet

**Kallubi Wallet** (Kallubi BSV Wallet) is a non-custodial Bitcoin SV (BSV) SPV wallet for Windows, Linux, macOS, and Android. Private keys and the 12-word recovery phrase stay exclusively on the user's device, encrypted locally. This document explains how to report vulnerabilities, what is in scope, and what safety rules apply.

---

## Reporting a Vulnerability

### Preferred: GitHub Private Vulnerability Reporting

If the source repository is hosted on GitHub:

1. Go to the **Security** tab of the repository.
2. Click **Report a vulnerability**.
3. Fill in the form with a clear description, reproduction steps, and impact assessment.

This keeps the report private until a fix is released.

### Alternative: Email

Send your report to:

```
Kallubi@proton.me
```

Use the subject line:

```
Kallubi Wallet security
```

Include as much detail as possible: affected version (1.0.5 or other), platform, reproduction steps, and potential impact.

### Security Policy Reference

The canonical security contact information is published at:

```
https://kallubi-bsv-explorer.de/.well-known/security.txt
```

Preferred languages for communication: **German** and **English**.

---

## Seed & Private Key Safety Rules

Kallubi Wallet is non-custodial. No server, no third party, and no intermediary ever holds your keys. This means **you alone** are responsible for protecting them.

### Never share your seed or private keys

- **Never** send your 12-word recovery phrase, private keys, or any funded wallet data to anyone — not via email, not via chat, not in a bug report, not in a vulnerability disclosure.
- If you are reporting a security issue that involves key handling, **create a fresh wallet with a small amount of test funds** and use only that data.
- Never paste your seed or keys into any tool, website, or form unless you have independently verified it is safe.

### Keep your 12 recovery words offline

- Write your 12-word recovery phrase on paper or store it in a physical medium.
- Store it in a secure location (safe, safety deposit box, etc.).
- Never store it as a plain-text file on a networked computer, in cloud storage, or in screenshots.
- The recovery phrase is the only way to restore your wallet. Losing it means losing your funds permanently. There is no recovery service, no password reset, and no backdoor.

### Test with small amounts first

Before sending significant funds to a new wallet address:

1. Send a small test transaction first.
2. Confirm it arrives and can be spent.
3. Only then transfer larger amounts.

This applies especially when restoring from a recovery phrase on a new device or platform.

---

## Checksum Verification

Every official release of Kallubi Wallet is accompanied by a `SHA256SUMS.txt` file containing SHA-256 checksums for all release artifacts. **Always verify your downloads before installing.**

### Linux

From the directory containing the downloaded files and `SHA256SUMS.txt`:

```bash
sha256sum -c SHA256SUMS.txt
```

Each line should report `OK`. A `FAILED` result means the file is corrupted or tampered with — do not install it.

### macOS

```bash
shasum -a 256 <filename>
```

Compare the output against the corresponding entry in `SHA256SUMS.txt`.

### Windows (PowerShell)

```powershell
Get-FileHash <filename> -Algorithm SHA256
```

Compare the `Hash` value against the corresponding entry in `SHA256SUMS.txt`.

### Official release artifacts (1.0.5)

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

Downloads are available at:

```
https://kallubi-bsv-explorer.de/?tool=wallet
```

---

## In Scope

The following areas are considered in scope for security reports:

### Key encryption and storage

- How private keys and the 12-word recovery phrase are encrypted at rest on the device.
- Any weakness in the local encryption scheme that could expose keys to an attacker with access to the wallet's stored data.
- Key derivation issues that could reduce entropy or enable brute-force attacks.

Wallet files are encrypted with AES-256-GCM. The wallet password is stretched with scrypt (N=32768, r=8, p=1) before it is used as the encryption key.

Network trust: the packaged app trusts only the certificate list built into it (Mozilla list) for its own network requests, not the operating system’s certificate store, so a corporate TLS proxy that requires a user-installed CA will not be trusted (intentional).

### Transaction construction and fee/dust validation

- Errors in transaction building that could result in loss of funds (e.g., incorrect outputs, wrong amounts, missing change outputs).
- Fee calculation flaws that could lead to overpaying or stuck transactions.
- Dust validation: offline requests with dust (payment or change output below 55 sats) or missing change are refused before signing. Any bypass of these checks is in scope.
- Clear error messages (German and English) for refused offline requests — incorrect or misleading errors that could cause users to proceed with unsafe transactions.

### Offline-signing request/response verification

- The offline signing request/response verification in Kallubi Wallet (the companion **Kallubi Offline Signer** is a separate module scheduled for a separate future release): prepare unsigned payment, verify a signed response against the original request, and refuse tampered or invalid payloads before broadcast.
- Any flaw that could allow a tampered or malicious signed transaction to pass verification and be broadcast.
- Manipulation of QR code data between the wallet and the offline signer that could alter transaction outputs.

### RPC and indexer parsing

- Parsing of responses from the Kallubi full node and address indexer (balance, UTXOs/coins, history).
- The automatic silent fallback mechanism: on mainnet, data loads from the Kallubi node and indexer first, switching to a fallback only if the index does not respond, is too slow, or returns incomplete data. Any vulnerability in this fallback logic (e.g., fallback serving stale or malicious data without warning) is in scope.
- RPC input validation issues that could cause crashes, data corruption, or misleading balance displays.

---

## Out of Scope

The following are **not** considered valid security reports for Kallubi Wallet:

### Compromised operating system, root access, or physical access to an unlocked device

If an attacker already has root access, physical control of an unlocked device, or full compromise of the operating system, no wallet application can protect the user's keys. This is an OS-level or physical security issue, not a Kallubi Wallet vulnerability.

### Already-public third-party dependency CVEs

Known, publicly disclosed vulnerabilities in third-party libraries and dependencies are out of scope unless Kallubi Wallet introduces a novel exploitation path specific to its use of that dependency. Reports of upstream CVEs should be directed to the respective project maintainers.

### Social engineering

Tricking users into revealing their seed phrase, installing malicious software, or sending funds to an attacker-controlled address is not a software vulnerability. Reports of phishing, impersonation, or social engineering campaigns are out of scope for this policy.

---

## Updating Kallubi Wallet

Keeping the wallet up to date is a critical security practice.

### Desktop (Windows, Linux, macOS)

Installed wallets display the current version under **About → Kallubi**. When a new version is available:

1. Download the new release file from the official download page.
2. Verify the SHA-256 checksum against `SHA256SUMS.txt` (see [Checksum Verification](#checksum-verification) above).
3. Install the new version.

### Android

Install the new APK over the existing Kallubi Wallet. The APK is signed with the same key, so the existing wallet and settings are preserved.

### macOS first start

The macOS build is ad-hoc signed and **not notarized by Apple**. To open it for the first time:

1. Right-click the app and select **Open**.
2. Confirm the security prompt.

Full instructions in German and English are included in `MACOS-OEFFNEN.txt` in the release archive.

---

## License and Disclaimer

Kallubi Wallet is released under the **Apache License 2.0**. The software is provided **"as is", without warranty of any kind**. Nothing in Kallubi Wallet constitutes financial, legal, or investment advice.

---

## Contact

| Channel | Details |
|---|---|
| Email | `Kallubi@proton.me` |
| Security policy | `https://kallubi-bsv-explorer.de/.well-known/security.txt` |
| Website & downloads | `https://kallubi-bsv-explorer.de/?tool=wallet` |
| Explorer | `https://kallubi-bsv-explorer.de` |
| Preferred languages | German, English |
