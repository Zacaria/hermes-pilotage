# Hermes shape and icons

The page follows the client. As of Hermes `3158e0779a`, the portal radius tokens are:

| Page variable | Portal token | Portal value | Classic fallback |
| --- | --- | --- | --- |
| `--r-chip` | `--portal-radius-chip` | 2px | `--radius-xs` |
| `--r-control` | `--portal-radius-control` | 3px | `--radius-sm` |
| `--r-card` | `--portal-radius-settings-card` | 15px | `--radius-xl` |
| `--r-floating` | `--portal-radius-floating` | 8px | `--radius-lg` |
| `--r-round` | `--portal-radius-round` | 999px | 999px |

Icons use `HOST` → `sdk.icons`, then `PIXEL` → `sdk.PixelIcon` in the portal shell, otherwise inline Lucide paths. LinkedIn and X show the bold text marks « in » and « 𝕏 » in the accent colour (owner choice, 16 Dec 2026); Facebook and Instagram brand logos remain inline. The portal shell can change while the page is open.

## Loading states

Each read should show `sk` / `loadingBox` shaped like its component from the first frame. Keep old content with a small skeleton during refresh; distinguish errors from empty results. Glints run even under reduced motion.

The overview deck keeps cached questions readable and navigable while checking them. Reply and other card-changing controls stay disabled until a fresh overview arrives; a failed check leaves them disabled and shows the read error. Later refreshes retain access to the already verified questions.
