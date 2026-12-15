export interface BanglaCore {
  avroConvert(text: string): string
  bijoyConvert(keys: string): string
  banglishConvert(text: string): string
  BIJOY: Record<string, string>
}
declare const core: BanglaCore
export default core
