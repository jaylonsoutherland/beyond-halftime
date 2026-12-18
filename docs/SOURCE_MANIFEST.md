# Source manifest

Institution rows in [data/bands.json](../data/bands.json) record source URLs for the athletic affiliation and the marching program. All 47 members of the four core conferences are listed, including Spring Hill College, a non-HBCU SIAC member. Six additional institutions cover CAA, OVC and NAIA conferences. Unknown band status is retained as an administrative review item.

- [SWAC member institutions](https://swac.org/sports/2020/5/21/GEN_0521203000.aspx)
- [MEAC membership and history](https://meacsports.com/sports/2017/9/8/About%20The%20MEAC_0908173619.aspx)
- [SIAC 2026 membership](https://thesiac.com/news/2026/8/13/general-siac-announces-contract-extension-for-commissioner-anthony-holloman-through-2029.aspx)
- [SIAC band directory](https://thesiac.com/sports/2024/8/8/SIAC%20Bands.aspx)
- [CIAA membership](https://theciaa.com/sports/2021/3/23/Membership.aspx)
- [Band of the Year rankings](https://bandoftheyear.com/rankings/) and [November 2026 release](https://bandoftheyear.com/southern-virginia-state-and-pebblebrook-lead-november-band-of-the-year-rankings/). Rankings use the publisher's division designations, which can differ from NCAA or NAIA classifications. October publication dates are unset.
- The 2026 collegiate finals are sourced from [North Carolina A&T’s Division I announcement](https://www.ncat.edu/news/2026/11/red-lobster-band-finals.php) and [HBCU Gameday’s finalist coverage, including Albany State’s band director](https://hbcugameday.com/2026/11/24/hbcu-bands-to-battle-for-red-lobster-band-of-the-year-in-atlanta/). The [official stadium listing](https://www.mercedesbenzstadium.com/events/band-of-the-year-3) confirms the location, date, and start time.
- [Sonic Boom of the South](https://commons.wikimedia.org/wiki/File:Sonic_Boom_of_the_South.jpg) by 2C2K Photography, [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/). Homepage treatment crops, desaturates and overlays the photo.
- The homepage hero backdrop is a silent animated crop of the same Sonic Boom of the South photograph. The clip adds a slow push-in, horizontal drift, color grade and vignette.
- [School logo manifest](../data/school-logos.json) maps each institution to its athletic conference page and the original athletics mark provided there. The site serves resized local PNG copies for school identification. School marks belong to their respective owners.

- The [conference directory data](../frontend/src/conference-data.ts) uses the 2026 league tables to verify the school groupings. The band pages show the six MEAC schools, SWAC East and West, and one alphabetical list each for CIAA and SIAC. The core conference logos come from the corresponding league sites.
- [Band section names](../frontend/src/band-sections.ts) link to the supporting band, university, alumni, or performance evidence. For drumline matchups, the wishlist uses the school name where a section nickname remains unverified.

