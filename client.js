/**
 * Client half of the composer account balance pill.
 * Registers one entry into `conversation.composer.dock`, beside the
 * activity, usage, and context readings under the composer.
 *
 * The resting reading is the amount only; the label and the bonus wallet live
 * in the hover/accessible text. The timer is a low-frequency backstop: the
 * reading also refreshes when the page becomes visible and on pointer hover,
 * so an intentional look always gets a fresh value.
 */
window.__ModuleLoader__.load({
  id: 'dsh-account-balance',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const NS = 'sidebar.balance'
    /** Backstop refresh interval, in milliseconds. */
    const REFRESH_MS = 300000
    /** Minimum gap between hover-triggered reads, in milliseconds. */
    const HOVER_GAP_MS = 60000

    /** Client build version for the account request identity. */
    function readVersion() {
      const boot = globalThis.__DSH_BOOT__
      if (boot && typeof boot === 'object') {
        for (const key of ['clientVersion', 'version', 'dshVersion']) {
          const value = boot[key]
          if (typeof value === 'string' && value !== '') return value
        }
      }
      const env = globalThis.process && globalThis.process.env
      if (env && typeof env.DSH_CLIENT_VERSION === 'string' && env.DSH_CLIENT_VERSION !== '') {
        return env.DSH_CLIENT_VERSION
      }
      return '0.0.0'
    }

    /** Group the integer part of a formatted decimal string. */
    function addCommas(text) {
      const parts = text.split('.')
      const integer = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',')
      return parts.length > 1 ? integer + '.' + parts[1] : integer
    }

    /** Platform Web display rules: two decimals, grouped digits, sub-cent as `<0.01`. */
    function formatAmount(amount, symbol) {
      const value = Number(amount)
      if (!Number.isFinite(value)) return symbol + '—'
      if (value === 0) return symbol + '0.00'
      if (value < 0) {
        const absolute = Math.abs(value)
        if (absolute < 0.01) return '-' + symbol + '0.01'
        return '-' + symbol + addCommas(absolute.toFixed(2))
      }
      if (value < 0.01) return '<' + symbol + '0.01'
      return symbol + addCommas((Math.floor(value * 100) / 100).toFixed(2))
    }

    /** Currency symbol for one wallet. */
    function currencySymbol(currency) {
      return currency === 'USD' ? '$' : '¥'
    }

    function createBalance(ctx) {
      return function AccountBalance(props) {
        const [state, setState] = React.useState({ phase: 'loading' })
        const lastRead = React.useRef(0)

        /** Localized text through the slot locale when present, otherwise a small fallback. */
        const label = (key) => {
          const t = props.t
          if (typeof t === 'function') {
            try {
              const text = t(key)
              if (typeof text === 'string' && text !== '') return text
            } catch (_error) { /* fall back below */ }
          }
          const active = String(ctx.locale?.getSnapshot?.()?.active ?? '')
          const zh = active.toLowerCase().startsWith('zh')
          const dictionary = {
            label: zh ? '余额' : 'Balance',
            bonus: zh ? '赠' : 'Bonus',
            signedOut: zh ? '未登录' : 'Signed out',
            failed: zh ? '不可用' : 'Unavailable',
            loading: '…',
          }
          return dictionary[key]
        }

        const load = React.useCallback(async () => {
          lastRead.current = Date.now()
          const remote = ctx.get('remote')
          const account = remote && remote.account
          if (!account || typeof account.getBalance !== 'function') {
            setState({ phase: 'failed' })
            return
          }
          let view
          try {
            const ui = ctx.get('accountUi')
            view = ui && ui.getSnapshot ? ui.getSnapshot().view : undefined
          } catch (_error) { view = undefined }
          if (view && view.status !== 'credential-stored') {
            setState({ phase: 'signedOut' })
            return
          }
          try {
            const metadata = {
              version: readVersion(),
              locale: String(ctx.locale?.getSnapshot?.()?.active ?? 'zh-CN'),
              timezoneOffsetSeconds: -new Date().getTimezoneOffset() * 60,
            }
            const result = await account.getBalance(metadata)
            if (!result || result.ok !== true || !result.value || result.value.status !== 'ready') {
              setState({ phase: 'failed' })
              return
            }
            setState({
              phase: 'ready',
              wallets: Array.isArray(result.value.value) ? result.value.value : [],
              bonus: Array.isArray(result.value.bonusWallets) ? result.value.bonusWallets : [],
            })
          } catch (_error) {
            setState({ phase: 'failed' })
          }
        }, [])

        React.useEffect(() => {
          let alive = true
          const run = () => { if (alive) void load() }
          run()
          const timer = window.setInterval(run, REFRESH_MS)
          const onVisibility = () => { if (document.visibilityState === 'visible') run() }
          document.addEventListener('visibilitychange', onVisibility)
          return () => {
            alive = false
            window.clearInterval(timer)
            document.removeEventListener('visibilitychange', onVisibility)
          }
        }, [load])

        let text = label('loading')
        let bonusText = ''
        if (state.phase === 'signedOut') text = '—'
        else if (state.phase === 'failed') text = '—'
        else if (state.phase === 'ready') {
          const wallet = state.wallets[0]
          text = wallet ? formatAmount(wallet.balance, currencySymbol(wallet.currency)) : '—'
          const bonusWallet = state.bonus.find((item) => Number(item.balance) > 0)
          if (bonusWallet) {
            bonusText = label('bonus') + formatAmount(bonusWallet.balance, currencySymbol(bonusWallet.currency))
          }
        }

        // The resting reading is the amount; the full sentence stays available
        // to assistive tech and as the hover tooltip.
        const accessible = [label('label'), text, bonusText].filter(Boolean).join(' ')

        // Match ui-chat StatsPills: same root font scale, tertiary label color,
        // 1px/8px pill padding, 6px icon gap, tabular numerals.
        const rootStyle = {
          display: 'inline-flex', minWidth: 0,
          fontSize: 'calc(var(--dsh-content-font-size-secondary, 13px) - 1px)',
          lineHeight: 'calc(20px + var(--dsh-content-font-delta-secondary, 0px))',
        }
        const pillStyle = {
          display: 'inline-flex', alignItems: 'center', gap: '6px',
          boxSizing: 'border-box', maxWidth: '100%', padding: '1px 8px',
          border: 'none', borderRadius: 'var(--dsw-radius-sm, 6px)',
          background: 'transparent', color: 'var(--dsw-alias-label-tertiary, #8b8f98)',
          font: 'inherit', fontVariantNumeric: 'tabular-nums',
          lineHeight: 'inherit', whiteSpace: 'nowrap',
        }

        return h('span', {
          style: rootStyle,
          'data-composer-stat': 'account-balance',
          'aria-label': accessible,
          title: accessible,
          onPointerEnter: () => {
            if (Date.now() - lastRead.current > HOVER_GAP_MS) void load()
          },
        }, h('span', { style: pillStyle },
          h('svg', {
            viewBox: '0 0 16 16', width: 14, height: 14, 'aria-hidden': true,
            style: { flex: 'none' },
          },
            h('rect', {
              x: 1.6, y: 3.6, width: 12.8, height: 8.8, rx: 2,
              fill: 'none', stroke: 'currentColor', strokeWidth: 1.2,
            }),
            h('circle', { cx: 11.6, cy: 8, r: 1.15, fill: 'currentColor' }),
          ),
          h('span', { style: { minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis' } },
            label('label'), ' ', text,
          ),
        ))
      }
    }

    return {
      inject: ['slots', 'locale', 'remote', 'remote.account'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, {
          en: { label: 'Balance', bonus: 'Bonus', signedOut: 'Signed out', failed: 'Unavailable', loading: '…' },
          zh: { label: '余额', bonus: '赠', signedOut: '未登录', failed: '不可用', loading: '…' },
        }), 'account-balance: dictionaries')
        ctx.slots.inject('conversation.composer.dock', () => ctx.slots.register({
          name: 'conversation.composer.dock',
          id: 'account-balance',
          order: 2,
          locale: NS,
        }, createBalance(ctx)))
      },
    }
  },
})
