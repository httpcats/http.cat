# HTTP Cats is 15

Fifteen years ago, HTTP Cats went live. The idea is still the same: a cat for
every HTTP status code, one URL away. Looking back, it still feels a little
surreal that a tiny site I put together in an evening is here fifteen years
later.

It started with [Tomomi Imura](https://girliemac.com)'s
[HTTP Status Cats](https://www.flickr.com/photos/girliemac/sets/72157628409467125),
which were going viral on Hacker News. I found them so funny that I wanted an
easier way to share them, and to use them in web servers whenever a given
status code came up. So I spent 20 minutes writing a very naive Node.js
server to serve the images, and deployed it to Heroku at
`httpcats.herokuapp.com`. You can still see
[the first commit](https://github.com/httpcats/http-status-cats-api/blob/f8789e5415a6128a83abf294baccf36998c0d00f/index.js),
and by that evening it was on the
[front page of Hacker News](https://news.ycombinator.com/item?id=3352698). I
still remember the thrill of seeing it there.

<figure style="margin: 2.25rem 0">
<img src="/about/heroku-2011.webp" width="900" height="270" alt="The HTTP Cats home page on Heroku in December 2011: the heading HTTP Status Cats, the usage line http://httpcats.herokuapp.com/[http_status_code], a note about adding .jpg to the URL, a list of 23 status codes from 100 to 599, and the credits: Developed by Rogério Vicente. Photos from GirlieMac.">
<figcaption style="margin-top: 0.5rem; font-size: 0.875rem; line-height: 1.5; font-style: italic; color: light-dark(#555, #bbb)">httpcats.herokuapp.com in December 2011</figcaption>
</figure>

That was the whole site: 23 status codes and a line of credits. No cards, no
logo, just the codes and their cats. It feels like a snapshot from another
internet, but the little list has kept growing. Today there are 78. A few
things happened in between:

- **2015**: http.cat got its own domain and a new home on a dedicated server.
  The Node.js app gave way to a single Nginx config, which still serves every
  cat today.
- **2017**: the cat logo arrived, and “HTTP Status Cats API” became “HTTP
  Cats.”
- **2019**: a rewrite with React brought the site's first proper design,
  with a card for each status and its cat.
- **2021**: a dark theme.
- **2026**: this blog, a [JSON API](/blog/json-api),
  [vim mode](/blog/vim-mode) and [CORS for the images](/blog/image-cors).

The [About page](/about) has the full story, with a screenshot of each
version. Seeing those old designs together is a reminder of how much the web
has changed, and how much of this little project has stayed the same.

In recent years, programming has changed drastically too. I wrote that first
server by hand, like everything else I built back then, at work and in open
source. Today I don't write HTTP Cats' code at all: every new feature starts
with a spec, and AI agents write the code from it. That has let me move the
project forward much faster than ever before. Everything in the 2026 line
above shipped in the last two months.

What hasn't changed is why HTTP Cats exists. It's still here to help
developers learn HTTP status codes in a fun way, and to prove that even the
silliest ideas can find an audience and serve a purpose.

It's still a side project, and it's still around thanks to Tomomi's idea
and to everyone who uses it, shares it and contributes to it. Thank you.
Here's to the next fifteen years!
