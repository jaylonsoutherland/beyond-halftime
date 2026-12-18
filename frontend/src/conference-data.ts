export const conferenceSeason = 2026

// Football rosters are separate from full athletic membership.
export const conferenceDirectories = [
  {
    id:'SWAC', name:'Southwestern Athletic Conference', division:'NCAA Division I',
    source:'https://swac.org/standings.aspx?path=football',
    groups:[
      {label:'East Division', schools:['aamu','alst','bcu','famu','jackson','mvsu']},
      {label:'West Division', schools:['alcorn','grambling','prairie','southern','txsu','uapb']},
    ],
  },
  {
    id:'MEAC', name:'Mid-Eastern Athletic Conference', division:'NCAA Division I',
    source:'https://meacsports.com/standings.aspx?path=football',
    groups:[{label:'Band programs',schools:['delaware','howard','morgan','norfolk','nccu','scsu']}],
  },
  {
    id:'SIAC', name:'Southern Intercollegiate Athletic Conference', division:'NCAA Division II',
    source:'https://thesiac.com/standings.aspx?path=fball',
    groups:[{label:'Band programs',schools:['albany','allen','benedict','central','clark','edward','fortvalley','kentucky','lane','miles','morehouse','savannah','tuskegee']}],
  },
  {
    id:'CIAA', name:'Central Intercollegiate Athletic Association', division:'NCAA Division II',
    source:'https://theciaa.com/sports/football/standings',
    groups:[{label:'Band programs',schools:['bluefield','bowie','ecsu','fayetteville','jcsu','lincoln','livingstone','shaw','virginiastate','virginiaunion','wssu']}],
  },
]

