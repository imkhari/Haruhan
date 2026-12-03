declare module 'xml2js' {
  export function parseStringPromise(xml: string, options: { explicitArray: boolean; trim: boolean }): Promise<unknown>
}
