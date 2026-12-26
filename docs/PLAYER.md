# Kervalent field guide

Kervalent is a strategy game about changing the map and watching settlements respond. You move, turn, anchor and connect islands. Their residents choose work, make goods, set prices, arrange cargo, build and migrate. A bridge gives merchants another route; it does not tell them what to trade.

![Solmere and Cairn connected by a timber bridge](../media/harbor.jpg)

This guide covers the first crossing, the controls, the economic signals and every game mode. The same quick guide is available from the book button in the game. Press **I** to open it.

## Start in five minutes

1. Open the main menu, choose **Journey**, then open **The grain crossing**. The clock starts running, so pause it before planning.
2. Select **Solmere**, the farming island, by clicking its land or name. Drag it toward **Cairn**, the port that needs grain. Move it only far enough to bring the coasts close together.
3. Look for a dashed route. When the crossing becomes eligible for a bridge, it turns gold. Choose **Bind** and select Cairn if the game asks for the other shore.
4. Press **Play**. Watch the objective under the title. Use **2×** or **4×** to advance faster; pause again whenever you want to plan.
5. Select Cairn and choose **Inspect port**. Compare Grain in **Store**, **Inbound** and **Landed**. The goal is counted when cargo reaches Cairn, not when a ship is ordered.

If no route appears, bring the islands closer. If a move is blocked, check whether the island is anchored or connected by a bridge. Release the anchor or cut the bridge before moving it farther.

## Read the screen

| Area | What it tells you |
| --- | --- |
| Objective card | The current goal, the condition to meet and live progress. Multiweek goals show their current streak. Collapse the card when it covers the map. |
| Island names | Select a settlement. The detail card shows its population, food coverage, anchor state, number of routes and exposure. |
| Action bar | Move, rotate, anchor, bind, sever or forecast. The highlighted button is the selected tool. |
| Clock | Pause or resume and choose 1×, 2× or 4× speed. The label shows game year and week. |
| Top-right buttons | History and branches, saved worlds, audio and settings. The book opens this field guide. |
| Atlas | Change the information drawn over the map. |
| Flask | Open the Observatory for trends, routes, weather, accounting and renderer measurements. |

The simulation advances one week every 1.8 seconds at 1×. Opening a dialog pauses it. A long frame does not create extra hidden weeks.

## Move and connect islands

| Action | What to do | What changes |
| --- | --- | --- |
| **Move** | Select Move, then drag an island. You can also select it and tap an arrow key. | Changes the coast position. A close pair can trade by sea; geography and current still matter. |
| **Rotate** | Select an island and choose Rotate. Repeat to turn it another 30 degrees. | Turns the island’s quay. Facing two quays toward each other can increase route capacity. The port register shows the facing value. |
| **Anchor** | Select an island and choose Anchor. Choose it again to release. | Stops drift and turning. Moorings reduce that endpoint’s route capacity by 13%. |
| **Bind** | Select an eligible shore, choose Bind and select the neighbor if prompted. | Builds a persistent bridge between the shores. It resists separation while the bridge is intact. |
| **Sever** | Select a bridged shore, choose Sever and select the neighbor if prompted. | Removes the bridge. Ships already booked still finish their agreed trip; new orders need another open route. |
| **Forecast** | Turn Forecast on, then choose another action. | Compares that action with waiting across seven paired weather paths over twelve weeks. Accept the proposal to act, or close it to leave the world unchanged. |

A dashed line shows an available sea connection. A gold line marks a bridge opportunity. Existing bridges, coast separation, anchors and world edges can restrict movement. A map link is only a route: demand, prices, stock, travel cost, quay service and congestion still determine whether cargo moves.

## Follow one shipment

Trade has several steps, so a low stock number can lag behind a useful decision:

1. A settlement produces goods and keeps some for its own reserves.
2. A neighboring settlement can bid for surplus goods when the price difference covers freight.
3. An order reserves capacity along a route and appears as **Inbound** for the destination.
4. Cargo waits for quay service, then travels for its booked duration.
5. On arrival it is added to the destination’s **Store** and counted as **Landed**.

Use **Inspect port** to see a ward’s stock, incoming amount, price, latest production and landed goods. A high price often signals scarce local supply. A growing queue means cargo is waiting to load. An incoming shipment is not the same as cargo already available. A bridge cut after booking does not cancel a ship.

To diagnose a shortage, check Provisions first, then inspect food and water at the affected port. Compare **Store** and **Inbound**. If both are low, find a producer. If a useful order exists but is still queued, improve the route or reduce competition for the quay. If the destination has goods but coverage remains poor, inspect other wards and their incoming cargo.

## Atlas and Observatory

Choose one of the five **Atlas** layers:

- **Atlas**: island names and the normal map view.
- **Trade**: visible route connections.
- **Provisions**: food and water coverage; a warning mark identifies a port that is short on supplies.
- **Weather**: local exposure and storm conditions.
- **People**: settlement population.

The Observatory’s six tabs answer different questions:

- **Trends** plots population, share fed, cumulative deliveries and average exposure for recent weeks.
- **Trade** lists cumulative cargo by origin and destination, active shipments and cargo waiting at quays.
- **Networks** shows connected groups, vulnerable cuts, effective resistance and the weighted graph Laplacian.
- **Climate** shows the weather field and each island’s temperature, rain, wetness, vegetation, risk and damage.
- **Ledger** compares goods created and used, unmet reserves, population changes and balance errors.
- **Runtime** records recent simulation and frame timing, draw calls, triangles, geometry and solver diagnostics.

Use the port register for a single island. Use the Observatory when you want to compare the whole world or check why an apparently open route is not moving cargo.

## Game modes

### Journey

Journey has twelve handcrafted objectives. You can start any chapter from the menu. Some goals require a condition to hold for several consecutive weeks; losing it resets the streak. After a win, continue playing or start the next chapter.

| Chapter | Goal | Useful first thought |
| --- | --- | --- |
| 1. The grain crossing | Bind Solmere to Cairn and land 6 grain there. | Bring the two shores close, bind them and wait for cargo to arrive. |
| 2. A steady harbor | Anchor two trading islands and deliver 28 units. | Keep two useful ports close and make sure they can both trade. |
| 3. Facing the wind | Face two harbors toward each other and deliver 40 units. | Rotate the two quays, then check their facing value in the port register. |
| 4. The long road | Connect six islands in one trade network for 6 weeks. | Connect clusters until all six are in the same network. |
| 5. The bread line | Feed every island at 92% or better for 8 weeks. | Watch Provisions and link food producers to islands with unmet needs. |
| 6. Three spans | Maintain three bridges and deliver 90 units. | Keep three bridges intact while leaving capacity for useful trade. |
| 7. Cut the cord | Cut Cairn’s old span, connect it elsewhere and land 16 units there. | Remove the Solmere link, then find a different supplier for Cairn. |
| 8. Shelter belt | Keep four islands anchored with average exposure below 35% for 6 weeks. | Use Weather to find calmer positions before anchoring. |
| 9. New roofs | Grow population by 3% with four active trading islands. | Maintain supplies and connect islands that can support homes and work. |
| 10. The iron road | Ship 12 iron or tools and sustain two bridges. | Connect a mine and smithy, then keep two bridges open while cargo lands. |
| 11. Two horizons | Keep exactly two trade networks of at least three islands each for 10 weeks. | Build two separate groups and avoid a bridge that joins them. |
| 12. The common sea | Connect all nine islands, feed them at 85% and hold two bridges for 12 weeks. | Keep the whole network supplied and resilient, not just connected. |

### Survival

Weather becomes more hostile over time. The run ends if population falls below 68% of its starting value or supply stays below 70% for eight consecutive weeks. Track Provisions and Weather together. A connection can improve access while exposing a harbor to more risk.

### Sandbox

Choose a numeric seed, 3–48 islands, 3–120 settlements, storm forcing, drift, population scale and starting stores. There is at least one settlement per island. The same seed and settings create the same starting world in this game version.

While playing, open the menu and choose **Change conditions** to alter storm forcing or drift, add 25 units of a selected good, or settle 10 people on the selected island. If nothing is selected, additions go to Solmere. Sandbox has no win condition, so it is useful for experiments and free play.

### Daily World

The UTC date and game version choose that day’s starting challenge. Your best score is stored locally in the browser; there is no shared leaderboard. Use **Export seed** to give someone the same starting world. A seed starts at week zero and does not include your decisions.

The score adds 10 per resident, 2 per delivered unit and up to 500 for average supply. Actions cost 25 points. Journey and Daily World lose 8 points per week; Survival adds 25 per week. The final value is rounded to a whole number and cannot be below zero.

## Forecast, history and saves

Forecast shows sampled differences between acting and waiting. Positive cargo means more was delivered in the intervention samples. Negative exposure means lower average risk. A range that crosses zero means outcomes varied in direction or included no change. These are estimates from a small sample, not guarantees.

**History and branches** lets you seek to a week, inspect the reconstructed replay, branch from that week or undo the most recent decision. Seeking includes actions taken during the selected week. Branching saves the current timeline first and leaves the older line available in Saved worlds. Restored worlds start paused.

**Saved worlds** offers:

- **Save checkpoint** to keep a named point in this browser.
- **Export world** to download the starting setup and recorded decisions as JSON.
- **Export seed** to share only the starting conditions.
- **Import** to load a compatible JSON file.
- **Load** and **Delete** for stored checkpoints.

The game keeps a rolling recovery save after interventions and every five weeks. A new session protects the previous recovery until you take control. Browser storage can be cleared or unavailable, so export important worlds before moving to another device, browser profile or site address.

Imports must match the game version. Current files are limited to 1.5 MB, 12,000 decisions, one million weeks and 512 recorded ancestor weeks. Large histories can take time to rebuild. Close the import dialog to cancel reconstruction.

## Controls

| Intent | Mouse or touch | Keyboard |
| --- | --- | --- |
| Select an island | Tap or click land or its name | Tab to an island name, then Enter |
| Move selected island | Choose Move and drag land | Arrow keys move the selected island |
| Rotate selected island | Choose Rotate | R |
| Anchor or release | Choose Anchor | A |
| Bind a nearby island | Choose Bind, then the target | B, then choose the target |
| Sever a bridge | Choose Sever, then the target | X, then choose the target |
| Forecast an action | Choose Forecast, then another tool | F, then choose another action |
| Pan the map | Drag open water | Shift + arrow keys, or arrows with no island selected |
| Zoom | Scroll, pinch or use + / − | + / − |
| Orbit the camera | Right-drag or Shift-drag | Q / E |
| Reset the camera | Tap the compass | Home |
| Pause or resume | Use the clock button | Space when the sea has focus |
| Clear selection | Tap open water | Escape |
| Open this guide | Use the book button | I |

On a touch screen, drag land to move it and use two fingers to zoom. A keyboard user can navigate the island names with Tab and Enter, then use the action keys. While a dialog is open, use its buttons and controls; world shortcuts are suspended.

## Settings and accessibility

Open **Settings** for graphics quality (**Auto**, **High** or **Low**), reduced motion, island-name labels, high contrast and day/night lighting. Sound has separate master, music, environment and effects levels, plus a mute option. Audio starts after a user gesture.

Kervalent needs a browser with WebGL 2 for 3D play. If the renderer cannot start, check hardware acceleration or try another current browser. The offline HTML includes the game and assets; no account, game server, tracking or remote asset request is required.

## Helpful habits

- Pause before changing geography. Movement and time pressure are easier to manage separately.
- Look at a port’s stock and inbound cargo before moving another island.
- Check a queue before connecting more trade through an already busy quay.
- Turn piers toward their regular partners and use bridges where drift would break an important route.
- Anchor only when stability is valuable enough to accept the capacity cost.
- Keep more than one route into an island that depends on a scarce supplier.
- Use Forecast when you are unsure whether a move is better than waiting.
- Save before experimenting with a long history; branches preserve alternate outcomes.

## Common questions

**Why is my bridge carrying nothing?** A bridge makes a route possible. It does not create supply or demand. Check source surplus, destination stock, prices, route cost and quay queues.

**Why did a ship keep moving after I cut its bridge?** Booked cargo keeps its agreed route and duration. The cut stops new orders from using that span.

**Why can’t I move an island?** It may be anchored, constrained by a bridge, too close to another coast or at the edge of the map. Release its anchor or cut the span, then try a shorter move.

**Why did my Journey streak reset?** The objective condition must remain true for the full run of weeks. If it fails for one week, the streak begins again.

**Where is my Daily World score?** It is stored in this browser. Clearing site data, changing browsers or using another device creates a separate record.

**Can I share a world?** Export a seed for a fresh challenge or export the full world to include its recorded decisions. The recipient needs a compatible game version.

**Does opening the game file work offline?** Yes. Open `Kervalent.html` in a WebGL 2 browser. Browser file-storage rules vary, so use Export world for portable backups.

## Glossary

| Term | Meaning |
| --- | --- |
| **Bind / bridge** | A persistent connection between two nearby islands. |
| **Coast / gap** | The shoreline edge and the water distance between two islands. |
| **Exposure / risk** | The island’s current storm-related hazard reading. |
| **Facing** | How directly two quays point toward their route. Values nearer 1 mean better alignment. |
| **Inbound** | Goods promised to a settlement but not yet unloaded into its store. |
| **Landed** | Cargo that has completed its trip and reached a settlement. |
| **Quay / harbor service** | The rate at which a port can load waiting cargo. |
| **Route capacity** | The amount of cargo the links in a route can carry. |
| **Seed** | A number that selects a reproducible starting world for this game version. |
| **Ward** | One settlement’s population, stores, workers and industries. An island can hold several wards. |

For the systems behind production, routing and population, see the [engine tour](ENGINE.md) and [mathematical model](MATHEMATICS.md). For building and testing the project, see the [developer guide](DEVELOPMENT.md).
