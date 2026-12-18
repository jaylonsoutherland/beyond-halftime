export type SectionFamily = 'percussion'|'brass'|'woodwinds'
type NamedSection = {family:SectionFamily; name:string; instrument?:string; source:string}
const oceanAlumni = 'https://www.tsuoceanalumni.com/ocean-alumni-store.html'
const hamptonBrass = 'https://www.humarchingforce.com/?p=119'
const aggieArchive = 'https://ncatsualumni.org/bluford-library-archives-the-legend-of-cold-steel/'

const sections: Record<string,NamedSection[]> = {
  aamu:[{family:'percussion',name:'S.T.I.X. Inc.',source:'https://www.youtube.com/channel/UCQohyIW-g_sl47JYNQA2dIw'}],
  alst:[{family:'percussion',name:'TTB',source:'https://hbcuconnect.com/member/352476/soncel-ra-bankston'}],
  fortvalley:[{family:'percussion',name:'Archaic Pulse',source:'https://www.youtube.com/watch?v=x4gEWviRbAo'}],
  grambling:[{family:'percussion',name:'Chocolate Thunder',source:'https://s3.us-east-2.amazonaws.com/sidearm.nextgen.sites/gsutigers.com/documents/2026/7/15/2026_Grambling_State_Footbal_Fact_Book__2_.pdf'}],
  mvsu:[
    {family:'percussion',name:'Soul Section',source:'https://www.youtube.com/watch?v=PGyW1SmU6VI'},
    {family:'brass',instrument:'Sousaphones',name:'SWAC Hamma',source:'https://www.youtube.com/watch?v=WBKnjL-9ABw'},
  ],
  prairie:[{family:'percussion',name:'Marching Storm Drumline (MSD)',source:'https://www.pvamu.edu/marchingstorm/marchingstormstaff-2/'}],
  alcorn:[{family:'percussion',name:'Tower of Power',source:'https://www.youtube.com/watch?v=zxVCMmPOHgo'}],
  bcu:[{family:'percussion',name:'Sudden Impact',source:'https://perkins-es.pcsb.org/clubs-and-activities/perkins-alumni/christopher-holloway'}],
  bowie:[{family:'percussion',name:'Perfect Storm Drumline',source:'https://www.youtube.com/watch?v=OeNoMGmyneg'}],
  delaware:[{family:'percussion',name:'The Eye of the Storm',source:'https://chess.desu.edu/sites/chess/files/music_newsletter_sp21.pdf'}],
  famu:[{family:'percussion',name:'Z-28',source:'https://www.youtube.com/watch?v=C9CsFKu19Es'}],
  hampton:[
    {family:'percussion',name:'Sticky Situation',source:'https://www.humarchingforce.com/hubc-clinicians'},
    {family:'brass',instrument:'Trumpets',name:'BRASS-D',source:hamptonBrass},
    {family:'brass',instrument:'Mellophones',name:'PHONE-PHI',source:hamptonBrass},
    {family:'brass',instrument:'Trombones',name:'SLIDE-FORCE',source:hamptonBrass},
    {family:'brass',instrument:'Baritones and euphoniums',name:'E.U.',source:hamptonBrass},
    {family:'brass',instrument:'Sousaphones',name:'LOW-DOWN',source:hamptonBrass},
  ],
  howard:[{family:'percussion',name:'Thunder Machine',source:'https://finearts.howard.edu/a-day-with-showtime'}],
  jackson:[
    {family:'percussion',name:'War and Thunder',source:'https://sites.jsums.edu/sonicboom/band-ensembles/'},
    {family:'brass',instrument:'Sousaphones',name:'Dawg Team',source:'https://www.youtube.com/watch?v=JnUElHb-wos'},
  ],
  lane:[{family:'percussion',name:'Bloody Rain',source:'https://www.youtube.com/watch?v=S5kPLPMn32Y'}],
  langston:[{family:'percussion',name:'D.E.N. Drumline',source:'https://www.youtube.com/watch?v=S5kPLPMn32Y'}],
  livingstone:[{family:'percussion',name:'System Blue Drumline',source:'https://news.hbcusince.com/2022/09/5-hbcu-band-students-speak-on-band-life-what-to-know-before-joining-and-balance/'}],
  miles:[{family:'percussion',name:'24 Karat Percussion Section',source:'https://www.miles.edu/place-belong-our-hbcu-culture/purple-marching-machine'}],
  ncat:[
    {family:'percussion',name:'Cold Steel Drumline',source:'https://www.ncat.edu/campus-life/student-affairs/departments/blue-and-gold-marching-machine/about-us/sections.php'},
    {family:'brass',instrument:'Trumpets',name:'Scream Machine',source:aggieArchive},
    {family:'woodwinds',name:'Ebony Kings and Queens',source:aggieArchive},
  ],
  nccu:[{family:'percussion',name:'DOA',source:'https://www.youtube.com/watch?v=P5ZqSeutBKM'}],
  norfolk:[{family:'percussion',name:'Million Dollar Funk Squad',source:'https://www.nsu.edu/spartan-legion/about'}],
  savannah:[{family:'percussion',name:'Smoove Groove',source:'https://www.youtube.com/watch?v=DUtyaU77MwU'}],
  scsu:[{family:'percussion',name:'Bongo Brothers',source:'https://www.youtube.com/watch?v=WvOxBwYXl6w'}],
  southern:[{family:'percussion',name:'Funk Factory',source:'https://www.youtube.com/watch?v=8kKfaYMAyl8'}],
  talladega:[{family:'percussion',name:'Renegade Rebels',source:'https://www.youtube.com/watch?v=S2ybES3WU9I'}],
  txsu:[
    {family:'percussion',name:'Funk Train',source:oceanAlumni},
    {family:'brass',instrument:'Trombones',name:'Ocean Express',source:oceanAlumni},
    {family:'brass',instrument:'Tubas',name:'Platinum Funk',source:oceanAlumni},
    {family:'brass',instrument:'Baritones',name:'Baditude',source:oceanAlumni},
    {family:'woodwinds',instrument:'Clarinets',name:'Screaming Demons',source:oceanAlumni},
  ],
  uapb:[{family:'percussion',name:'Krank',source:'https://www.youtube.com/watch?v=aMQ-RJQpjQw'}],
}

export function bandSections(id:string,family?:SectionFamily) {
  const names=sections[id] || []
  return family ? names.filter(section=>section.family===family) : names
}

