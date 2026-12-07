# dsh-account-balance

Shows the signed-in DeepSeek account balance in the DSH composer statistics row, next to output speed, cache hit, and the context meter.

The reading uses the same wallet data as **Settings → Account**: the purchased wallet as the amount, with the positive bonus wallet in the hover text. It follows the composer width and the surrounding pill typography automatically.

## Install

Install the bundle directory through **Plugins → Add plugin**, or add this repository with the `dsh plugin add` command.

The plugin declares `dsh.bundle` in `package.json` and ships a `cordis.patch.yml`, so the loader mounts it as one entry. A browser refresh loads the client half.

## Behavior

- Registers one `conversation.composer.dock` entry (id `account-balance`, order 2).
- Needs a stored `deepseek-account` credential; signed out or failed reads show an em dash.
- Refreshes on mount, when the page becomes visible again, every five minutes, and on pointer hover when the last read is older than one minute.
- Amounts follow Platform Web display rules: two decimals, grouped digits, and `<¥0.01` for positive sub-cent values.

## Limitations

- No click action; usage and top-up remain in **Settings → Account**.
- Built against the DSH 0.2.2 web client; the composer dock API may change between minor releases.

## License

MIT
