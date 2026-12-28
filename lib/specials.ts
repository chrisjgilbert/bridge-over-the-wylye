// Manually checked against the linked operator itineraries on 28 December 2026.
// Only include journeys advertised as steam on the Salisbury–Westbury leg.
// A tour date alone must never become a timed crossing.
export const specials=[
  {day:"2027-04-24",name:"The Great Britain XIX",route:"Salisbury → Westbury, on to Cardiff",
    source:"https://www.railwaytouring.net/the-great-britain-XIX"},
  {day:"2027-05-22",name:"The Atlantic Coast Express",route:"Westbury → Salisbury, returning to London Waterloo",
    source:"https://www.railwaytouring.net/ace-22-05-27"}
];

export function upcomingSpecials(today:string){
  return specials.filter(t=>t.day>=today).sort((a,b)=>a.day.localeCompare(b.day));
}
