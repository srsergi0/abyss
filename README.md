# Abyss

> Lovecraftian procedural horror for Redmi Watch 5

QuickApp / Vela app for Xiaomi HyperOS wearables.

## Build

```sh
npm install
npm run build
```

Output: `dist/com.abyss.vela.debug.<version>.rpk`

## Install

Sideload the `.rpk` via AIoT IDE or `aiot install` on a paired watch.

## Requirements

- Node.js >= 8.10
- [aiot-toolkit](https://www.npmjs.com/package/aiot-toolkit) ^2.0.5
- A Xiaomi Vela / HyperOS device (e.g. Redmi Watch 5)

See [LEARNINGS.md](./LEARNINGS.md) for technical notes on the platform.
