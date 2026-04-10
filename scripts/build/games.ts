import type { GameId, Generation } from "../../src/types"
import type { Game } from "../../src/types/game"
import { fetchGameVersions, type RawGameVersion } from "../utils/pokeapi"
import { writeDataFile } from "../utils/write"


export const buildGames = async () => {
  const games: Game[] = []
  const rawGames = await fetchGameVersions() as RawGameVersion[]

  console.log(`  processing ${rawGames.length} games...`)

  for (const game of rawGames) {
    games.push({
      id: game.name as GameId,
      name: game.versionnames[0]!.name,
      generation: game.versiongroup.generation.id as Generation,
      regions: game.versiongroup.versiongroupregions.map(vgr => vgr.region.name),
      sortOrder: game.versiongroup.order,
      versionGroup: game.versiongroup.name,
    } as Game)
  }

  console.log(`  writing games.json...`)
  await writeDataFile('games.json', games)
}
