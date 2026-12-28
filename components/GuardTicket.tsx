import {memo} from "react";
import {walkDetails,type Landscape} from "../lib/landscape";
import {CarriagePair} from "./Trains";

function Route(){
  return <svg className="little-line" viewBox="0 0 160 24" aria-hidden="true">
    <path d="M9 12h142" stroke="#876038" strokeWidth="2"/>
    {[9,151].map(x=><circle key={x} cx={x} cy="12" r="6" fill="#fae5b1" stroke="#725030" strokeWidth="3"/>)}
    {[24,64,104].map(x=><g key={x} transform={`translate(${x} 0)`}>
      <rect y="5" width="32" height="14" rx="3" fill="currentColor" stroke="#563a2c" strokeWidth="1.5"/>
      <path d="M3 8h26" stroke="#fff8c3" strokeOpacity=".65" strokeWidth="2"/>
      <path d="M3 17h26" stroke="#3b2232" strokeOpacity=".4" strokeWidth="2"/>
    </g>)}
  </svg>
}

// Point and play together. The two red carriages belong to the illustrated
// steam train and never represent an estimate from the passenger feed.
export const GuardTicket=memo(function GuardTicket({view}:{view:Landscape}){
  const {name,sprite}=walkDetails(view);
  return <aside className="guard-pass" aria-labelledby="guard-heading">
    <div className="guard-paper">
      <div className="guard-stub">
        <span className="guard-railway">Wylye Railway</span>
        <h2 id="guard-heading">Little guard’s ticket</h2>
        <span className="guard-season">{view.season}</span>
      </div>
      <ol className="spotting">
        <li>
          <div className="clue"><img className="little-guard" alt="" src="/walk/guard.webp"/></div>
          <span>Find my red scarf</span>
          <Route/>
        </li>
        <li>
          <div className="clue"><img alt="" src={`/walk/${sprite}.webp`}/></div>
          <span>Spot the {name}</span>
          <Route/>
        </li>
        <li>
          <div className="clue"><CarriagePair/></div>
          <span>Count the red carriages</span>
        </li>
      </ol>
    </div>
  </aside>
});
