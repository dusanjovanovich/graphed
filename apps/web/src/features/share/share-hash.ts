// whether a hash (without the #) looks like a share link at all
export const isShareHash = (hash: string) => /^v\d+\./.test(hash)
