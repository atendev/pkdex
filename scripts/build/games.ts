import type { GameId, Generation, Game } from "@types"
import type { RawGameVersion } from "../pipeline/rawTypes"


export const buildGames = (rawGames: readonly RawGameVersion[]): Game[] => {
  const games: Game[] = []

  console.log(`    processing ${rawGames.length} games...`)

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

  return games
}
