// The last part of a story's link, made from its title.
export const address = p => p.slug ||
  p.title.toLowerCase().replace(/[’']/g,'').replace(/[^a-z0-9]+/g,'-').replace(/-$/,'')
