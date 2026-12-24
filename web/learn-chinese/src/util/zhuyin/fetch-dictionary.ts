export async function fetchDictionary(file: string) {
  const response = await fetch('/zhuyin/' + file)
  if (!response.ok || !response.body) throw new Error('Dictionary unavailable')
  const stream = response.body.pipeThrough(new DecompressionStream('gzip'))
  return new Response(stream).text()
}
