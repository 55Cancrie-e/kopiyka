import fsd from '@feature-sliced/steiger-plugin'
import { defineConfig } from 'steiger'

export default defineConfig([
  ...fsd.configs.recommended,
  {
    // The fake backend and test helpers sit outside the FSD layers on purpose.
    ignores: ['src/server/**', 'src/test/**', 'src/main.tsx'],
  },
])
