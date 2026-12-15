<div align="center">

<img src="assets/t-lyn/mark.svg" width="72" alt="">

# T-Lyn Robotics

**Safe robots that find their way without GPS**

Website and robot builder of T-Lyn Robotics, a robotics spinoff of [PAIRS Lab](https://pairs-lab.github.io/), VNU University of Engineering and Technology, Hanoi

[Live site](https://t-lyn-robotics.github.io/) &nbsp;|&nbsp; [English site](en/index.html) &nbsp;|&nbsp; [Trang tiếng Việt](vi/index.html) &nbsp;|&nbsp; [Robot builder](en/builder.html) &nbsp;|&nbsp; [PAIRS Lab](https://pairs-lab.github.io/)

<img src=".github/teaser.jpg" width="100%" alt="T-Lyn Robotics home page with a drone, a rover and an underwater robot along a Vietnamese coast">

</div>

T-Lyn Robotics builds aerial, ground and underwater robots that map their surroundings, navigate on board and work safely beside people, for inspection, farming, disaster response, security and research in Vietnam. This repository holds the company website. It is a static site in English and Vietnamese with no build step, so it runs for free on GitHub Pages or Cloudflare Pages.

<details>
<summary><b>Contents</b></summary>

- [Highlights](#highlights)
- [Quick start](#quick-start)
- [Deploy for free](#deploy-for-free)
- [Robot builder](#robot-builder)
- [Edit content](#edit-content)
- [Checks](#checks)
- [Repository structure](#repository-structure)
- [Credits](#credits)
- [Contact](#contact)

</details>

## Highlights

| | |
|---|---|
| Pages | Home, Platforms, Applications, Technology, About, Contact and Robot builder |
| Languages | English and Vietnamese, with a switch on every page |
| Applications | Twelve jobs in Vietnam, each with sourced facts and a ready-made build |
| Robot builder | Pick parts, see checks with sources, then share the build as a link, PDF, email or Zalo message |
| Privacy | No cookies, no trackers and no forms. The language choice stays in the browser |
| Cost | Zero. Plain HTML, CSS and JavaScript, a self-hosted font and no paid service |

## Quick start

```bash
git clone <your-repo-url> t-lyn-site
cd t-lyn-site
python3 -m http.server 8000
```

Then open `http://localhost:8000` in a browser. Any static file server works.

## Deploy for free

This repository is the organization site of [t-lyn-robotics](https://github.com/t-lyn-robotics), so GitHub Pages serves it at https://t-lyn-robotics.github.io/.

**GitHub Pages**

1. Keep the repository public. On the free plan Pages publishes only public repositories.
2. Open Settings, then Pages.
3. Under Build and deployment, pick Deploy from a branch, then `main` and `/ (root)`, and save.
4. Each push to `main` updates the site within a few minutes.

**Search Console.** Google verifies the site through `google3be313e9f0500375.html` at the root, so keep that file. The sitemap is `sitemap.xml`.

**Cloudflare Pages.** Connect the repository, leave the build command empty and set the output directory to `/`.

**Custom domain (optional).** Point a domain you own at GitHub Pages and add a `CNAME` file with that domain. Then replace `https://t-lyn-robotics.github.io/` in the page heads and in `SITE_URL` in `tools/check-site.mjs`.

## Robot builder

The builder lives in `en/builder.html` and `vi/builder.html` and runs on three modules.

| File | Role |
|---|---|
| `assets/js/builder-data.mjs` | Parts, jobs, rules and every source link, in English and Vietnamese |
| `assets/js/builder-core.mjs` | Checks, totals, the build sheet and the page address, with no page code |
| `assets/js/builder-ui.mjs` | Page behaviour, keyboard use and the mobile panel |

Each check is a must-fix, a warning or a note, and cites its source. The build is stored in the page address, so a link such as `en/builder.html#preset=dam` opens a ready-made build. The builder shows no prices or flight times. An engineer confirms those in the quote.

## Edit content

- Each page exists as `en/<page>.html` and `vi/<page>.html` with the same name. Change both, then run the checks. A new page also needs a canonical link and an entry in `sitemap.xml`.
- Facts carry a source line with the outlet and month. Keep it when you edit a fact.
- Replace the contact placeholders before launch (`hello@example.com`, `+84 000 000 000` and the Facebook link). `node tools/check-site.mjs --final` lists every one.
- Colours, type and spacing are tokens at the top of `assets/css/base.css` (all pages) and `assets/css/site.css` (inner pages).

## Checks

```bash
node --test tests/builder-core.test.mjs   # builder unit tests
node tools/check-site.mjs                 # links, language pairs, headings, alt text, colons
node tools/check-site.mjs --final         # also fails on placeholders, run before launch
```

GitHub Actions runs the first two on every push to `main` (`.github/workflows/site-check.yml`). Full links to `https://t-lyn-robotics.github.io/` in the page heads are checked as local files.

## Repository structure

```text
index.html            language chooser (saved choice first, then browser language)
404.html              bilingual not-found page
en/  vi/              the pages, same file names in each language
assets/css/           base.css (header, footer, buttons), home.css, site.css, builder.css
assets/js/            site.js, home.js and the builder modules
assets/t-lyn/         logo, home images and share images
assets/img/parts/     builder part photos, the makers' own product images
assets/fonts/         Manrope (SIL Open Font License)
tests/                builder unit tests
tools/                site checker
.github/workflows/    site checks on GitHub Actions
```

## Credits

- [PAIRS Lab](https://pairs-lab.github.io/), VNU University of Engineering and Technology, for the navigation research behind the company.
- Drones fly with the [MRS UAV System](https://github.com/ctu-mrs/mrs_uav_system) by the Multi-robot Systems Group, Czech Technical University in Prague (BSD 3-Clause), together with [PX4](https://px4.io/) and [ROS 2](https://www.ros.org/).
- [Manrope](https://github.com/googlefonts/manrope) by The Manrope Project Authors, under the SIL Open Font License 1.1.
- Part photos in the builder are the makers' own product images, credited and linked on each card. Maker figures are linked next to each value.

## Contact

`hello@example.com` (placeholder until the company address is set)
