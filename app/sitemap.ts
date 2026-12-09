import type { MetadataRoute } from 'next';

import statuses from '@/lib/statuses';
import { getPosts } from '@/lib/posts';
import { absoluteUrl, alternatesFor } from '@/lib/site';

// The sitemap, exported to out/sitemap.xml: every page, with the language
// versions of the translated ones and the cat image of each status page.
// lastmod only on the blog, whose posts have real dates; no changefreq or
// priority. See specs/0005-sitemap.
export const dynamic = 'force-static';

// lastModified is a YYYY-MM-DD string: Next writes a string as it is, but a
// Date as a full timestamp
function entry(
  pathname: string,
  { images, lastModified }: { images?: string[]; lastModified?: string } = {},
): MetadataRoute.Sitemap[number] {
  const { canonical, languages } = alternatesFor(pathname);
  return {
    url: canonical,
    ...(lastModified && { lastModified }),
    ...(languages && { alternates: { languages } }),
    ...(images && { images }),
  };
}

export default function sitemap(): MetadataRoute.Sitemap {
  const codes = Object.keys(statuses);
  const statusEntries = (prefix: string) =>
    codes.map((code) =>
      entry(`${prefix}/status/${code}`, { images: [absoluteUrl(`/images/${code}.jpg`)] }),
    );

  // newest first, so the first post has the newest publication date: when
  // the list on /blog last changed
  const posts = getPosts();

  return [
    entry('/'),
    entry('/ca'),
    ...statusEntries(''),
    ...statusEntries('/ca'),
    entry('/about'),
    entry('/ca/about'),
    entry('/blog', { lastModified: posts[0]?.date }),
    ...posts.map((post) =>
      entry(`/blog/${post.slug}`, { lastModified: post.updated ?? post.date }),
    ),
  ];
}
