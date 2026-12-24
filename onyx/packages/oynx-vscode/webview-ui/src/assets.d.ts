declare module "*.svg" {
  const src: string
  export default src
}

declare module "*.css"
declare module "@oynx/ui/styles"

declare module "*?worker&url" {
  const src: string
  export default src
}
