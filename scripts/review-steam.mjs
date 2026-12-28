import {reviewDue,upcomingSpecials} from "../lib/specials.ts";
import {dayKey} from "../lib/rail.ts";

const today=dayKey(Date.now());
console.log("River Wylye steam diary · "+today);
const trips=upcomingSpecials(today);
if(!trips.length)console.log("No upcoming steam journeys on file.");
for(const trip of trips){
  console.log(trip.day,trip.name,reviewDue(trip,today)?"· Recheck now":"· Checked "+trip.checked);
  console.log(trip.source);
}
console.log("Look for new steam legs between Salisbury and Warminster in either direction.");
console.log("https://www.railwaytouring.net/uk-day-trips-2027\nhttps://saphostrains.com/trips-tours/\nhttps://www.steamdreams.co.uk/");
