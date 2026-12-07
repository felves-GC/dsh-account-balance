# Composer account balance

Shows the signed-in DeepSeek account balance as one reading in the composer statistics row.

## Behavior

- Registers one `conversation.composer.dock` entry (id `account-balance`, order 2), so it shares the row with the activity pill (output speed), the usage pill (token total and cache hit), and the context meter.
- The dock centers its children within the composer width, so the reading follows the input box and needs no extra alignment.
- Typography matches the ui-chat statistics pills: the secondary content font scale, tertiary label color, 1px/8px pill padding, 6px icon gap, and tabular numerals.
- The reading carries its label and amount; the positive bonus wallet appears in the hover tooltip and the accessible name.
- Reads the same wallet data as **Settings > Account** through the account Remote call, so it needs a stored `deepseek-account` credential.
- Refresh policy: once on mount, whenever the page becomes visible again, every five minutes as a backstop, and on pointer hover when the last read is older than one minute.

## Limitations

- Signed out, unavailable, or failed reads show an em dash instead of a number.
- Amounts follow Platform Web display rules: two decimals, grouped digits, and `<¥0.01` for positive sub-cent values.
- No click action; use **Settings > Account** for usage and top-up links.
