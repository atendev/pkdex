// Bridge until the client rewrite deletes src/dex: the old flat data/*.json files are no longer built (spec 13.2).
declare module "*/data/pokemon.json" {
  const value: any;
  export default value;
}
declare module "*/data/moves.json" {
  const value: any;
  export default value;
}
declare module "*/data/items.json" {
  const value: any;
  export default value;
}
declare module "*/data/evolutions.json" {
  const value: any;
  export default value;
}
declare module "*/data/abilities.json" {
  const value: any;
  export default value;
}
declare module "*/data/learnsets.json" {
  const value: any;
  export default value;
}
declare module "*/data/natures.json" {
  const value: any;
  export default value;
}
declare module "*/data/types.json" {
  const value: any;
  export default value;
}
declare module "*/data/locations.json" {
  const value: any;
  export default value;
}
declare module "*/data/pokedexes.json" {
  const value: any;
  export default value;
}
declare module "*/data/games.json" {
  const value: any;
  export default value;
}
