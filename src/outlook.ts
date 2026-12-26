import { forecast } from './sim.ts'
import type { Act, World } from './world.ts'
self.onmessage = ({ data }: { data: { world: World; move: Act } }) =>
  self.postMessage(forecast(data.world, data.move))
