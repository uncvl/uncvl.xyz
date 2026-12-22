// Defaults for people pages: src/artists/<slug>.md -> /people/<slug>/
export default {
  layout: "artist.njk",
  eleventyComputed: {
    slug: (data) => data.page.fileSlug,
    permalink: (data) => `/people/${data.page.fileSlug}/`,
    title: (data) => data.name,
  },
};
