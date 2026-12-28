// Include only a steam-hauled leg via the valley. The date alone can never
// create a countdown. Keep the operator link and last itinerary check together.
export const specials=[
  {day:"2027-04-24",name:"The Great Britain XIX",from:"Salisbury",checked:"2026-12-28",
    route:"After a water stop at Salisbury, the engine heads through the valley towards Westbury and Cardiff.",
    source:"https://www.railwaytouring.net/the-great-britain-XIX"},
  {day:"2027-05-22",name:"The Atlantic Coast Express",from:"Warminster",checked:"2026-12-28",
    route:"Look for the return journey from Exeter via Bath and Westbury. The morning train takes a different route.",
    source:"https://www.railwaytouring.net/ace-22-05-27"}
];

export function upcomingSpecials(today:string){
  return specials.filter(t=>t.day>=today).sort((a,b)=>a.day.localeCompare(b.day));
}

export function reviewDue(t:typeof specials[number],today:string){
  const days=(a:string,b:string)=>(Date.parse(b)-Date.parse(a))/86400000;
  const ahead=days(today,t.day);
  return ahead>=0 && days(t.checked,today)>=(ahead<=2?1:ahead<=14?7:30);
}
