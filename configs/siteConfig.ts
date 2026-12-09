const siteUrl = process.env.NUXT_PUBLIC_SITE_URL || 'https://office.withmarkdown.com'
const baseURL = process.env.NUXT_APP_BASE_URL || '/'

export const siteConfig = {
  name: 'Markdown Office',
  shortName: 'MarkdownOffice',
  cacheId: 'markdown-office',
  // Set to false to hide the Beta label throughout the app.
  beta: true,
  title: 'Markdown Office — Write Documents in Markdown',
  description:
    'A local-first editor for writing any document in Markdown — books, papers, resumes — with live page preview and clean PDF, HTML, and DOCX exports.',
  image: `${siteUrl}${baseURL}og-image.png`,
  url: siteUrl,
  baseURL,
  iconifyScriptURL: 'https://code.iconify.design/iconify-icon/3.0.2/iconify-icon.min.js',
}
