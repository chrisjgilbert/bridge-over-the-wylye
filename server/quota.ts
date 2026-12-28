// Counts are per Worker. RTT's response headers also see other instances.
// Store no train data or credentials and don't poll for usage separately.
const minute=60_000;
const windows=[
  ["Minute",minute,10],["Hour",60*minute,100],
  ["Day",1440*minute,1000],["Week",10080*minute,10000]
] as const;
type Dimension=typeof windows[number][0];
type Kind="live"|"local"|"calendar";
type Sample={remaining:number;limit:number;at:number};
export class RailQuota {
  private calls:number[]=[];
  private samples=new Map<Dimension,Sample>();
  private prune(now:number){
    const week=windows[3][1];
    while(this.calls.length && this.calls[0]<=now-week)this.calls.shift();
  }
  record(now:number){
    this.prune(now);
    this.calls.push(now);
  }
  // Ignore missing headers. Concurrent responses can arrive out of order.
  observe(headers:Headers,now:number){
    const counts:string[]=[];
    for(const [key,span] of windows){
      const left=headers.get("X-RateLimit-Remaining-"+key);
      const limit=Number(headers.get("X-RateLimit-Limit-"+key));
      if(!left?.trim()||!Number.isSafeInteger(limit)||limit<=0)continue;
      const remaining=Number(left);
      if(!Number.isSafeInteger(remaining)||remaining<0||remaining>limit)continue;
      const previous=this.samples.get(key);
      if(!previous||now-previous.at>=Math.min(span,10_000)||remaining<=previous.remaining)
        this.samples.set(key,{remaining,limit,at:now});
      counts.push(key+" "+remaining+"/"+limit);
    }
    return counts.join(", ");
  }
  allows(count:number,kind:Kind,now:number,needsLive=false){
    this.prune(now);
    return windows.every(([key,span,cap])=>{
      const observed=this.samples.get(key);
      const limit=Math.min(cap,observed?.limit??cap);
      let used=0;
      for(let i=this.calls.length-1;i>=0 && this.calls[i]>now-span;i--)used++;
      // Recheck via a normal request after the short cooldown, since the
      // provider's reset boundaries may differ from a rolling local count.
      const fresh=observed && now-observed.at<Math.min(span,5*minute);
      const left=Math.min(limit-used,fresh?observed.remaining:limit);
      const reserve=kind==="live"?0:key==="Minute"?(needsLive?2:0):
        Math.ceil(limit*(kind==="calendar"?.10:.03));
      return left>=count+reserve;
    });
  }
}
